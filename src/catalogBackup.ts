import { bannerFields, mediaType } from "./banner";
import { historySchema, restoreHistory } from "./backupHistory";
import { categoryKey, productCategories } from "./shop";
import { validGrid } from "./inventory";
import { z } from "zod";
import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { db } from "./db";
import { photos } from "./productPhoto";

const media = z.string().regex(/^\/media\/[a-zA-Z0-9_-]{1,100}$/);
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const price = z.int().positive().max(99999999);
const schema = z.object({
  banners: z
    .array(
      bannerFields.and(
        z.object({
          id: z.string().regex(/^[a-z0-9]{1,80}$/),
          original: z.boolean().default(false),
          rank: z.int().nonnegative(),
          mime: z.enum(["video/mp4", "video/webm", "image/webp"]),
          data: z.string().max(11184812).base64(),
        }),
      ),
    )
    .optional(),
  categories: z
    .array(
      z.object({
        slug: categoryKey.or(z.literal("promocoes")),
        image: media.nullable().optional(),
        name: z.string().trim().min(2).max(40),
      }),
    )
    .max(5000)
    .default([]),
  version: z.enum(["ari-1", "ari-2"]),
  history: historySchema.optional(),
  created: z.iso.datetime(),
  store: z.object({
    storeName: z.string().min(1).max(100),
    about: z.string().max(191),
    cnpj: z.string().regex(/^(?:[A-Z0-9]{12}[0-9]{2})?$/),
    instagram: z.string().regex(/^[A-Za-z0-9_.]{0,30}$/),
    whatsapp: z.string().regex(/^55[1-9]\d{9,10}$/),
    primaryColor: color,
    background: color,
    brand: media.nullable().optional(),
    logo: media.nullable(),
    favicon: media.nullable(),
    footer: media.nullable(),
  }),
  products: z
    .array(
      z
        .object({
          slug: z.string().regex(/^[a-z0-9-]{2,70}$/),
          model: z.string().min(2).max(80),
          parkedBy: z
            .string()
            .regex(/^[a-z0-9-]{2,70}$/)
            .nullable()
            .default(null),
          savedColor: z.string().min(2).max(60).nullable().default(null),
          color: z.union([z.literal(""), z.string().min(2).max(60)]),
          category: productCategories,
          price,
          original: price.nullable(),
          image: media,
          photo: z
            .int()
            .min(0)
            .max(photos.length - 1),
          description: z.string().min(4).max(1500),
          sizes: z
            .string()
            .max(191)
            .regex(/^\d{2}(\/\d{2})?(,\d{2}(\/\d{2})?)*$/),
          featured: z.boolean(),
          active: z.boolean(),
          rank: z.int32(),
          bySize: z.string().max(2000).nullable().default(null),
          stock: z.int().min(0).max(9999999).nullable(),
        })
        .refine(validGrid)
        .refine((p) => !p.original || p.original > p.price),
    )
    .max(5000),
  assets: z.record(media, z.string().max(6000000).base64()),
});
export async function exportCatalog() {
  const [
    store,
    products,
    categories,
    orders,
    expenses,
    activities,
    visits,
    schedule,
    banners,
  ] = await db.$transaction([
    db.store.findUniqueOrThrow({ where: { id: 1 } }),
    db.product.findMany({ orderBy: { rank: "asc" } }),
    db.category.findMany(),
    db.purchase.findMany(),
    db.expense.findMany(),
    db.activity.findMany(),
    db.storeVisit.findMany(),
    db.backupSchedule.findUniqueOrThrow({
      where: { id: 1 },
      select: { days: true, keep: true },
    }),
    db.banner.findMany(),
  ]);
  const assets: Record<string, string> = {};
  for (const p of products)
    if (!p.image) {
      p.image = "/media/local-" + p.photo;
      if (!assets[p.image])
        assets[p.image] = (
          await readFile("public/pares/" + photos[p.photo])
        ).toString("base64");
    }
  const refs = [
    store.brand ?? null,
    store.logo,
    store.footer,
    store.favicon,
    ...products.map((p) => p.image),
    ...categories.map((c) => c.image ?? null),
  ].filter((s): s is string => !!s && !assets[s]);
  for (const id of new Set(refs)) {
    const a = await db.asset.findUniqueOrThrow({ where: { id: id.slice(7) } });
    assets[id] = Buffer.from(a.data).toString("base64");
  }
  return schema.parse({
    banners: banners.map((b) => ({
      ...b,
      data: Buffer.from(b.data).toString("base64"),
    })),
    categories,
    version: "ari-2",
    history: JSON.parse(
      JSON.stringify({ orders, expenses, activities, visits, schedule }),
    ),
    created: new Date().toISOString(),
    store,
    products,
    assets,
  });
}

export async function importCatalog(input: unknown, apply: boolean) {
  const {
    banners,
    categories,
    store,
    products,
    assets,
    created,
    history,
    version,
  } = schema.parse(input);
  if (version === "ari-2" && !history) throw Error();
  if (
    products.some((p) =>
      p.category
        .split(",")
        .some(
          (key) =>
            key.startsWith("cat-") && !categories.some((c) => c.slug === key),
        ),
    )
  )
    throw Error();
  const slides = banners?.map((b) => {
    const bytes = Buffer.from(b.data, "base64");
    if (mediaType(bytes) !== b.mime || bytes.length > 8388608)
      throw Error("Banner inválido");
    return { ...b, data: new Uint8Array(bytes) };
  });
  const slugs = new Set(products.map((p) => p.slug));
  if (slugs.size !== products.length) throw Error("Códigos duplicados");
  const keys = new Set(
    [
      store.brand ?? null,
      store.logo,
      store.footer,
      store.favicon,
      ...products.map((p) => p.image),
      ...categories.map((c) => c.image ?? null),
    ].filter((v): v is string => !!v),
  );
  const images = new Map<
    string,
    { id: string; data: Uint8Array<ArrayBuffer> }
  >();
  for (const key of keys) {
    const bytes = Buffer.from(assets[key], "base64");
    const img = sharp(bytes, { limitInputPixels: 16000000 });
    const meta = await img.metadata();
    if (!["png", "jpeg", "webp"].includes(meta.format))
      throw Error("Formato inválido");
    const data =
      meta.format === "webp" && meta.width <= 1200 && meta.height <= 1200
        ? await img.stats().then(() => bytes)
        : await img
            .resize({
              width: 1200,
              height: 1200,
              fit: "inside",
              withoutEnlargement: true,
            })
            .webp({ quality: 94 })
            .toBuffer();
    images.set(key, {
      id: createHash("sha256").update(data).digest("hex"),
      data: new Uint8Array(data),
    });
  }
  const existing = await db.product.count({
    where: { slug: { in: [...slugs] } },
  });
  const summary = {
    name: store.storeName,
    created,
    added: products.length - existing,
    updated: existing,
    images: images.size,
    history: history
      ? {
          orders: history.orders.length,
          expenses: history.expenses.length,
          activities: history.activities.length,
          visits: history.visits.length,
        }
      : null,
  };
  if (!apply) return summary;
  const path = (key: string) => "/media/" + images.get(key)!.id;
  await db.$transaction(
    async (tx) => {
      for (const c of categories)
        await tx.category.upsert({
          where: { slug: c.slug },
          create: { ...c, image: c.image ? path(c.image) : null },
          update: { name: c.name, image: c.image ? path(c.image) : c.image },
        });
      for (const image of images.values())
        await tx.asset.upsert({
          where: { id: image.id },
          update: {},
          create: image,
        });
      await tx.store.update({
        where: { id: 1 },
        data: {
          ...store,
          brand: store.brand && path(store.brand),
          logo: store.logo && path(store.logo),
          footer: store.footer && path(store.footer),
          favicon: store.favicon && path(store.favicon),
        },
      });
      for (const p of products) {
        const data = { ...p, image: path(p.image) };
        await tx.product.upsert({
          where: { slug: p.slug },
          create: data,
          update: data,
        });
      }
      for (const slide of slides ?? [])
        await tx.banner.upsert({
          where: { id: slide.id },
          create: slide,
          update: slide,
          select: { id: true },
        });
      if (history) await restoreHistory(tx, history);
      await tx.activity.create({
        data: {
          title: "Backup importado",
          detail:
            store.storeName +
            " · " +
            products.length +
            " produtos · " +
            images.size +
            " imagens",
        },
      });
    },
    { timeout: 120000 },
  );
  return summary;
}
