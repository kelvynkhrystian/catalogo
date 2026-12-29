import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { Purchase, Store } from "@prisma/client";
import { money, type OrderedItem } from "./shop";
import { db } from "./db";
import sharp from "sharp";
export async function orderPdf(o: Purchase, s: Store) {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica),
    bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.06, 0.13, 0.23),
    red = rgb(0.83, 0.02, 0.05),
    white = rgb(1, 1, 1);
  const code = o.id.slice(0, 8).toUpperCase();
  const logo = s.logo
    ? await db.asset.findUnique({ where: { id: s.logo.slice(7) } })
    : null;
  const horizontal = logo
    ? await sharp(logo.data).png().toBuffer()
    : await sharp({
        create: { width: 491, height: 73, channels: 3, background: "white" },
      })
        .joinChannel(
          await sharp("public/referencia.png")
            .extract({ left: 33, top: 10, width: 491, height: 73 })
            .extractChannel("green")
            .png()
            .toBuffer(),
        )
        .png()
        .toBuffer();
  const badge = await pdf.embedPng(horizontal);
  let page = pdf.addPage([595, 842]),
    y = 0;
  function text(
    value: string,
    x: number,
    top: number,
    size = 12,
    strong = false,
    color = ink,
    width = 500,
  ) {
    const font = strong ? bold : regular;
    const t = value
      .replace(/[\r\n\t]/g, " ")
      .replace(/[^\x20-\x7e\u00a0-\u00ff•–—]/g, "?");
    page.drawText(t, {
      x,
      y: 842 - top,
      size: Math.min(
        size,
        (size * width) / Math.max(1, font.widthOfTextAtSize(t, size)),
      ),
      font,
      color,
    });
  }
  function header() {
    page.drawRectangle({ x: 0, y: 752, width: 595, height: 90, color: red });
    const dim = badge.scaleToFit(244, 58);
    page.drawImage(badge, { x: 38, y: 797 - dim.height / 2, ...dim });
    text("PEDIDO  #" + code, 398, 51, 14, true, white, 160);
    text(
      o.createdAt.toLocaleString("pt-BR", { timeZone: "America/Boa_Vista" }),
      38,
      121,
    );
    text(
      o.simulated
        ? "SIMULAÇÃO"
        : o.status === "Concluído"
          ? "Concluído/Entregue"
          : o.status,
      420,
      121,
      12,
      true,
      red,
    );
    text(o.name, 38, 158, 17, true, ink, 340);
    text(
      "Telefone: " + o.phone.replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3"),
      38,
      179,
      12,
      true,
    );
    const address = o.address?.trim()
      ? "Endereço de entrega: " + o.address.trim().replace(/\s+/g, " ")
      : "Retirada na loja";
    const lines = address.match(/.{1,73}(?:\s|$)|.{1,73}/g) ?? [];
    lines.forEach((l, i) => text(l, 38, 199 + i * 16));
    y = 226 + lines.length * 16;
    text("PRODUTO / TAMANHO", 38, y, 10, true, red);
    text("QTD.", 330, y, 10, true, red);
    text("UNITÁRIO", 394, y, 10, true, red);
    text("TOTAL", 492, y, 10, true, red);
    y += 32;
    text("WhatsApp da loja  +" + s.whatsapp, 38, 810, 11, true);
    text("Página " + pdf.getPageCount(), 495, 810, 10);
  }
  header();
  for (const r of o.rows as OrderedItem[]) {
    if (y > 672) {
      page = pdf.addPage([595, 842]);
      header();
    }
    page.drawLine({
      start: { x: 38, y: 842 - y + 17 },
      end: { x: 556, y: 842 - y + 17 },
      color: rgb(0.9, 0.9, 0.9),
    });
    text(
      r.color ? r.model + " · Cor: " + r.color : r.title,
      38,
      y,
      12,
      true,
      ink,
      275,
    );
    text(
      "Cód. " + r.slug.toUpperCase() + "  ·  Tam. " + r.size,
      38,
      y + 16,
      10,
      false,
      ink,
      270,
    );
    text(String(r.qty), 333, y);
    text(money(r.price), 394, y, 11, false, ink, 85);
    text(money(r.qty * r.price), 485, y, 11, true, ink, 74);
    y += 49;
  }
  text("Subtotal dos produtos", 38, y + 12, 15, true);
  text(money(o.total), 402, y + 12, 18, true, red, 154);
  text("Frete e pagamento a combinar com a loja.", 38, y + 39, 11);
  return pdf.save();
}
