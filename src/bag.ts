import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Line } from "./shop";
type State = {
  items: Line[];
  change: (line: Line, delta: number) => void;
  clear: () => void;
};
export const useBag = create<State>()(
  persist(
    (set) => ({
      items: [],
      clear: () => set({ items: [] }),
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
