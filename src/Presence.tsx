"use client";
import { useEffect, useState } from "react";
import { heartbeat, online } from "./visitorActions";
import { Users } from "lucide-react";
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
export function Online({ period }: { period: Period }) {
  const [count, setCount] = useState<{ live: number; visits: number } | null>(
    null,
  );
  useEffect(() => {
    const update = () => {
      if (!document.hidden)
        void online(period)
          .then(setCount)
          .catch(() => setCount(null));
    };
    update();
    const timer = setInterval(update, 20000);
    return () => clearInterval(timer);
  }, [period]);
  return (
    <>
      <div className={css.online}>
        <Users size={20} />
        <div>
          Na loja agora<small>Navegadores ativos nos últimos 2 min</small>
        </div>
        <strong>{count?.live ?? "—"}</strong>
      </div>
      <div className={css.online}>
        <Users size={20} />
        <div>
          Visitas · {periods[period]}
          <small>Nova visita após 30 min de inatividade</small>
        </div>
        <strong>{count?.visits ?? "—"}</strong>
      </div>
    </>
  );
}
