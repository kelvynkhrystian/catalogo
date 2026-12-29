import type { Purchase } from "@prisma/client";
import { periods, range, type Period } from "./finance";
import type { OrderedItem } from "./shop";

export type ProductInfo = {
  slug: string;
  model: string;
  color: string;
  image: string | null;
  photo: number;
};
type Order = Pick<Purchase, "rows" | "status" | "createdAt" | "simulated">;

export function stockReport(
  orders: Order[],
  products: ProductInfo[],
  now: number,
  simulated = false,
) {
  const catalog = new Map(products.map((p) => [p.slug, p]));
  return (Object.keys(periods) as Period[]).map((period) => {
    const { start } = range(period, now);
    let delivered = 0,
      canceled = 0,
      open = 0,
      pairs = 0;
    const models = new Map<
      string,
      { name: string; qty: number; value: number; product?: ProductInfo }
    >();
    for (const order of orders) {
      const date = order.createdAt.getTime();
      if (order.simulated !== simulated || date < start || date > now) continue;
      if (order.status === "Cancelado") {
        canceled++;
        continue;
      }
      if (order.status !== "Concluído") {
        open++;
        continue;
      }
      delivered++;
      for (const row of order.rows as OrderedItem[]) {
        const product = catalog.get(row.slug);
        const name = product?.model || row.model || row.title || row.slug;
        const key =
          (product?.color ?? row.color) ? "model:" + name : "item:" + row.slug;
        const entry = models.get(key) ?? { name, qty: 0, value: 0, product };
        entry.qty += row.qty;
        entry.value += row.qty * row.price;
        models.set(key, entry);
        pairs += row.qty;
      }
    }
    const top = Array.from(models.values())
      .sort(
        (a, b) =>
          b.qty - a.qty ||
          b.value - a.value ||
          a.name.localeCompare(b.name, "pt-BR"),
      )
      .slice(0, 5);
    return { period, start, delivered, canceled, open, pairs, top };
  });
}
