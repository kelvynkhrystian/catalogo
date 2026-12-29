import { readFile } from "node:fs/promises";
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
const data = [
  ["top-marinho", "Top", "Azul Marinho", "masculino", 3990, null, 9],
  ["slim-rosa", "Slim", "Rosa", "feminino", 4290, null, 10],
  ["top-vermelho", "Top", "Vermelho", "masculino", 3590, 4490, 0],
  ["slim-dourada", "Slim", "Dourada", "feminino", 4990, null, 3],
  ["top-amarelo", "Top", "Amarelo", "masculino", 3290, 3990, 1],
  ["slim-turquesa", "Slim", "Turquesa", "feminino", 4190, 4990, 2],
  ["kids-dino", "Kids", "Dinossauros", "infantil", 3290, null, 6],
  ["top-preto", "Top", "Preto", "masculino", 3990, null, 4],
  ["kids-morango", "Kids", "Morango", "infantil", 2990, 3490, 7],
  ["slim-lilas", "Slim", "Lilás", "feminino", 4290, null, 5],
  ["kids-tubarao", "Kids", "Tubarão", "infantil", 3490, null, 8],
] as const;
async function seed() {
  await db.store.upsert({
    where: { id: 1 },
    update: {},
    create: { whatsapp: process.env.STORE_WHATSAPP || "5598991054292" },
  });
  const originals = await db.banner.findMany({
    where: { original: true, mime: "pending" },
    select: { id: true },
  });
  for (const { id } of originals) {
    if (!/^original[0-4]$/.test(id)) throw Error("Banner original inválido");
    const data = await readFile("prisma/banners/" + id + ".webp");
    await db.banner.updateMany({
      where: { id, mime: "pending" },
      data: { data: new Uint8Array(data), mime: "image/webp" },
    });
  }
  if (process.argv.includes("--store-only")) return;
  for (const [
    rank,
    [slug, style, color, category, price, original, photo],
  ] of data.entries()) {
    const unique = style === "Kids" || slug === "slim-rosa";
    await db.product.upsert({
      where: { slug },
      update: {},
      create: {
        slug,
        model:
          "Havaianas " +
          style +
          (unique ? " " + color : style === "Slim" ? " Praia" : ""),
        color: unique ? "" : color,
        category,
        price,
        original,
        photo,
        rank,
        featured: false,
        sizes:
          style === "Kids"
            ? "23/24,25/26,27/28,29/30,31/32"
            : style === "Slim"
              ? "33/34,35/36,37/38,39/40"
              : "37/38,39/40,41/42,43/44",
        description:
          style === "Kids"
            ? "Estampa divertida e tiras coloridas para acompanhar as brincadeiras."
            : style === "Slim"
              ? "Tiras finas e delicadas para um visual leve, da praia ao passeio."
              : "O clássico de tiras largas e solado texturizado para o dia a dia.",
      },
    });
  }
  console.log(JSON.stringify({ event: "seed", products: data.length }));
}
seed().finally(() => db.$disconnect());
