"use client";
import type { Product } from "@prisma/client";
import { useState, useRef } from "react";
import { registerSale } from "./actions";
import { money, type Line } from "../../shop";
import styles from "./admin.module.scss";
export default function Sale({ products }: { products: Product[] }) {
  const [slug, setSlug] = useState(products[0]?.slug),
    [items, setItems] = useState<Line[]>([]),
    [message, setMessage] = useState(""),
    [delivery, setDelivery] = useState(false),
    [busy, setBusy] = useState(false);
  const id = useRef("");
  const p = products.find((i) => i.slug === slug);
  if (!p) return <p>Cadastre um produto visível antes de vender.</p>;
  return (
    <div className={styles.config}>
      <section>
        <h2>Itens da venda</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const size = String(data.get("size")),
              qty = Number(data.get("qty"));
            const existing = items.find(
              (i) => i.slug === slug && i.size === size,
            );
            if (
              (existing?.qty ?? 0) + qty > 20 ||
              items.length >= 40 ||
              (p.stock !== null &&
                items.reduce((n, i) => n + (i.slug === slug ? i.qty : 0), 0) +
                  qty >
                  p.stock)
            ) {
              setMessage(
                "Confira o estoque e o limite de 20 pares por tamanho.",
              );
              return;
            }
            setMessage("");
            setItems(
              existing
                ? items.map((i) =>
                    i === existing ? { ...i, qty: i.qty + qty } : i,
                  )
                : [...items, { slug, size, qty, price: p.price }],
            );
          }}
        >
          <label>
            Produto
            <select
              aria-label="Produto"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
            >
              {products.map((i) => (
                <option key={i.slug} value={i.slug}>
                  {i.model} {i.color} · {money(i.price)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tamanho
            <select key={slug} name="size">
              {p.sizes.split(",").map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Quantidade
            <input placeholder="1"
              type="number"
              name="qty"
              min="1"
              max="20"
              defaultValue="1"
              required
            />
          </label>
          <p>
            {p.stock === null
              ? "Estoque não informado. Venda sem baixa para este produto."
              : "Estoque: " + p.stock + " pares"}
          </p>
          <button>Adicionar item</button>
        </form>
        {items.map((r, i) => (
          <div key={r.slug + r.size} className={styles.row}>
            {r.qty} × {r.slug} · {r.size} · {money(r.qty * r.price)}
            <button onClick={() => setItems(items.filter((_, j) => j !== i))}>
              Remover
            </button>
          </div>
        ))}
        <strong>
          Total {money(items.reduce((s, r) => s + r.qty * r.price, 0))}
        </strong>
      </section>
      <section>
        <h2>Cliente</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            setBusy(true);
            const data = new FormData(e.currentTarget);
            id.current ||= crypto.randomUUID();
            try {
              setMessage(
                await registerSale({
                  id: id.current,
                  items,
                  customer: {
                    name: data.get("name"),
                    phone: String(data.get("phone")).replace(/\D/g, ""),
                    mode: delivery ? "Entrega" : "Retirada",
                    address: data.get("address") || "",
                  },
                }),
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Nome
            <input placeholder="Nome do cliente" name="name" required minLength={3} />
          </label>
          <label>
            Celular com DDD
            <input placeholder="(95) 99999-9999" name="phone" type="tel" required />
          </label>
          <label>
            Recebimento
            <select onChange={(e) => setDelivery(e.target.value === "Entrega")}>
              <option>Retirada</option>
              <option>Entrega</option>
            </select>
          </label>
          {delivery && (
            <label>
              Endereço
              <input placeholder="Rua, número, bairro e cidade" name="address" required minLength={8} />
            </label>
          )}
          <button disabled={!items.length || busy}>
            Concluir venda e dar baixa
          </button>
        </form>
      </section>
      {message && <p role="alert">{message}</p>}
    </div>
  );
}
