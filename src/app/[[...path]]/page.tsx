import { banners } from "../../banner";
import GoogleTag from "../../GoogleTag";
import { showcaseSlugs } from "../../inventory";
import { unstable_cache } from "next/cache";
import { db, store } from "../../db";
import Shop from "../../Storefront";
import { groups } from "../../shop";
import { notFound } from "next/navigation";
const orderedPairs = unstable_cache(
  async () => {
    const totals = new Map<string, number>();
    let cursor: string | undefined;
    for (;;) {
      const batch = await db.purchase.findMany({
        where: {
          simulated: false,
          status: { in: ["Confirmado","Concluído"] },
          id: { gt: cursor },
        },
        select: { id: true, rows: true },
        orderBy: { id: "asc" },
        take: 500,
      });
      for (const order of batch) {
        if (!Array.isArray(order.rows)) continue;
        for (const row of order.rows) {
          if (!row || typeof row !== "object" || Array.isArray(row)) continue;
          const { slug, qty } = row;
          if (typeof slug === "string" && typeof qty === "number" && qty > 0)
            totals.set(slug, (totals.get(slug) ?? 0) + qty);
        }
      }
      if (batch.length < 500) break;
      cursor = batch[batch.length - 1].id;
    }
    return Array.from(totals);
  },
  ["ordered-pairs"],
  { revalidate: 60 },
);

export default async function Page({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const { path = [] } = await params;
  const [route = "", slug] = path;
  const [items, settings, rows] = await Promise.all([
    db.product.findMany({
      where: { active: true, parkedBy: null },
      orderBy: [{ rank: "asc" }, { slug: "asc" }],
    }),
    store(),
    db.category.findMany({ orderBy: { name: "asc" } }),
  ]);
  const categories = groups(rows);
  if (
    route === "produto"
      ? path.length !== 2 || !items.some((p) => p.slug === slug)
      : path.length > 1 ||
        ![
          "",
          "categorias",
          "produtos",

          "sacola",
          ...Object.keys(categories),
        ].includes(route)
  )
    notFound();
  const google = await db.googleAnalytics.findUnique({ where: { id: 1 } });
  return (
    <>
      {google && <GoogleTag {...google} />}
      <Shop
        slides={route ? [] : await banners()}
        popular={route ? [] : await showcaseSlugs(items, orderedPairs)}
        covers={Object.fromEntries(rows.map((c) => [c.slug, c.image]))}
        categories={categories}
        key={path.join("/")}
        route={route}
        slug={slug}
        items={items}
        settings={settings}
      />
    </>
  );
}
