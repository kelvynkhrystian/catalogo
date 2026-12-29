import { it, expect } from "vitest";
import { range, report } from "../src/finance";
const now = Date.parse("2026-01-01T05:00:00Z");
it("respeita meia-noite de Boa Vista e semana iniciada na segunda", () => {
  expect(range("hoje", now).start).toBe(Date.parse("2026-01-01T04:00:00Z"));
  expect(range("semana", now).start).toBe(Date.parse("2025-12-29T04:00:00Z"));
  expect(range("mes", Date.parse("2024-02-20T12:00:00Z")).bins).toHaveLength(
    29,
  );
});
it("soma apenas lançamentos dentro do período e acumula saldo negativo", () => {
  const rows = [
    { date: now - 7200000, label: "anterior", value: 2000 },
    { date: now, label: "compra", value: -500 },
    { date: now + 1, label: "futura", value: 100 },
  ];
  expect(report(rows, "semana", now).bins[3].balance).toBe(1500);
  expect(report(rows, "ano", now).income).toBe(0);
  expect(report(rows, "hoje", now).bins[0].balance).toBe(-500);
});
