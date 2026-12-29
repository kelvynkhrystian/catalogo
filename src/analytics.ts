import type { StoreVisit } from "@prisma/client";
import { range, type Period } from "./finance";

type Visit = Pick<
  StoreVisit,
  "source" | "started" | "seen" | "added" | "ordered" | "viewed"
>;
export function analyze(rows: Visit[], period: Period, now: number) {
  const { bins, start } = range(period, now);
  const chart = bins
    .filter((b) => b.time <= now)
    .map(({ label, time }) => ({ label, time, count: 0 }));
  const sources = new Map<string, number>(),
    views = new Map<string, number>();
  let total = 0,
    tracked = 0,
    added = 0,
    abandoned = 0,
    converted = 0;
  for (const v of rows) {
    const at = v.started.getTime();
    if (at < start || at > now) continue;
    total++;
    chart[chart.findLastIndex((b) => b.time <= at)].count++;
    if (!v.source) continue;
    tracked++;
    sources.set(v.source, (sources.get(v.source) || 0) + 1);
    if (v.added) added++;
    if (v.ordered) converted++;
    if (v.added && !v.ordered && now - v.seen.getTime() >= 1800000) abandoned++;
    if (v.viewed)
      for (const slug of new Set(v.viewed.split(",")))
        views.set(slug, (views.get(slug) || 0) + 1);
  }
  const rank = (m: Map<string, number>) => [...m].sort((a, b) => b[1] - a[1]);
  return {
    start,
    chart,
    total,
    tracked,
    added,
    abandoned,
    converted,
    sources: rank(sources),
    views: rank(views).slice(0, 5),
  };
}
