import type { Product } from "@prisma/client";
import type { Line } from "./shop";
export function grid(p: Pick<Product, "bySize">): Record<string, number> {
  return p.bySize ? JSON.parse(p.bySize) : {};
}
export function validGrid(p: Pick<Product, "bySize" | "sizes" | "stock">) {
  if (p.bySize === null) return true;
  try {
    const sizes = p.sizes.split(","),
      counts = grid(p);
    return (
      Object.keys(counts).length === sizes.length &&
      sizes.every((s) => Number.isSafeInteger(counts[s]) && counts[s] >= 0) &&
      sizes.reduce((n, s) => n + counts[s], 0) === p.stock
    );
  } catch {
    return false;
  }
}
export function remaining(p: Product, size: string, items: Line[] = []) {
  if (!p.sizes.split(",").includes(size)) return 0;
  const used = items.filter((i) => i.slug === p.slug);
  const total = used.reduce((n, i) => n + i.qty, 0);
  const same = used.reduce((n, i) => n + (i.size === size ? i.qty : 0), 0);
  return Math.max(
    0,
    Math.min(
      20 - same,
      (p.stock ?? Infinity) - total,
      p.bySize ? (grid(p)[size] ?? 0) - same : Infinity,
    ),
  );
}

export const modelKey = (p: Product) =>
  p.color ? "model:" + p.model : "item:" + p.slug;
export function byModel(products: Product[]) {
  const result = new Map<string, Product[]>();
  for (const p of products) {
    const group = result.get(modelKey(p));
    if (group) group.push(p);
    else result.set(modelKey(p), [p]);
  }
  return result;
}

export async function showcaseSlugs(
  visible: Product[],
  loadTotals: () => Promise<[string, number][]>,
) {
  const manual = visible.filter((p) => p.featured);
  if (manual.length)
    return Array.from(byModel(manual).values(), (group) => group[0].slug);
  const totals = new Map(await loadTotals());
  return Array.from(byModel(visible).values(), (group) => ({
    slug: group[0].slug,
    pairs: group.reduce((sum, p) => sum + (totals.get(p.slug) ?? 0), 0),
  }))
    .sort((a, b) => b.pairs - a.pairs)
    .slice(0, 5)
    .map((p) => p.slug);
}
