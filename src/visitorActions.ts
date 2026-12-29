"use server";
import { authorized } from "./app/login/actions";
import { db } from "./db";
import { range, periods, type Period } from "./finance";
import { z } from "zod";
export async function heartbeat(id: string) {
  if (!z.uuid().safeParse(id).success) return;
  const seen = new Date();
  await db.storeVisit.upsert({
    where: { id },
    create: { id, seen, started: seen },
    update: { seen },
  });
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
