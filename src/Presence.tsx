"use client";
import {
  createContext,
  useContext,
  type ReactNode,
  useEffect,
  useState,
} from "react";
import { heartbeat, online } from "./visitorActions";
import { Users, ChartNoAxesColumn } from "lucide-react";
import { periods, type Period } from "./finance";
import css from "./Presence.module.scss";
let fallback: { id: string; at: number } | undefined;
export function visitId() {
  const at = Date.now();
  let prev = fallback;
  try {
    prev = JSON.parse(localStorage.getItem("ari-visit") || "null") ?? fallback;
  } catch {}
  const id =
    prev && prev.at > at - 1800000 && typeof prev.id === "string"
      ? prev.id
      : crypto.randomUUID();
  fallback = { id, at };
  try {
    localStorage.setItem("ari-visit", JSON.stringify(fallback));
  } catch {}
  return id;
}

function origin() {
  const tag = new URLSearchParams(location.search)
    .get("utm_source")
    ?.toLowerCase();
  let host = "";
  try {
    host = new URL(document.referrer).hostname;
  } catch {}
  const source = tag || host;
  if (!source || source === location.hostname) return "Direto ou desconhecido";
  for (const [name, label] of Object.entries({
    google: "Google",
    instagram: "Instagram",
    facebook: "Facebook",
    whatsapp: "WhatsApp",
    bing: "Bing",
    tiktok: "TikTok",
  })) {
    if (
      source === name ||
      source === name + ".com" ||
      source.endsWith("." + name + ".com") ||
      source === name + ".com.br" ||
      source.endsWith("." + name + ".com.br")
    )
      return label;
  }
  return "Outras origens";
}
export function signal(event?: { product?: string; added?: boolean }) {
  if (
    document.hidden ||
    (window.parent !== window && location.search === "?checkGA=1")
  )
    return;
  void heartbeat(visitId(), origin(), event).catch(() => {});
}
export function useProductView(slug: string) {
  useEffect(() => {
    signal({ product: slug });
  }, [slug]);
}
export function Visit() {
  useEffect(() => {
    const ping = () => signal();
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
const LiveContext = createContext<ReturnType<typeof usePresence>>({
  period: "semana",
  count: null,
});
export function PresenceProvider({
  children,
  selected,
}: {
  children: ReactNode;
  selected?: string;
}) {
  const state = usePresence(selected);
  return <LiveContext.Provider value={state}>{children}</LiveContext.Provider>;
}
export function LiveCount() {
  return <>{useContext(LiveContext).count?.live ?? "—"}</>;
}
export function Online() {
  const { period, count } = useContext(LiveContext);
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
