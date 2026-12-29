"use server";
import { authorized } from "./app/login/actions";
import { db } from "./db";
import { range, periods, type Period } from "./finance";
import { z } from "zod";
export async function heartbeat(
  id: string,
  source: string,
  event?: { product?: string; added?: boolean },
) {
  if (!z.uuid().safeParse(id).success) return;
  const channel = z
    .enum([
      "Google",
      "Instagram",
      "Facebook",
      "WhatsApp",
      "Bing",
      "TikTok",
      "Direto ou desconhecido",
      "Outras origens",
    ])
    .catch("Outras origens")
    .parse(source);
  const added = event?.added === true;
  const seen = new Date();
  await db.storeVisit.upsert({
    where: { id },
    create: { id, seen, started: seen, source: channel, added },
    update: { seen, ...(added ? { added: true } : {}) },
  });
  const slug = event?.product;
  if (typeof slug === "string" && /^[a-z0-9-]{2,70}$/.test(slug)) {
    await db.$executeRaw`UPDATE StoreVisit SET viewed = CONCAT_WS(',', viewed, ${slug})
      WHERE id=${id} AND FIND_IN_SET(${slug}, COALESCE(viewed,''))=0
      AND LENGTH(COALESCE(viewed,'')) < 64000 AND EXISTS (SELECT 1 FROM Product WHERE slug=${slug} AND active=1)`;
  }
}
export async function online(period: Period) {
  if (!Object.hasOwn(periods, period) || !(await authorized())) return null;
  const now = Date.now();
  const [live, visits] = await Promise.all([
    db.storeVisit.count({ where: { seen: { gt: new Date(now - 120000) } } }),
    db.storeVisit.count({
      where: { started: { gte: new Date(range(period, now).start) } },
    }),
  ]);
  return { live, visits };
}
