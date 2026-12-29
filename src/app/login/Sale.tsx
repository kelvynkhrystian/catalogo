"use client";
import Image from "next/image";
import Link from "next/link";
import { photos } from "../../productPhoto";
import { remaining } from "../../inventory";
import css from "./Sale.module.scss";
import type { Product } from "@prisma/client";
import { useState, useRef } from "react";
import { registerSale } from "./actions";
import { money, type Line } from "../../shop";
import styles from "./admin.module.scss";
export default function Sale({ products }: { products: Product[] }) {
  const [slug, setSlug] = useState(""),
    [search, setSearch] = useState(""),
    [chosen, pick] = useState(""),
    [items, setItems] = useState<Line[]>([]),
    [message, setMessage] = useState(""),
    [delivery, setDelivery] = useState(false),
    [busy, setBusy] = useState(false);
  const id = useRef("");
  const p = products.find((i) => i.slug === slug);
  const normalize = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const matches = products.filter((v) =>
    normalize(search)
      .trim()
      .split(/\s+/)
      .every((word) =>
        normalize([v.model, v.color, v.slug].join(" ")).includes(word),
      ),
  );
  const sizes = p?.bySize
    ? p.sizes.split(",").filter((s) => remaining(p, s, items) > 0)
    : [];
  const size = sizes.includes(chosen) ? chosen : sizes[0];
  const max = p && size ? remaining(p, size, items) : 0;
  return (
    <div className={styles.config}>
      <section>
        <h2>Itens da venda</h2>
        <label>
          Produto
          <input
            type="search"
            placeholder="Nome, cor ou código"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSlug("");
              pick("");
            }}
          />
        </label>
        <div className={css.results}>
          {(p ? [p] : matches).map((v) => (
            <button
              key={v.slug}
              type="button"
              aria-pressed={p === v}
              onClick={() => {
                setSlug(p ? "" : v.slug);
                pick("");
                setMessage("");
              }}
            >
              <Image
                loading="lazy"
                src={v.image || "/pares/" + photos[v.photo]}
                alt=""
                width={70}
                height={84}
                unoptimized
              />
              <span>
                {v.model} {v.color}
                <small>
                  {v.slug.toUpperCase()} ·{" "}
                  {v.bySize ? v.stock + " pares" : "Sem grade"}
                </small>
                <b>{money(v.price)}</b>
              </span>
              {p && <small>Trocar</small>}
            </button>
          ))}
          {!matches.length && <p>Nenhum produto encontrado.</p>}
        </div>
        {p && !p.bySize && (
          <p>
            Informe o saldo por tamanho em{" "}
            <Link href="/login?tab=produtos">Produtos</Link> para vender esta
            cor.
          </p>
        )}
        {p && p.bySize && !size && (
          <p>Não há mais pares disponíveis nesta cor.</p>
        )}
        {p && size && (
          <form
            key={slug + size + max}
            onSubmit={(e) => {
              e.preventDefault();
              const qty = Number(new FormData(e.currentTarget).get("qty"));
              const existing = items.find(
                (i) => i.slug === slug && i.size === size,
              );
              if (
                !Number.isInteger(qty) ||
                qty < 1 ||
                qty > max ||
                (!existing && items.length >= 40)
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
              Tamanho
              <select
                name="size"
                value={size}
                onChange={(e) => pick(e.target.value)}
              >
                {sizes.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Quantidade
              <input
                placeholder="1"
                type="number"
                name="qty"
                min="1"
                max={max}
                onChange={(e) => {
                  if (Number(e.target.value) > max)
                    e.target.value = String(max);
                }}
                defaultValue="1"
                required
              />
            </label>
            <p>
              Disponível para adicionar · {max} {max === 1 ? "par" : "pares"}
            </p>
            <button>Adicionar item</button>
          </form>
        )}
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
            <input
              placeholder="Nome do cliente"
              name="name"
              required
              minLength={3}
            />
          </label>
          <label>
            Celular com DDD
            <input
              placeholder="(95) 99999-9999"
              name="phone"
              type="tel"
              required
            />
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
              <input
                placeholder="Rua, número, bairro e cidade"
                name="address"
                required
                minLength={8}
              />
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
