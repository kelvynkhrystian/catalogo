import { db, store } from "../../db";
import Shop from "../../Storefront";
import { groups } from "../../shop";
import { notFound } from "next/navigation";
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
  return (
    <Shop
      covers={Object.fromEntries(rows.map((c) => [c.slug, c.image]))}
      categories={categories}
      key={path.join("/")}
      route={route}
      slug={slug}
      items={items}
      settings={settings}
    />
  );
}
