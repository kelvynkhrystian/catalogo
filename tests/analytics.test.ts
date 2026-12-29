import { it, expect } from "vitest";
import { analyze } from "../src/analytics";
it("separa histórico, conversão e abandono sem duplicar visualizações", () => {
  const now = Date.parse("2026-12-29T10:00:00-04:00");
  const entry = {
    started: new Date(now - 3600000),
    seen: new Date(now - 1800000),
    viewed: "top,top,slim",
    added: true,
    ordered: false,
    source: "Google",
  };
  const result = analyze(
    [
      entry,
      { ...entry, source: null },
      { ...entry, ordered: true },
      { ...entry, seen: new Date(now) },
      { ...entry, started: new Date(now - 86400000) },
    ],
    "hoje",
    now,
  );
  expect(result).toMatchObject({
    total: 4,
    tracked: 3,
    added: 3,
    abandoned: 1,
    converted: 1,
    sources: [["Google", 3]],
    views: [
      ["top", 3],
      ["slim", 3],
    ],
  });
  expect(result.chart.reduce((sum, v) => sum + v.count, 0)).toBe(4);
});
