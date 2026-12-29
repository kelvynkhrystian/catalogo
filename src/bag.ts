import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Line } from "./shop";
type State = {
  items: Line[];
  likes: string[];
  change: (line: Line, delta: number) => void;
  toggle: (slug: string) => void;
  clear: () => void;
};
export const useBag = create<State>()(
  persist(
    (set) => ({
      items: [],
      likes: [],
      clear: () => set({ items: [] }),
      toggle: (slug) =>
        set(({ likes }) => ({
          likes: likes.includes(slug)
            ? likes.filter((s) => s !== slug)
            : [...likes, slug],
        })),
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
    { name: "ari-v1", skipHydration: true },
  ),
);
