import { db } from "../../db";
import { money } from "../../shop";
import { expense } from "./actions";
import css from "./admin.module.scss";
export default async function Finance() {
  const where = { simulated: false, status: "Concluído" };
  const [sales, costs, orders, expenses] = await Promise.all([
    db.purchase.aggregate({ where, _sum: { total: true } }),
    db.expense.aggregate({ _sum: { amount: true } }),
    db.purchase.findMany({ where, orderBy: { completedAt: "desc" }, take: 20 }),
    db.expense.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
  ]);
  const income = sales._sum.total ?? 0,
    out = costs._sum.amount ?? 0;
  const recent = [
    ...orders.map((o) => ({
      date: o.completedAt ?? o.createdAt,
      label: "Venda #" + o.id.slice(0, 8).toUpperCase(),
      value: o.total,
    })),
    ...expenses.map((e) => ({
      date: e.createdAt,
      label: e.description,
      value: -e.amount,
    })),
  ]
    .sort((a, b) => +b.date - +a.date)
    .slice(0, 20);
  return (
    <div className={css.config}>
      <section>
        <h2>Resumo acumulado</h2>
        <div className={css.row}>
          Vendas concluídas<b>{money(income)}</b>
        </div>
        <div className={css.row}>
          Despesas<b>{money(out)}</b>
        </div>
        <div className={css.row}>
          Saldo das vendas menos despesas<b>{money(income - out)}</b>
        </div>
        <p>Não inclui pedidos simulados, pendentes ou cancelados.</p>
      </section>
      <section>
        <h2>Registrar despesa</h2>
        <form action={expense}>
          <label>
            Descrição
            <input name="description" required minLength={2} maxLength={120} />
          </label>
          <label>
            Valor (R$)
            <input
              name="amount"
              inputMode="decimal"
              required
              placeholder="0,00"
            />
          </label>
          <button>Salvar despesa</button>
        </form>
      </section>
      <section>
        <h2>Últimos lançamentos</h2>
        {recent.length ? (
          recent.map((r, i) => (
            <div className={css.row} key={i}>
              <div>
                {r.label}
                <br />
                <small>
                  {r.date.toLocaleDateString("pt-BR", {
                    timeZone: "America/Boa_Vista",
                  })}
                </small>
              </div>
              <b>{money(r.value)}</b>
            </div>
          ))
        ) : (
          <p>Sem lançamentos reais.</p>
        )}
      </section>
    </div>
  );
}
