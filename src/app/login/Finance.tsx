import Submit from "./Submit";
import { db } from "../../db";
import { expense } from "./actions";
import { range } from "../../finance";
import Report from "./Report";
import css from "./admin.module.scss";
export default async function Finance() {
  const now = new Date().getTime();
  const gte = new Date(
    Math.min(range("ano", now).start, range("semana", now).start),
  );
  const [orders, expenses, states] = await Promise.all([
    db.purchase.findMany({
      where: { simulated: false, status: "Concluído", completedAt: { gte } },
      select: { completedAt: true, id: true, total: true },
    }),
    db.expense.findMany({
      where: { createdAt: { gte } },
      select: { createdAt: true, description: true, amount: true },
    }),
    db.purchase.findMany({
      where: {
        simulated: false,
        status: { in: ["Confirmado", "Cancelado"] },
        createdAt: { gte },
      },
      select: { createdAt: true, status: true, total: true },
    }),
  ]);
  const entries = [
    ...orders.map((o) => ({
      date: +o.completedAt!,
      label: "Venda #" + o.id.slice(0, 8).toUpperCase(),
      value: o.total,
    })),
    ...expenses.map((e) => ({
      date: +e.createdAt,
      label: e.description,
      value: -e.amount,
    })),
  ];
  return (
    <div className={css.config}>
      <Report
        states={states.map((s) => ({
          date: +s.createdAt,
          status: s.status,
          total: s.total,
        }))}
        entries={entries}
        now={now}
      />
      <section>
        <h2>Registrar despesa</h2>
        <form action={expense}>
          <label>
            Descrição
            <input
              placeholder="Ex. Embalagens"
              name="description"
              required
              minLength={2}
              maxLength={120}
            />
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
          <Submit>Salvar despesa</Submit>
        </form>
      </section>
    </div>
  );
}
