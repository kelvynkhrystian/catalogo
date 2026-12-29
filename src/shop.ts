import { remaining } from "./inventory";
import type { Product } from "@prisma/client";
import { z } from "zod";
export const categoryKey = z
  .string()
  .regex(/^(feminino|masculino|infantil|cat-[a-z0-9-]{1,60})$/);
export const productCategories = z
  .string()
  .max(191)
  .refine((value) => {
    const keys = value.split(",");
    return (
      new Set(keys).size === keys.length &&
      keys.every((k) => k === "promocoes" || categoryKey.safeParse(k).success)
    );
  });

export function inCategory(
  p: Pick<Product, "category" | "original" | "price">,
  key: string,
) {
  return (
    p.category.split(",").includes(key) ||
    (key === "promocoes" && (p.original ?? 0) > p.price)
  );
}

export function groups(
  rows: { slug: string; name: string }[],
): Record<string, string> {
  return {
    promocoes: "Promoções",
    ...Object.fromEntries(rows.map((r) => [r.slug, r.name])),
  };
}
export const money = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const discount = (p: Pick<Product, "price" | "original">) =>
  p.original && p.original > p.price
    ? Math.round(100 * (1 - p.price / p.original))
    : 0;
export const line = z.object({
  slug: z.string().min(1).max(80),
  size: z.string().min(1).max(10),
  qty: z.number().int().min(1).max(20),
  price: z.number().int().positive(),
});
export type OrderedItem = Line & {
  title: string;
  model?: string;
  color?: string;
};
export type Line = z.infer<typeof line>;
export const contact = z
  .object({
    name: z.string().trim().min(3, "Informe seu nome").max(90),
    phone: z.string().regex(/^\d{10,11}$/, "Use DDD e número, só dígitos"),
    mode: z.enum(["Retirada", "Entrega"]),
    address: z.string().trim().max(220),
  })
  .refine((v) => v.mode !== "Entrega" || v.address.length >= 8, {
    path: ["address"],
    message: "Informe rua, número e bairro",
  });
export type Contact = z.infer<typeof contact>;
export const purchase = z.object({
  id: z.uuid(),
  customer: contact,
  items: z.array(line).min(1).max(40),
});
export function quote(items: Line[], products: Product[]) {
  const keys = new Set<string>();
  const rows = items.map((i) => {
    const key = i.slug + ":" + i.size;
    const p = products.find(
      (p) => p.slug === i.slug && p.active && !p.parkedBy,
    );
    if (
      keys.has(key) ||
      !p ||
      remaining(
        p,
        i.size,
        items.filter((other) => other !== i),
      ) < i.qty ||
      p.price !== i.price
    )
      throw Error("Reveja sua sacola");
    keys.add(key);
    return {
      ...i,
      model: p.model,
      color: p.color,
      price: p.price,
      title: [p.model, p.color].filter(Boolean).join(" "),
    };
  });
  const total = rows.reduce((n, r) => n + r.price * r.qty, 0);
  if (total > 2_000_000_000) throw Error("Pedido muito grande");
  return { rows, total };
}
