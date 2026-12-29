"use server";
import { authorized } from "./app/login/actions";
import { z } from "zod";
const scope = globalThis as typeof globalThis & {
  ariVisits?: Map<string, number>;
};
const visits = (scope.ariVisits ??= new Map<string, number>());
function prune() {
  const cutoff = Date.now() - 120000;
  for (const [id, last] of visits) {
    if (last > cutoff) break;
    visits.delete(id);
  }
}
export async function heartbeat(id: string) {
  if (!z.uuid().safeParse(id).success) return;
  prune();
  visits.delete(id);
  if (visits.size < 10000) visits.set(id, Date.now());
}
export async function online() {
  if (!(await authorized())) return null;
  prune();
  return visits.size;
}
