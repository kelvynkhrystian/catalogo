"use client";
import { useState } from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  CalendarDays,
} from "lucide-react";
import { report, periods, type Period, type Entry } from "../../finance";
import { money } from "../../shop";
import css from "./Report.module.scss";
import admin from "./admin.module.scss";
const date = (ms: number) =>
  new Date(ms).toLocaleDateString("pt-BR", { timeZone: "America/Boa_Vista" });
const short = (v: number) =>
  new Intl.NumberFormat("pt-BR", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(v / 100);
export default function Report({
  states,
  entries,
  now,
}: {
  states: { date: number; status: string; total: number }[];
  entries: Entry[];
  now: number;
}) {
  const [period, choose] = useState<Period>("mes"),
    [preview, toggle] = useState(false),
    [selected, pick] = useState<number | null>(null);
  const { recent, income, out, bins, start } = report(entries, period, now);
  const demo = preview && !recent.length;
  if (demo) {
    let total = 0;
    bins.forEach((b, i) => {
      b.sales = [20000, 11800, 36000, 23500, 43000, 30500, 49000, 27000][i % 8];
      b.costs = [5300, 15400, 11200, 7500, 16500][i % 5];
      total += b.sales - b.costs;
      b.balance = total;
    });
  }
  const max = Math.max(100, ...bins.flatMap((b) => [b.sales, b.costs]));
  const end = demo ? bins.length - 1 : bins.findLastIndex((b) => b.time <= now);
  const balances = bins.slice(0, end + 1).map((b) => b.balance);
  const high = Math.max(0, ...balances),
    low = Math.min(0, ...balances);
  const step = 300 / bins.length,
    x = (i: number) => 42 + (i + 0.5) * step;
  const y = (value: number) =>
    138 - (118 * (value - low)) / (high - low || 100);
  const path =
    "M42 " + y(0) + balances.map((v, i) => " L" + x(i) + " " + y(v)).join("");
  const active = selected === null ? null : bins[selected];
  return (
    <>
      <div className={css.filters}>
        {(Object.keys(periods) as Period[]).map((key) => (
          <button
            key={key}
            aria-pressed={key === period}
            onClick={() => {
              choose(key);
              pick(null);
            }}
          >
            {periods[key]}
          </button>
        ))}
      </div>
      <div className={css.date}>
        <CalendarDays size={16} />
        {date(start)}
        {period !== "hoje" && " até " + date(now)}
      </div>
      <div className={css.summary}>
        <div>
          <span>
            <ArrowUpRight />
            Vendas
          </span>
          <strong>{money(income)}</strong>
        </div>
        <div>
          <span>
            <ArrowDownRight />
            Despesas
          </span>
          <strong>{money(out)}</strong>
        </div>
        <div>
          <span>
            <Wallet />
            Saldo do período
          </span>
          <strong>{money(income - out)}</strong>
        </div>
      </div>
      <section>
        <h2>Situação dos pedidos</h2>
        {["Confirmado", "Cancelado"].map((status) => {
          const group = states.filter(
            (s) => s.status === status && s.date >= start && s.date <= now,
          );
          return (
            <div className={css.state} key={status}>
              <span>
                {status === "Confirmado" ? "Confirmados" : "Cancelados"} (
                {group.length})
              </span>
              <strong>
                {money(group.reduce((sum, o) => sum + o.total, 0))}
              </strong>
            </div>
          );
        })}
        <small>
          Pedidos criados no período. Recebidos ficam em espera. Só as vendas
          concluídas entram no saldo, pela data de conclusão.
        </small>
      </section>
      {!recent.length && (
        <div className={css.empty}>
          {demo
            ? "Gráficos com valores fictícios"
            : "Sem lançamentos no período"}
          <button
            onClick={() => {
              toggle(!demo);
              pick(null);
            }}
          >
            {demo ? "Sair da prévia" : "Ver exemplo"}
          </button>
        </div>
      )}
      <div className={css.charts}>
        {[false, true].map((balance) => (
          <section key={String(balance)}>
            <h2>
              {balance ? "Saldo acumulado" : "Vendas e despesas"}
              {demo && <small>Exemplo</small>}
            </h2>
            <div className={css.legend}>
              {balance ? (
                <span>Saldo em R$</span>
              ) : (
                <>
                  <span>Vendas</span>
                  <span>Despesas</span>
                </>
              )}
            </div>
            <svg
              viewBox="0 0 354 167"
              role="img"
              aria-label={
                balance
                  ? "Evolução do saldo em reais"
                  : "Vendas e despesas em reais"
              }
            >
              {[0, 0.5, 1].map((t) => (
                <g key={t}>
                  <line
                    x1="42"
                    x2="342"
                    y1={138 - 118 * t}
                    y2={138 - 118 * t}
                    stroke="#e6eaf0"
                    strokeDasharray="4 3"
                  />
                  <text x="36" y={142 - 118 * t} textAnchor="end">
                    {!recent.length && !demo && t > 0
                      ? ""
                      : short(balance ? low + (high - low) * t : max * t)}
                  </text>
                </g>
              ))}
              {active && (
                <rect
                  x={x(selected!) - step / 2}
                  y={10}
                  width={step}
                  height="130"
                  fill="#14253c09"
                />
              )}
              {balance ? (
                <>
                  <path
                    d={path + " L" + x(end) + " " + y(0) + " Z"}
                    fill="#345de914"
                  />
                  <path
                    d={path}
                    fill="none"
                    stroke="#365bd0"
                    strokeWidth="2.6"
                    strokeLinejoin="round"
                  />
                  {balances.map((v, i) => (
                    <circle
                      key={i}
                      cx={x(i)}
                      cy={y(v)}
                      r={selected === i ? 5 : 2.5}
                      fill="#365bd0"
                    />
                  ))}
                </>
              ) : (
                bins.map((b, i) => (
                  <g key={i}>
                    {[b.sales, b.costs].map((v, j) => (
                      <rect
                        key={j}
                        x={x(i) + (j === 0 ? -0.35 : 0.03) * step}
                        width={step * 0.32}
                        y={138 - (118 * v) / max}
                        height={(118 * v) / max}
                        rx={Math.min(3, step * 0.12)}
                        fill={j ? "#e60000" : "#008862"}
                      />
                    ))}
                  </g>
                ))
              )}
              {bins.map((b, i) => (
                <g key={i}>
                  {(period !== "mes" || i % 5 === 0) && (
                    <text textAnchor="middle" x={x(i)} y="157">
                      {b.label}
                    </text>
                  )}
                  <rect
                    x={42 + i * step}
                    width={step}
                    height="165"
                    fill="transparent"
                    onClick={() => pick(i === selected ? null : i)}
                    style={{ cursor: "pointer" }}
                  />
                </g>
              ))}
            </svg>
            {active && (
              <p>
                {period === "hoje"
                  ? active.label
                  : period === "ano"
                    ? active.label
                    : date(active.time)}{" "}
                ·{" "}
                {selected! > end
                  ? "Sem lançamentos"
                  : balance
                    ? money(active.balance)
                    : "Vendas " +
                      money(active.sales) +
                      " · Despesas " +
                      money(active.costs)}
              </p>
            )}
          </section>
        ))}
      </div>
      <section>
        <h2>Últimos lançamentos</h2>
        {recent.length ? (
          recent.slice(0, 20).map((r, i) => (
            <div className={admin.row} key={i}>
              <div>
                {r.label}
                <br />
                <small>{date(r.date)}</small>
              </div>
              <b>{money(r.value)}</b>
            </div>
          ))
        ) : (
          <p>Nenhuma venda concluída ou despesa neste período.</p>
        )}
      </section>
    </>
  );
}
