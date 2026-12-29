"use server";
import { authorized } from "./actions";
import { db } from "../../db";
import { bannerFields, mediaType } from "../../banner";
import sharp from "sharp";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
async function guard() {
  if (!(await authorized())) redirect("/login");
}
function done(tab: string) {
  revalidatePath("/", "layout");
  redirect("/login?tab=" + tab + "&ok=1");
}
export async function saveBanner(form: FormData) {
  await guard();
  const id = String(form.get("id") || "");
  const date = (key: string) =>
    form.get(key) ? form.get(key) + ":00-04:00" : null;
  const parsed = bannerFields.safeParse({
    ...Object.fromEntries(form),
    enabled: form.has("enabled"),
    starts: date("starts"),
    ends: date("ends"),
  });
  if (!parsed.success)
    return "Confira o período e o link. Use / para caminhos da loja ou https:// para links externos.";
  const file = form.get("file");
  let media: { data: Uint8Array<ArrayBuffer>; mime: string } | undefined;
  if (file instanceof File && file.size) {
    if (file.size > 8 * 1024 * 1024) return "O arquivo excede 8 MB.";
    const buf = Buffer.from(await file.arrayBuffer());
    const type = mediaType(buf);
    if (type.startsWith("video"))
      media = { data: new Uint8Array(buf), mime: type };
    else {
      try {
        const img = sharp(buf, { limitInputPixels: 25000000 });
        if (!["png", "jpeg", "webp"].includes((await img.metadata()).format))
          throw Error();
        media = {
          mime: "image/webp",
          data: new Uint8Array(
            await img
              .rotate()
              .resize({ width: 1920, withoutEnlargement: true })
              .webp({ quality: 90 })
              .toBuffer(),
          ),
        };
      } catch {
        return "Escolha PNG, JPG, WebP, MP4 ou WebM.";
      }
    }
  }
  if (media && media.data.length > 8388608)
    return "A mídia processada excede 8 MB.";
  if (!id && !media) return "Escolha uma imagem ou um vídeo.";
  const data = parsed.data;
  await db.$transaction(async (tx) => {
    if (id)
      await tx.banner.update({
        where: { id },
        data: { ...data, ...media, original: media ? false : undefined },
        select: { id: true },
      });
    else if (media) {
      const last = await tx.banner.aggregate({ _max: { rank: true } });
      await tx.banner.create({
        data: { ...data, ...media, rank: (last._max.rank ?? 0) + 1 },
        select: { id: true },
      });
    }
    await tx.activity.create({
      data: {
        title: id ? "Banner editado" : "Banner criado",
        detail: data.title,
      },
    });
  });
  revalidatePath("/", "layout");
  return "";
}
export async function changeBanners(ids: string[], remove = false) {
  await guard();
  await db.$transaction(async (tx) => {
    if (remove && ids.length === 1) {
      const b = await tx.banner.delete({
        where: { id: ids[0] },
        select: { title: true },
      });
      await tx.activity.create({
        data: { title: "Banner excluído", detail: b.title },
      });
    } else {
      for (const [rank, id] of ids.entries())
        await tx.banner.update({
          where: { id },
          data: { rank },
          select: { id: true },
        });
      await tx.activity.create({
        data: { title: "Banners reordenados", detail: "Vitrine" },
      });
    }
  });
  revalidatePath("/", "layout");
}
export async function highlights(f: FormData) {
  await guard();
  const slugs = f.getAll("slug").map(String);
  await db.$transaction([
    db.product.updateMany({ data: { featured: false } }),
    db.product.updateMany({
      where: { slug: { in: slugs }, active: true, parkedBy: null },
      data: { featured: true },
    }),
    db.activity.create({
      data: {
        title: "Destaques atualizados",
        detail: slugs.length ? slugs.length + " selecionados" : "Automático",
      },
    }),
  ]);
  done("destaques");
}
