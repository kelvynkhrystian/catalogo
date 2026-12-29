import { authorized } from "../actions";
import { db, store } from "../../../db";
import { orderPdf } from "../../../orderPdf";
async function find(req: Request) {
  if (!(await authorized())) return null;
  return db.purchase.findUnique({
    where: { id: new URL(req.url).searchParams.get("id") || "" },
  });
}
export async function GET(req: Request) {
  const o = await find(req);
  if (!o) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(await orderPdf(o, await store())), {
    headers: {
      "Content-Type": "application/pdf",
      "Cache-Control": "private, no-store",
      "Content-Disposition":
        "attachment; filename=pedido-" + o.id.slice(0, 8) + ".pdf",
    },
  });
}
export async function POST(req: Request) {
  const o = await find(req);
  if (
    !o ||
    o.simulated ||
    o.status !== "Confirmado" ||
    req.headers.get("X-Send-Order") !== o.id
  )
    return new Response(null, { status: 403 });
  const {
    WHATSAPP_TOKEN: token,
    WHATSAPP_PHONE_ID: phone,
    WHATSAPP_GRAPH_VERSION: v,
  } = process.env;
  if (!token || !phone || !v || !/^v\d+\.\d+$/.test(v) || !/^\d+$/.test(phone))
    return new Response(null, { status: 503 });
  const base = "https://graph.facebook.com/" + v + "/" + phone + "/";
  const headers = { Authorization: "Bearer " + token };
  const shop = await store(),
    code = o.id.slice(0, 8).toUpperCase(),
    filename = "pedido-" + code + ".pdf";
  const form = new FormData();
  form.set("messaging_product", "whatsapp");
  form.set(
    "file",
    new Blob([new Uint8Array(await orderPdf(o, shop))], {
      type: "application/pdf",
    }),
    filename,
  );
  const upload = await fetch(base + "media", {
    method: "POST",
    headers,
    body: form,
  });
  if (!upload.ok) return new Response(null, { status: 502 });
  const { id } = await upload.json();
  const sent = await fetch(base + "messages", {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: "55" + o.phone,
      type: "document",
      document: {
        id,
        filename,
        caption:
          "Olá, " +
          o.name +
          "! Seu pedido #" +
          code +
          " foi confirmado por " +
          shop.storeName +
          ".",
      },
    }),
  });
  await db.activity.create({
    data: {
      title: sent.ok ? "PDF aceito pelo WhatsApp" : "Falha no envio do PDF",
      detail: "#" + code,
    },
  });
  return new Response(null, { status: sent.ok ? 204 : 502 });
}
