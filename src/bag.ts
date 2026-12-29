import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Line } from "./shop";
type State = {
  items: Line[];
  change: (line: Line, delta: number) => void;
  clear: () => void;
  replaceLine: (old: Line, next: Line) => void;
};
export const useBag = create<State>()(
  persist(
    (set) => ({
      items: [],
      clear: () => set({ items: [] }),
      replaceLine: (old, next) =>
        set(({ items }) => {
          const match = items.find(
            (i) => i !== old && i.slug === next.slug && i.size === next.size,
          );
          if (!items.includes(old) || next.qty + (match?.qty ?? 0) > 20)
            return { items };
          return {
            items: items
              .filter((i) => i !== match)
              .map((i) =>
                i === old ? { ...next, qty: next.qty + (match?.qty ?? 0) } : i,
              ),
          };
        }),
      change: (line, delta) =>
        set(({ items }) => {
          const old = items.find(
            (i) => i.slug === line.slug && i.size === line.size,
          );
          const qty = Math.min(20, (old?.qty || 0) + delta);
          return {
            items: old
              ? items
                  .map((i) => (i === old ? { ...line, qty } : i))
                  .filter((i) => i.qty > 0)
              : qty > 0
                ? [...items, { ...line, qty }]
                : items,
          };
        }),
    }),
    {
      name: "ari-v1",
      skipHydration: true,
      partialize: ({ items }) => ({ items }),
    },
  ),
);
