"use client";
import { useEffect, useRef, useState } from "react";

// Mantém o indicador perceptível sem adiar a operação.
export function useBusy() {
  const [busy, setBusy] = useState(false);
  const until = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  function update(active: boolean) {
    window.clearTimeout(timer.current);
    if (active) {
      until.current = performance.now() + 450;
      setBusy(true);
    } else {
      timer.current = window.setTimeout(
        () => setBusy(false),
        Math.max(0, until.current - performance.now()),
      );
    }
  }
  return [busy, update] as const;
}
