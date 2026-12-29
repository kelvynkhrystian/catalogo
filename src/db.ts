import { PrismaClient } from "@prisma/client";
import { cache } from "react";
const scope = globalThis as typeof globalThis & { catalog?: PrismaClient };
export const db = (scope.catalog ??= new PrismaClient());
export const store = cache(() =>
  db.store.findUniqueOrThrow({ where: { id: 1 } }),
);
export function log(event: string) {
  console.info(JSON.stringify({ event, time: new Date().toISOString() }));
}
