"use client";
import { useEffect, useState } from "react";
import { heartbeat, online } from "./visitorActions";
import { Users, ChartNoAxesColumn } from "lucide-react";
import { periods, type Period } from "./finance";
import css from "./Presence.module.scss";
export function Visit() {
  useEffect(() => {
    let id = crypto.randomUUID(),
      last = 0;
    const ping = () => {
      if (document.hidden) return;
      const now = Date.now();
      if (now - last >= 1800000) id = crypto.randomUUID();
      last = now;
      try {
        const prev = JSON.parse(localStorage.getItem("ari-visit") || "null");
        if (prev?.at > now - 1800000 && prev.id) id = prev.id;
      } catch {}
      try {
        localStorage.setItem(
          "ari-visit",
          JSON.stringify({ id, at: Date.now() }),
        );
      } catch {}
      void heartbeat(id).catch(() => {});
    };
    ping();
    const timer = setInterval(ping, 40000);
    document.addEventListener("visibilitychange", ping);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", ping);
    };
  }, []);
  return null;
}
export function usePresence(selected?: string) {
  const period =
    (Object.keys(periods) as Period[]).find((k) => k === selected) ?? "semana";
  const [count, setCount] = useState<{
    live: number;
    visits: number;
    period: Period;
  } | null>(null);
  useEffect(() => {
    let active = true;
    const update = () => {
      if (!document.hidden)
        void online(period)
          .then((value) => {
            if (active) setCount(value ? { ...value, period } : null);
          })
          .catch(() => {
            if (active) setCount(null);
          });
    };
    update();
    const timer = setInterval(update, 20000);
    document.addEventListener("visibilitychange", update);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [period]);
  return { period, count: count?.period === period ? count : null };
}
export function Online({ period, count }: ReturnType<typeof usePresence>) {
  return (
    <div className={css.online} data-presence="" aria-label="Visitas da loja">
      <div title="Navegadores ativos nos últimos 2 min">
        <Users size={17} />
        <span>Na loja agora</span>
        <strong>{count?.live ?? "—"}</strong>
      </div>
      <div title="Nova visita após 30 minutos sem sinal">
        <ChartNoAxesColumn size={17} />
        <span>Visitas · {periods[period]}</span>
        <strong>{count?.visits ?? "—"}</strong>
      </div>
    </div>
  );
}
