import { useLayoutEffect, type RefObject } from "react";

type ShopWindow = Window & {
  navigation?: { currentEntry?: { index: number }; canGoBack: boolean };
};
let navigated = false;

export function goBack(router: { back(): void; replace(path: string): void }) {
  const navigation = (window as ShopWindow).navigation;
  if (
    navigation?.canGoBack ??
    (history.length > 1 &&
      (navigated || document.referrer.startsWith(location.origin + "/")))
  )
    router.back();
  else router.replace("/");
}

export function useShopMotion(root: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const mark = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest("a[href]"))
        navigated = true;
    };
    const el = root.current;
    el?.addEventListener("click", mark);
    return () => el?.removeEventListener("click", mark);
  }, [root]);
}
