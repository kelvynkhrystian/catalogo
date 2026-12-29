import { db, store } from "../../db";
import Shop from "../../Storefront";
import { categories } from "../../shop";
import { notFound } from "next/navigation";
export default async function Page({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const { path = [] } = await params;
  const [route = "", slug] = path;
  const [items, settings] = await Promise.all([
    db.product.findMany({
      where: { active: true },
      orderBy: [{ rank: "asc" }, { slug: "asc" }],
    }),
    store(),
  ]);
  if (
    route === "produto"
      ? path.length !== 2 || !items.some((p) => p.slug === slug)
      : path.length > 1 ||
        ![
          "",
          "categorias",
          "produtos",
          "favoritos",
          "sacola",
          ...Object.keys(categories),
        ].includes(route)
  )
    notFound();
  return (
    <Shop
      key={path.join("/")}
      route={route}
      slug={slug}
      items={items}
      settings={settings}
    />
  );
}
