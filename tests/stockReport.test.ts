import { expect, test } from "vitest";
import { stockReport } from "../src/stockReport";

test("relatório agrupa cores, separa simulações e exclui pedidos abertos ou cancelados do ranking", () => {
  const now = Date.parse("2026-12-29T12:00:00-04:00");
  const order = {
    createdAt: new Date(now),
    status: "Concluído",
    simulated: false,
    rows: [
      { slug: "top-rosa", qty: 2, price: 3000 },
      { slug: "top-azul", qty: 1, price: 3500 },
    ],
  };
  const orders = [
    order,
    { ...order, status: "Cancelado" },
    { ...order, status: "Recebido" },
    { ...order, status: "Confirmado" },
    { ...order, simulated: true },
    { ...order, createdAt: new Date(now - 86400000) },
  ];
  const products = ["rosa", "azul"].map((color) => ({
    slug: "top-" + color,
    model: "Top",
    color,
    image: null,
    photo: 1,
  }));
  const [today, week] = stockReport(orders, products, now);
  expect(today).toMatchObject({
    delivered: 1,
    canceled: 1,
    open: 2,
    pairs: 3,
    top: [{ name: "Top", qty: 3, value: 9500 }],
  });
  expect(week.pairs).toBe(6);
  expect(stockReport(orders, products, now, true)[1]).toMatchObject({
    delivered: 1,
    open: 0,
    canceled: 0,
    pairs: 3,
  });
});
