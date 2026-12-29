"use server";
import { randomBytes } from "node:crypto";
import { photos } from "./productPhoto";
import { z } from "zod";
import { isDeepStrictEqual } from "node:util";
import { db, log, store } from "./db";
import { money, purchase, quote } from "./shop";
export async function order(input: unknown, visit?: string) {
  const data = purchase.safeParse(input);
  if (!data.success) return { error: "Confira os dados do pedido." };
  const { customer, items, id } = data.data;
  try {
    const products = await db.product.findMany({
      where: { slug: { in: items.map((i) => i.slug) } },
    });
    const { rows, total } = quote(items, products);
    const { whatsapp } = await store();
    const record = {
      origin: "loja",
      id,
      name: customer.name,
      phone: customer.phone,
      address: customer.mode === "Entrega" ? customer.address : null,
      rows,
      total,
    };
    const include = { publicLink: { select: { token: true, expires: true } } };
    const saved = await db.$transaction(async (tx) => {
      const existing = await tx.purchase.findUnique({ where: { id }, include });
      if (existing) return existing;
      const created = await tx.purchase.create({
        data: {
          ...record,
          publicLink: {
            create: {
              token: randomBytes(16).toString("hex"),
              expires: new Date(Date.now() + 7 * 86400000),
              pictures: rows.map((row) => {
                const p = products.find((p) => p.slug === row.slug)!;
                return p.image || "/pares/" + photos[p.photo];
              }),
            },
          },
        },
        include,
      });
      await tx.activity.create({
        data: {
          title: "Novo pedido",
          detail: "#" + id.slice(0, 8).toUpperCase() + " · " + money(total),
        },
      });
      return created;
    });
    if (
      saved.name !== record.name ||
      saved.phone !== record.phone ||
      saved.address !== record.address ||
      saved.total !== total ||
      !isDeepStrictEqual(saved.rows, rows)
    )
      return { error: "Pedido já registrado. Confira os dados." };
    if (z.uuid().safeParse(visit).success && visit)
      await db.storeVisit
        .updateMany({
          where: { id: visit },
          data: { ordered: true, seen: new Date() },
        })
        .catch(() => log("visita.falha"));
    log("pedido.registrado");
    return {
      whatsapp,
      path:
        saved.publicLink && saved.publicLink.expires > new Date()
          ? "/pedido/" + saved.publicLink.token
          : null,
    };
  } catch {
    log("pedido.falha");
    return {
      error:
        "Não foi possível registrar. Atualize a página e confira preços e tamanhos.",
    };
  }
}
