export const periods = {
  hoje: "Hoje",
  semana: "Semana",
  mes: "Mês",
  ano: "Ano",
};
export type Period = keyof typeof periods;
export type Entry = { date: number; label: string; value: number };
const hour = 3600000,
  day = 24 * hour;
const zone = 4 * hour;
const local = (timestamp: number) => new Date(timestamp - zone);
export function range(period: Period, now: number) {
  const date = local(now),
    year = date.getUTCFullYear(),
    month = date.getUTCMonth();
  const today = Date.UTC(year, month, date.getUTCDate()) + zone;
  const start =
    period === "hoje"
      ? today
      : period === "semana"
        ? today - ((date.getUTCDay() + 6) % 7) * day
        : Date.UTC(year, period === "ano" ? 0 : month, 1) + zone;
  const count = {
    hoje: 8,
    semana: 7,
    mes: new Date(Date.UTC(year, month + 1, 0)).getUTCDate(),
    ano: 12,
  }[period];
  const bins = Array.from({ length: count }, (_, i) => {
    const time =
      period === "ano"
        ? Date.UTC(year, i, 1) + zone
        : start + i * (period === "hoje" ? 3 * hour : day);
    const label =
      period === "hoje"
        ? String(i * 3).padStart(2, "0") + "h"
        : period === "semana"
          ? ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"][i]
          : period === "mes"
            ? String(i + 1)
            : [
                "Jan",
                "Fev",
                "Mar",
                "Abr",
                "Mai",
                "Jun",
                "Jul",
                "Ago",
                "Set",
                "Out",
                "Nov",
                "Dez",
              ][i];
    return { time, label, sales: 0, costs: 0, balance: 0 };
  });
  return { start, bins };
}
export function report(entries: Entry[], period: Period, now: number) {
  const { start, bins } = range(period, now);
  const recent = entries
    .filter((r) => r.date >= start && r.date <= now)
    .sort((a, b) => b.date - a.date);
  let income = 0,
    out = 0;
  for (const r of recent) {
    const bin = bins.findLast((b) => b.time <= r.date)!;
    if (r.value > 0) bin.sales += r.value;
    else bin.costs -= r.value;
  }
  for (const bin of bins) {
    income += bin.sales;
    out += bin.costs;
    bin.balance = income - out;
  }
  return { recent, income, out, bins, start };
}
