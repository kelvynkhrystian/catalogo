import { useLayoutEffect, type RefObject } from "react";

type ShopWindow = Window & {
  navigation?: { currentEntry?: { index: number }; canGoBack: boolean };
};
let previous: { path: string; index?: number } | undefined;
let returning = false;
let navigated = false;

export function goBack(router: { back(): void; replace(path: string): void }) {
  returning = true;
  const navigation = (window as ShopWindow).navigation;
  if (
    navigation?.canGoBack ??
    (history.length > 1 &&
      (navigated || document.referrer.startsWith(location.origin + "/")))
  )
    router.back();
  else router.replace("/");
}

const targets = [
  "header > div > *",
  "main > h1",
  ".filters > *",
  ".grid > article",
  ".hero",
  ".benefits > div",
  ".heading",
  ".cats > a",
  ".promo",
  ".end",
  ".mainPhoto",
  ".detail > div:last-child > *",
  ".panel > *",
  ".empty",
  "main > button",
  "footer > div > *",
].join(",");

export function useShopMotion(root: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const index = (window as ShopWindow).navigation?.currentEntry?.index;
    const path = location.pathname;
    const back =
      returning ||
      path === "/" ||
      (index !== undefined &&
        previous?.index !== undefined &&
        index < previous.index);
    const changed = previous && previous.path !== path;
    if (changed) navigated = true;
    previous = { path, index };
    returning = false;
    const markHistory = () => {
      returning = (window as ShopWindow).navigation?.currentEntry == null;
    };
    window.addEventListener("popstate", markHistory);
    const animations: Animation[] = [];
    if (changed && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const distance = Math.min(innerWidth * 0.58, 340) * (back ? 1 : -1);
      const visible = Array.from(
        el.querySelectorAll<HTMLElement>(targets),
      ).filter((node) => node.offsetWidth > 0);
      visible.forEach((node, i) => {
        const header = node.closest("header");
        const speed = [1, 0.82, 0.93, 0.74][i % 4];
        const start = distance * speed * (header ? 0.32 : 1);
        const animation = node.animate(
          [
            { translate: start + "px 0", opacity: 0 },
            { translate: "0px 0", opacity: 1 },
          ],
          {
            duration: (header ? 410 : 610) * speed,
            delay: Math.min(i * 29, 260),
            fill: "backwards",
            easing: "cubic-bezier(.18,.78,.23,1)",
          },
        );
        animations.push(animation);
      });
    }
    return () => {
      window.removeEventListener("popstate", markHistory);
      animations.forEach((a) => a.cancel());
    };
  }, [root]);
}
