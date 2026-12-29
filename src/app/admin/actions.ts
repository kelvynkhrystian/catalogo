"use server";
import { db, log } from "../../db";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import sharp from "sharp";
const digest = (v: string) => createHash("sha256").update(v).digest();
const key = "ari_admin";
const attempts: number[] = [];
export async function authorized() {
  const token = (await cookies()).get(key)?.value;
  if (!token) return false;
  const session = await db.session.findUnique({
    where: { hash: digest(token).toString("hex") },
  });
  return !!session && session.expires > new Date();
}
async function guard() {
  if (!(await authorized())) redirect("/admin");
}
export async function login(form: FormData) {
  while (attempts.length && attempts[0] < Date.now() - 60000) attempts.shift();
  const password = process.env.ADMIN_PASSWORD;
  if (
    attempts.length >= 10 ||
    !password ||
    password.length < 12 ||
    !timingSafeEqual(digest(String(form.get("password"))), digest(password))
  ) {
    if (attempts.length < 10) attempts.push(Date.now());
    log("acesso.negado");
    redirect("/admin?erro=acesso");
  }
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + 8 * 3600000);
  await db.session.deleteMany({ where: { expires: { lt: new Date() } } });
  await db.session.create({
    data: { hash: digest(token).toString("hex"), expires },
  });
  (await cookies()).set(key, token, {
    httpOnly: true,
    secure: process.env.APP_URL?.startsWith("https://"),
    sameSite: "lax",
    path: "/",
    expires,
  });
  log("acesso.autorizado");
  redirect("/admin");
}
export async function logout() {
  const jar = await cookies();
  await db.session.deleteMany({
    where: { hash: digest(jar.get(key)?.value || "").toString("hex") },
  });
  jar.delete(key);
  redirect("/admin");
}
async function upload(form: FormData, name: string) {
  const file = form.get(name);
  if (!(file instanceof File) || !file.size)
    return form.has("reset" + name) ? null : undefined;
  if (file.size > 2 * 1024 * 1024) throw Error();
  const img = sharp(Buffer.from(await file.arrayBuffer()), {
    limitInputPixels: 16000000,
  });
  const { format } = await img.metadata();
  if (!["png", "jpeg", "webp"].includes(format)) throw Error();
  const data = await img
    .rotate()
    .resize({
      width: name === "favicon" ? 128 : 1200,
      height: 1200,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 92 })
    .toBuffer();
  const asset = await db.asset.create({ data: { data: new Uint8Array(data) } });
  return "/media/" + asset.id;
}
function finish(tab: string, ok = true): never {
  if (ok) {
    revalidatePath("/", "layout");
    log("admin." + tab + ".salvo");
  }
  redirect("/admin?tab=" + tab + (ok ? "&ok=1" : "&erro=dados"));
}
const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
export async function settings(f: FormData) {
  await guard();
  const v = z
    .object({
      whatsapp: z
        .string()
        .transform((v) => v.replace(/\D/g, ""))
        .transform((v) => (v.length <= 11 ? "55" + v : v))
        .pipe(z.string().regex(/^55[1-9]\d{9,10}$/)),
      primaryColor: hex,
      background: hex,
    })
    .safeParse(Object.fromEntries(f));
  if (!v.success) finish("configuracoes", false);
  try {
    await db.store.update({
      where: { id: 1 },
      data: {
        ...v.data,
        logo: await upload(f, "logo"),
        loading: await upload(f, "loading"),
        favicon: await upload(f, "favicon"),
        footer: await upload(f, "footer"),
      },
    });
  } catch {
    finish("configuracoes", false);
  }
  finish("configuracoes");
}
const cents = z
  .string()
  .regex(/^\d{1,6}([,.]\d{1,2})?$/)
  .transform((v) => Math.round(Number(v.replace(",", ".")) * 100))
  .pipe(z.number().positive());
export async function product(f: FormData) {
  await guard();
  const v = z
    .object({
      slug: z.string().regex(/^[a-z0-9-]{2,70}$/),
      model: z.string().trim().min(2).max(80),
      color: z.string().trim().min(2).max(60),
      price: cents,
      original: z.union([z.literal("").transform(() => null), cents]),
      category: z.enum(["feminino", "masculino", "infantil"]),
      sizes: z
        .string()
        .transform((s) =>
          [...new Set(s.split(",").map((v) => v.trim()))].join(","),
        )
        .pipe(
          z
            .string()
            .max(200)
            .regex(/^\d{2}(\/\d{2})?(,\d{2}(\/\d{2})?)*$/),
        ),
      description: z.string().trim().min(4).max(1500),
    })
    .safeParse(Object.fromEntries(f));
  if (!v.success || (v.data.original && v.data.original <= v.data.price))
    finish("produtos", false);
  try {
    const image = await upload(f, "image");
    const data = {
      ...v.data,
      featured: f.has("featured"),
      active: f.has("active"),
      image,
    };
    if (f.has("new")) {
      if (!image) throw Error();
      await db.product.create({ data: { ...data, photo: 0 } });
    } else await db.product.update({ where: { slug: data.slug }, data });
  } catch {
    finish("produtos", false);
  }
  finish("produtos");
}
export async function status(f: FormData) {
  await guard();
  const v = z
    .object({
      id: z.uuid(),
      status: z.enum(["Recebido", "Confirmado", "Concluído", "Cancelado"]),
    })
    .safeParse(Object.fromEntries(f));
  if (!v.success) finish("pedidos", false);
  await db.purchase.update({
    where: { id: v.data.id },
    data: { status: v.data.status },
  });
  finish("pedidos");
}
