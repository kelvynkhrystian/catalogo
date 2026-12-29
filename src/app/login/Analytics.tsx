import GoogleSettings from "./GoogleSettings";
import Link from "next/link";
import {
  Activity,
  Users,
  ShoppingBag,
  ShoppingCart,
  ChartColumn,
  Globe,
  Eye,
  ArrowUpRight,
} from "lucide-react";
import { LiveCount } from "../../Presence";
import { db } from "../../db";
import { periods, type Period, range } from "../../finance";
import { analyze } from "../../analytics";
import styles from "./admin.module.scss";
import css from "./Analytics.module.scss";

const date = (ms: number) =>
  new Date(ms).toLocaleDateString("pt-BR", { timeZone: "America/Boa_Vista" });
export default async function Analytics({ selected }: { selected?: string }) {
  const period =
    (Object.keys(periods) as Period[]).find((k) => k === selected) ?? "semana";
  const now = new Date().getTime();
  const rows = await db.storeVisit.findMany({
    where: { started: { gte: new Date(range(period, now).start) } },
    select: {
      started: true,
      seen: true,
      source: true,
      viewed: true,
      added: true,
      ordered: true,
    },
  });
  const {
    start,
    chart,
    total,
    tracked,
    added,
    abandoned,
    converted,
    sources,
    views,
  } = analyze(rows, period, now);
  const products = await db.product.findMany({
    where: { slug: { in: views.map(([slug]) => slug) } },
    select: { slug: true, model: true, color: true },
  });
  const names = new Map(
    products.map((p) => [
      p.slug,
      [p.model, p.color].filter(Boolean).join(" · "),
    ]),
  );
  const max = Math.max(1, ...chart.map((b) => b.count));
  return (
    <>
      <div className={styles.periodBar}>
        <h2 className={styles.pageTitle}>Análises</h2>
        <nav aria-label="Período">
          {Object.entries(periods).map(([k, v]) => (
            <Link
              key={k}
              href={"/login?tab=analises&periodo=" + k}
              aria-current={k === period ? "page" : undefined}
            >
              {v}
            </Link>
          ))}
        </nav>
      </div>
      <div className={css.report}>
        <small>
          {date(start)}
          {period !== "hoje" && " até " + date(now)} · Boa Vista
        </small>
        <dl>
          <div>
            <dt>
              <Activity />
              Na loja agora
            </dt>
            <dd>
              <LiveCount />
            </dd>
            <small>Últimos 2 minutos</small>
          </div>
          <div>
            <dt>
              <Users />
              Visitas
            </dt>
            <dd>{total}</dd>
            <small>Sessões iniciadas</small>
          </div>
          <div>
            <dt>
              <ShoppingBag />
              Com sacola
            </dt>
            <dd>{tracked ? added : "—"}</dd>
            <small>Adicionaram itens</small>
          </div>
          <div>
            <dt>
              <ShoppingCart />
              Conversão
            </dt>
            <dd>
              {tracked
                ? (converted / tracked).toLocaleString("pt-BR", {
                    style: "percent",
                    maximumFractionDigits: 1,
                  })
                : "—"}
            </dd>
            <small>
              {converted}{" "}
              {converted === 1 ? "sessão com pedido" : "sessões com pedido"}
            </small>
          </div>
        </dl>
        <section>
          <h2>
            <ChartColumn />
            Visitas por{" "}
            {period === "hoje" ? "horário" : period === "ano" ? "mês" : "dia"}
          </h2>
          <div className={css.chart}>
            {chart.map(({ time, count, label }) => (
              <div key={time} title={date(time) + " · " + count + " visitas"}>
                <b>{count}</b>
                <i style={{ height: Math.max(2, (count / max) * 105) }} />
                <small>{label}</small>
              </div>
            ))}
          </div>
        </section>
        <div className={css.columns}>
          <section>
            <h2>
              <Globe />
              Origem das visitas
            </h2>
            {sources.length === 0 && (
              <p>Aguardando visitas com origem registrada.</p>
            )}
            {sources.map(([name, n]) => (
              <div className={css.row} key={name}>
                <span>{name}</span>
                <b>{n}</b>
                <div>
                  <i style={{ width: (100 * n) / tracked + "%" }} />
                </div>
              </div>
            ))}
          </section>
          <section>
            <h2>
              <Eye />
              Produtos mais vistos
            </h2>
            {views.length === 0 && (
              <p>
                Abra um produto ou a compra rápida na loja para registrar a
                primeira visualização.
              </p>
            )}
            {views.map(([slug, n], idx) => (
              <div className={css.row} key={slug}>
                <span>
                  {idx + 1}º · {names.get(slug) ?? slug}
                </span>
                <b>{n}</b>
                <div>
                  <i style={{ width: (100 * n) / views[0][1] + "%" }} />
                </div>
              </div>
            ))}
            <small>
              Uma visualização por produto e sessão, incluindo a compra rápida.
            </small>
          </section>
        </div>
        <section>
          <h2>
            <ShoppingBag />
            Sacolas e pedidos
          </h2>
          <p>
            Sessões com item adicionado <b>{tracked ? added : "—"}</b>
          </p>
          <p>
            Sacolas abandonadas <b>{tracked ? abandoned : "—"}</b>
          </p>
          <p>
            Sessões com pedido registrado <b>{tracked ? converted : "—"}</b>
          </p>
          <small>
            Após 30 minutos sem atividade, a sacola sem pedido conta como
            abandonada. A conversão considera pedidos registrados na vitrine,
            mesmo que ainda estejam pendentes.
          </small>
        </section>
        <small>
          Detalhes disponíveis em {tracked} de {total} visitas. Sessões
          anteriores ao rastreamento detalhado entram apenas no total e no
          gráfico.
        </small>
        <section>
          <GoogleSettings
            origin={
              process.env.APP_URL ? new URL(process.env.APP_URL).origin : ""
            }
            initial={
              (await db.googleAnalytics.findUnique({ where: { id: 1 } }))
                ?.measurement ?? ""
            }
          />
        </section>
        <section>
          <h2>
            <Globe />
            Pesquisas no Google
          </h2>
          <p>
            Para consultar os termos que trouxeram visitantes à loja, verifique
            o domínio no Search Console e abra o relatório de desempenho.
          </p>
          <Link
            href="https://search.google.com/search-console/performance/search-analytics"
            target="_blank"
            rel="noopener noreferrer"
          >
            Abrir Search Console <ArrowUpRight size={16} />
          </Link>
        </section>
      </div>
    </>
  );
}
