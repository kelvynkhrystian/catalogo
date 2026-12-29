import { byModel, showcaseSlugs } from "../src/inventory";
import { it, expect } from "vitest";
import { contact, discount, line, quote } from "../src/shop";
import type { Product } from "@prisma/client";
const p = {
  slug: "azul",
  active: true,
  model: "Top",
  color: "Azul",
  sizes: "39/40",
  price: 3990,
} as Product;
const item = { slug: p.slug, qty: 2, size: "39/40", price: 3990 };
it("soma centavos", () => expect(quote([item], [p]).total).toBe(7980));
it("recusa duplicação", () => expect(() => quote([item, item], [p])).toThrow());
it("recusa produto oculto", () =>
  expect(() => quote([item], [{ ...p, active: false }])).toThrow());
it("recusa preço alterado", () =>
  expect(() => quote([{ ...item, price: 1 }], [p])).toThrow());
it("recusa numeração indisponível", () =>
  expect(() => quote([{ ...item, size: "33/34" }], [p])).toThrow());
it("calcula desconto", () =>
  expect(discount({ original: 5000, price: 4000 })).toBe(20));
it("limita quantidade", () =>
  expect(line.safeParse({ ...item, qty: 21 }).success).toBe(false));
it("exige endereço na entrega", () =>
  expect(
    contact.safeParse({
      name: "Ana",
      phone: "11999999999",
      mode: "Entrega",
      address: "",
    }).success,
  ).toBe(false));
it("não usa o saldo de outra numeração nem de outra cor", () => {
  const grade = {
    ...p,
    sizes: "39/40,41/42",
    stock: 9,
    bySize: JSON.stringify({ "39/40": 1, "41/42": 8 }),
  };
  expect(() =>
    quote([item], [grade, { ...p, slug: "preta", stock: 20 }]),
  ).toThrow();
  expect(quote([{ ...item, qty: 1 }], [grade]).total).toBe(3990);
});

it("separa itens sem cor das variações de mesmo modelo", () => {
  const single = { ...p, slug: "unico", color: "" };
  expect(
    Array.from(
      byModel([single, p, { ...p, slug: "rosa", color: "Rosa" }]).values(),
    ).map((g) => g.length),
  ).toEqual([1, 2]);
  expect(quote([{ ...item, slug: single.slug }], [single]).rows[0].title).toBe(
    single.model,
  );
});

it("usa apenas as cores marcadas como capa e agrupa o modelo sem consultar vendas", async () => {
  const red = { ...p, slug: "red", color: "Vermelho", featured: true };
  expect(
    await showcaseSlugs(
      [p, red, { ...p, slug: "pink", model: "Rosa", color: "" }],
      async () => {
        throw Error("ranking indevido");
      },
    ),
  ).toEqual(["red"]);
  expect(
    await showcaseSlugs([red, { ...p, featured: true }], async () => []),
  ).toEqual(["red"]);
});
it("sem marcações volta aos cinco modelos por pares pedidos", async () => {
  const models = Array.from({ length: 6 }, (_, i) => ({
    ...p,
    slug: String(i),
    model: String(i),
    featured: false,
  }));
  expect(
    await showcaseSlugs(models, async () => [
      ["5", 9],
      ["3", 2],
    ]),
  ).toEqual(["5", "3", "0", "1", "2"]);
});
