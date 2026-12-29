"use server";
import { isDeepStrictEqual } from "node:util";
import { db, log, store } from "./db";
import { purchase, quote } from "./shop";
export async function order(input: unknown) {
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
      id,
      name: customer.name,
      phone: customer.phone,
      address: customer.mode === "Entrega" ? customer.address : null,
      rows,
      total,
    };
    const saved = await db.purchase.upsert({
      where: { id },
      create: record,
      update: {},
    });
    if (
      saved.name !== record.name ||
      saved.phone !== record.phone ||
      saved.address !== record.address ||
      saved.total !== total ||
      !isDeepStrictEqual(saved.rows, rows)
    )
      return { error: "Pedido já registrado. Confira os dados." };
    log("pedido.registrado");
    return { whatsapp };
  } catch {
    log("pedido.falha");
    return {
      error:
        "Não foi possível registrar. Atualize a página e confira preços e tamanhos.",
    };
  }
}
