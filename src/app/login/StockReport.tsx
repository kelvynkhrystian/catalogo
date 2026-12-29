"use client";
import { useState } from "react";
import Image from "next/image";
import {
  ChevronDown,
  PackageCheck,
  CircleX,
  Clock3,
  ShoppingBag,
  Trophy,
  CalendarDays,
} from "lucide-react";
import { periods, type Period } from "../../finance";
import type { stockReport } from "../../stockReport";
import { photos } from "../../productPhoto";
import { money } from "../../shop";
import css from "./StockReport.module.scss";
import finance from "./Report.module.scss";
import admin from "./admin.module.scss";

type Data = ReturnType<typeof stockReport>;
const date = (ms: number) =>
  new Date(ms).toLocaleDateString("pt-BR", { timeZone: "America/Boa_Vista" });
export default function StockReport({
  data,
  example,
  now,
}: {
  data: Data;
  example: Data | null;
  now: number;
}) {
  const [period, choose] = useState<Period>("semana");
  const [preview, toggle] = useState(false);
  const current = (preview && example ? example : data).find(
    (r) => r.period === period,
  )!;
  const { delivered, canceled, open, pairs, top, start } = current;
  return (
    <div className={css.report}>
      <h2 className={admin.pageTitle}>Relatório de produtos</h2>
      <div
        className={finance.filters}
        role="group"
        aria-label="Período do relatório"
      >
        {data.map(({ period: key }) => (
          <button
            key={key}
            aria-pressed={key === period}
            onClick={() => choose(key)}
          >
            {periods[key]}
          </button>
        ))}
      </div>
      <small className={finance.date}>
        <CalendarDays size={16} />
        {date(start)}
        {period !== "hoje" && " até " + date(now)} · Boa Vista
      </small>
      {example && (
        <button className={css.preview} onClick={() => toggle(!preview)}>
          {preview
            ? "Simulação ativa · Voltar aos dados reais"
            : "Ver exemplo com pedidos simulados"}
        </button>
      )}
      <dl aria-live="polite">
        {(
          [
            ["Entregues", delivered, PackageCheck],
            ["Cancelados", canceled, CircleX],
            ["Em aberto", open, Clock3],
            ["Pares vendidos", pairs, ShoppingBag],
          ] as const
        ).map(([title, value, Icon]) => (
          <div key={title}>
            <dt>
              <Icon size={18} />
              {title}
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <details className={css.ranking}>
        <summary>
          <Trophy size={20} />
          Mais vendidos
          <ChevronDown size={20} />
        </summary>
        {top.length ? (
          <ol>
            {top.map(({ name, product, qty, value }, index) => (
              <li key={index}>
                <b>{index + 1}º</b>
                {product && (
                  <Image
                    src={product.image || "/pares/" + photos[product.photo]}
                    width={40}
                    height={48}
                    alt=""
                    loading="lazy"
                    unoptimized
                  />
                )}
                <div>
                  <strong>{name}</strong>
                  <small>{money(value)}</small>
                  <div className={css.track}>
                    <div style={{ width: (100 * qty) / top[0].qty + "%" }} />
                  </div>
                </div>
                <strong>
                  {qty} {qty === 1 ? "par" : "pares"}
                </strong>
              </li>
            ))}
          </ol>
        ) : (
          <p>Nenhuma venda concluída para os pedidos deste período.</p>
        )}
      </details>
      <small>
        Pedidos criados no período. Entregues inclui retiradas e vendas diretas
        concluídas. O ranking soma os pares vendidos de cada modelo em todas as
        cores e tamanhos.
      </small>
    </div>
  );
}
