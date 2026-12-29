"use client";
import { useBusy } from "../../useBusy";
import DownloadLink from "./DownloadLink";
import Submit from "./Submit";
import type { Purchase } from "@prisma/client";
import { useEffect, useState } from "react";
import {
  ChevronDown,
  Download,
  MessageCircle,
  Package,
  Truck,
} from "lucide-react";
import { money, type OrderedItem } from "../../shop";
import tools from "./Products.module.scss";
import { Search, SlidersHorizontal } from "lucide-react";
import { status, searchOrders } from "./actions";
import css from "./Orders.module.scss";
export default function Orders({
  orders,
  store,
  automatic,
}: {
  orders: Purchase[];
  store: string;
  automatic: boolean;
}) {
  const empty = { q: "", state: "", mode: "", kind: "", page: 1 };
  const [filters, set] = useState(empty),
    [expand, toggle] = useState(false),
    [results, show] = useState<Purchase[]>([]),
    [error, failed] = useState(false),
    [loading, wait] = useState(false);
  const active = !!(
    filters.q ||
    filters.state ||
    filters.mode ||
    filters.kind ||
    filters.page > 1
  );
  const list = active ? results : orders;
  function update(delta: Partial<typeof filters>) {
    set({ ...filters, page: 1, ...delta });
    wait(true);
    failed(false);
  }
  useEffect(() => {
    if (!active) return;
    let live = true;
    const timer = setTimeout(() => {
      searchOrders(filters)
        .then((rows) => {
          if (live) show(rows);
        })
        .catch(() => {
          if (live) failed(true);
        })
        .finally(() => {
          if (live) wait(false);
        });
    }, 220);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [filters, active, orders]);
  useEffect(() => {
    const target = document.getElementById(location.hash.slice(1));
    if (target instanceof HTMLDetailsElement) {
      target.open = true;
      target.scrollIntoView();
    }
  }, []);
  return (
    <>
      <div className={tools.tools}>
        <label>
          <Search size={21} />
          <input
            type="search"
            maxLength={100}
            aria-label="Buscar pedidos"
            placeholder="Nome, celular ou nº do pedido"
            value={filters.q}
            onChange={(e) => update({ q: e.target.value })}
          />
        </label>
        <button
          aria-label="Filtros de pedidos"
          aria-expanded={expand}
          onClick={() => toggle(!expand)}
        >
          <SlidersHorizontal size={23} />
        </button>
      </div>
      {expand && (
        <div className={css.filters}>
          <select
            aria-label="Filtrar por situação"
            value={filters.state}
            onChange={(e) => update({ state: e.target.value })}
          >
            <option value="">Todas as situações</option>
            <option>Recebido</option>
            <option>Confirmado</option>
            <option value="Concluído">Concluído/Entregue</option>
            <option>Cancelado</option>
          </select>
          <select
            aria-label="Filtrar por recebimento"
            value={filters.mode}
            onChange={(e) => update({ mode: e.target.value })}
          >
            <option value="">Entrega e retirada</option>
            <option>Entrega</option>
            <option>Retirada</option>
          </select>
          <select
            aria-label="Filtrar por origem"
            value={filters.kind}
            onChange={(e) => update({ kind: e.target.value })}
          >
            <option value="">Reais e simulados</option>
            <option value="real">Reais</option>
            <option value="direta">Venda direta</option>
            <option value="loja">Loja online</option>
            <option value="simulado">Simulados</option>
          </select>
        </div>
      )}
      {active && (
        <div className={tools.applied}>
          <button onClick={() => update(empty)}>Limpar filtros</button>
        </div>
      )}
      <div className={css.orders}>
        {active && loading ? (
          <p role="status">Buscando…</p>
        ) : error ? (
          <p role="alert">Falha ao buscar pedidos.</p>
        ) : !list.length ? (
          <p>
            {active ? "Nenhum pedido encontrado." : "Nenhum pedido recebido."}
          </p>
        ) : (
          list
            .slice(0, 20)
            .map((o) => (
              <Card
                key={o.id + o.status}
                o={o}
                store={store}
                automatic={automatic}
              />
            ))
        )}
      </div>
      <div className={tools.applied}>
        {filters.page > 1 && (
          <button onClick={() => update({ page: filters.page - 1 })}>
            Anteriores
          </button>
        )}
        {list.length > 20 && (
          <button onClick={() => update({ page: filters.page + 1 })}>
            Próximos
          </button>
        )}
      </div>
    </>
  );
}
function Card({
  o,
  store,
  automatic,
}: {
  o: Purchase;
  store: string;
  automatic: boolean;
}) {
  const [busy, setBusy] = useBusy(),
    [result, setResult] = useState("");
  const code = o.id.slice(0, 8).toUpperCase(),
    url = "/login/pedido?id=" + o.id;
  const rows = o.rows as OrderedItem[];
  const qty = rows.reduce((n, r) => n + r.qty, 0);
  const phone = o.phone.replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
  const Icon = o.address ? Truck : Package;
  async function send() {
    if (
      !confirm(
        "Enviar o PDF do pedido #" +
          code +
          " para " +
          o.name +
          " em " +
          phone +
          " pelo WhatsApp?",
      )
    )
      return;
    setBusy(true);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "X-Send-Order": o.id },
      });
      setResult(
        res.ok
          ? "PDF aceito pelo WhatsApp."
          : "Envio não confirmado. Confira a conversa antes de tentar novamente.",
      );
    } catch {
      setResult("Verifique a conversa antes de tentar novamente.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <details id={"pedido-" + o.id}>
      <summary>
        <div>
          <span>
            #{code}{" "}
            {o.simulated
              ? "· Simulação"
              : o.origin === "direta"
                ? "· Venda direta"
                : o.origin === "loja"
                  ? "· Loja online"
                  : ""}
          </span>
          <em data-status={o.status}>
            {o.status === "Concluído" ? "Concluído/Entregue" : o.status}
          </em>
        </div>
        <div>
          <strong>{o.name}</strong>
          <ChevronDown size={18} />
        </div>
        <small>{phone}</small>
        <small>
          {o.createdAt.toLocaleString("pt-BR", {
            timeZone: "America/Boa_Vista",
            dateStyle: "short",
            timeStyle: "short",
          })}
        </small>
        <div>
          <span>
            <Icon size={17} />
            {o.address ? "Entrega" : "Retirada"} · {qty}{" "}
            {qty === 1 ? "par" : "pares"}
          </span>
          <b>{money(o.total)}</b>
        </div>
      </summary>
      <div className={css.body}>
        <h3>Itens do pedido</h3>
        {rows.map((r) => (
          <div className={css.line} key={r.slug + r.size}>
            <div>
              <strong>{r.model ?? r.title}</strong>
              <small>Código: {r.slug.toUpperCase()}</small>
              {r.color && <small>Cor: {r.color}</small>}
              <small>
                Tam. {r.size} · {r.qty} × {money(r.price)}
              </small>
            </div>
            <b>{money(r.qty * r.price)}</b>
          </div>
        ))}
        <div className={css.line}>
          Subtotal<b>{money(o.total)}</b>
        </div>
        <form action={status}>
          <input type="hidden" name="id" value={o.id} />
          <label>
            Situação
            <select aria-label="Situação" name="status" defaultValue={o.status}>
              {["Recebido", "Confirmado", "Concluído", "Cancelado"].map((s) => (
                <option key={s} value={s}>
                  {s === "Concluído" ? "Concluído/Entregue" : s}
                </option>
              ))}
            </select>
          </label>
          <Submit>Atualizar pedido</Submit>
        </form>
        <DownloadLink href={url}>
          <Download size={18} />
          Baixar PDF do pedido
        </DownloadLink>
        {o.simulated ? (
          <p>Simulação local. Envio e baixa de estoque desativados.</p>
        ) : o.status === "Confirmado" ? (
          automatic ? (
            <button onClick={send} aria-busy={busy} disabled={busy}>
              {busy ? "Enviando…" : "Enviar confirmação e PDF pelo WhatsApp"}
            </button>
          ) : (
            <>
              <a
                href={
                  "https://wa.me/55" +
                  o.phone +
                  "?text=" +
                  encodeURIComponent(
                    "Olá, " +
                      o.name +
                      "! Seu pedido #" +
                      code +
                      " foi confirmado por " +
                      store +
                      ". Subtotal " +
                      money(o.total) +
                      ".",
                  )
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={18} />
                Confirmar no WhatsApp
              </a>
              <p>
                Baixe o PDF e anexe na conversa. Envio automático não
                configurado.
              </p>
            </>
          )
        ) : o.status === "Recebido" ? (
          <p>Atualize a situação para Confirmado para liberar o envio.</p>
        ) : null}
        {result && <p role="status">{result}</p>}
      </div>
    </details>
  );
}
