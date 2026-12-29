import { range, periods, type Period } from "../../finance";
import { Online } from "../../Presence";
import Link from "next/link";
import {
  Plus,
  ShoppingBag,
  Clock3,
  Package,
  Wallet,
  ChevronRight,
  Inbox,
} from "lucide-react";
import { db } from "../../db";
import { money } from "../../shop";
import styles from "./admin.module.scss";
export default async function Dashboard({ selected }: { selected?: string }) {
  const period =
    (Object.keys(periods) as Period[]).find((k) => k === selected) ?? "semana";
  const now = new Date().getTime();
  const createdAt = {
    gte: new Date(range(period, now).start),
    lte: new Date(now),
  };
  const [total, pending, active, sales, recent] = await Promise.all([
    db.purchase.count({ where: { createdAt, simulated: false } }),
    db.purchase.count({
      where: { createdAt, simulated: false, status: "Recebido" },
    }),
    db.product.count({ where: { active: true, parkedBy: null } }),
    db.purchase.aggregate({
      where: {
        simulated: false,
        status: "Concluído",
        OR: [{ completedAt: createdAt }, { completedAt: null, createdAt }],
      },
      _sum: { total: true },
    }),
    db.purchase.findMany({
      where: { createdAt },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        simulated: true,
        name: true,
        id: true,
        status: true,
        total: true,
      },
    }),
  ]);
  const cards = [
    ["Pedidos", total, "Total recebido", ShoppingBag],
    ["Pendentes", pending, "Aguardam confirmação", Clock3],
    ["Produtos ativos", active, "Visíveis na loja", Package],
    ["Vendas", money(sales._sum.total ?? 0), "Pedidos concluídos", Wallet],
  ] as const;
  return (
    <>
      <div className={styles.periodBar}>
        <h2 className={styles.pageTitle}>Painel</h2>
        <nav aria-label="Período">
          {Object.entries(periods).map(([k, v]) => (
            <Link
              key={k}
              href={"/login?tab=dashboard&periodo=" + k}
              aria-current={period === k ? "page" : undefined}
            >
              {v}
            </Link>
          ))}
        </nav>
      </div>
      <div className={styles.cards}>
        {cards.map(([label, value, hint, Icon]) => (
          <article key={label}>
            <div>
              {label}
              <Icon size={30} />
            </div>
            <strong>{value}</strong>
            <small>{hint}</small>
          </article>
        ))}
      </div>
      <Online key={period} period={period} />
      <div className={styles.columns}>
        <section>
          <h2>
            Últimos pedidos
            <Link href="/login?tab=pedidos">
              Ver todos <ChevronRight size={15} />
            </Link>
          </h2>
          {recent.length ? (
            recent.map((o) => (
              <Link
                className={styles.row}
                key={o.id}
                href={"/login?tab=pedidos#pedido-" + o.id}
              >
                <div>
                  {o.name}
                  <br />
                  <small>
                    #{o.id.slice(0, 8).toUpperCase()}
                    {o.simulated ? " · Simulação" : ""}
                  </small>
                </div>
                <span>
                  {o.status === "Concluído" ? "Concluído/Entregue" : o.status}
                </span>
                <b>{money(o.total)}</b>
              </Link>
            ))
          ) : (
            <div className={styles.empty}>
              <Inbox size={32} />
              Nenhum pedido recebido
            </div>
          )}
        </section>
        <section>
          <h2>Acesso rápido</h2>
          <Link className={styles.row} href="/login?tab=venda">
            <Plus size={19} />
            Registrar nova venda
            <ChevronRight size={17} />
          </Link>
          <Link className={styles.row} href="/login?tab=produtos">
            <Package size={19} />
            Gerenciar produtos
            <ChevronRight size={17} />
          </Link>
          <Link className={styles.row} href="/login?tab=configuracoes">
            <StoreIcon size={19} />
            Personalizar loja
            <ChevronRight size={17} />
          </Link>
        </section>
      </div>
    </>
  );
}
import { Store as StoreIcon } from "lucide-react";
