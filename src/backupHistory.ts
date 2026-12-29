import { Prisma } from "@prisma/client";
import { z } from "zod";
import { line } from "./shop";
const date = z.iso.datetime();
const text = z.string().max(191);
const item = line.extend({
  title: text,
  model: text.optional(),
  color: text.optional(),
});
const deduction = line
  .pick({ slug: true, qty: true })
  .extend({ size: text.optional(), color: text.optional() });
const order = z
  .object({
    id: z.uuid(),
    origin: z.enum(["direta", "loja"]).nullable(),
    simulated: z.boolean(),
    name: text,
    phone: z.string().regex(/^\d{10,11}$/),
    address: z.string().max(220).nullable(),
    rows: z.array(item).min(1).max(40),
    deducted: z.array(deduction).max(40).nullable(),
    total: z.int32().positive(),
    status: z.enum(["Recebido", "Confirmado", "Concluído", "Cancelado"]),
    createdAt: date,
    completedAt: date.nullable(),
  })
  .refine(
    (o) =>
      o.total === o.rows.reduce((sum, r) => sum + r.qty * r.price, 0) &&
      (!o.deducted?.length ||
        (o.status === "Concluído" &&
          o.deducted.every(
            (d, i) =>
              o.rows.some(
                (r) =>
                  r.slug === d.slug &&
                  r.qty === d.qty &&
                  (!d.size || d.size === r.size),
              ) &&
              o
                .deducted!.slice(0, i)
                .filter((a) => a.slug === d.slug && a.size === d.size).length <
                o.rows.filter(
                  (r) => r.slug === d.slug && (!d.size || r.size === d.size),
                ).length,
          ))),
  );
export const historySchema = z.object({
  orders: z.array(order),
  expenses: z.array(
    z.object({
      id: z.int32().positive(),
      description: text,
      amount: z.int32().positive(),
      createdAt: date,
    }),
  ),
  activities: z.array(
    z.object({
      id: z.int32().positive(),
      title: text,
      detail: z.string().max(65535),
      createdAt: date,
      readAt: date.nullable(),
    }),
  ),
  visits: z.array(
    z.object({
      id: z.uuid(),
      started: date,
      seen: date,
      source: z.string().max(32).nullable().optional(),
      viewed: z
        .string()
        .max(65535)
        .regex(/^[a-z0-9,-]*$/)
        .nullable()
        .optional(),
      added: z.boolean().optional(),
      ordered: z.boolean().optional(),
    }),
  ),
  schedule: z.object({
    days: z.union([z.literal(0), z.literal(1), z.literal(7), z.literal(30)]),
    keep: z.int().min(1).max(100),
  }),
});
export async function restoreHistory(
  tx: Prisma.TransactionClient,
  h: z.infer<typeof historySchema>,
) {
  for (const o of h.orders) {
    const data = { ...o, deducted: o.deducted ?? Prisma.DbNull };
    await tx.purchase.upsert({
      where: { id: o.id },
      create: data,
      update: data,
    });
  }
  // Os IDs numéricos podem pertencer a outro registro no destino.
  const expenses = await tx.expense.findMany();
  const known = new Set(
    expenses.map((e) => JSON.stringify([e.createdAt, e.description, e.amount])),
  );
  const added = h.expenses
    .filter(
      (e) => !known.has(JSON.stringify([e.createdAt, e.description, e.amount])),
    )
    .map(({ createdAt, description, amount }) => ({
      createdAt,
      description,
      amount,
    }));
  if (added.length) await tx.expense.createMany({ data: added });
  const log = await tx.activity.findMany();
  const key = (a: {
    createdAt: string | Date;
    title: string;
    detail: string;
  }) => JSON.stringify([a.createdAt, a.title, a.detail]);
  const seen = new Map(log.map((a) => [key(a), a]));
  const entries = [];
  for (const a of h.activities) {
    const current = seen.get(key(a));
    if (!current)
      entries.push({
        title: a.title,
        detail: a.detail,
        createdAt: a.createdAt,
        readAt: a.readAt,
      });
    else if (a.readAt && !current.readAt)
      await tx.activity.update({
        where: { id: current.id },
        data: { readAt: a.readAt },
      });
  }
  for (let i = 0; i < entries.length; i += 100)
    await tx.activity.createMany({ data: entries.slice(i, i + 100) });
  for (let i = 0; i < h.visits.length; i += 500)
    await tx.storeVisit.createMany({
      data: h.visits.slice(i, i + 500),
      skipDuplicates: true,
    });
  const config = await tx.backupSchedule.findUniqueOrThrow({
    where: { id: 1 },
  });
  await tx.backupSchedule.update({
    where: { id: 1 },
    data: {
      ...h.schedule,
      ...(config.days === h.schedule.days
        ? {}
        : {
            nextRun: new Date(Date.now() + 86400000 * h.schedule.days),
            failed: false,
          }),
    },
  });
}
