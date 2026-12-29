"use client";
import { useEffect, useState } from "react";
import { heartbeat, online } from "./visitorActions";
import { Users } from "lucide-react";
import css from "./Presence.module.scss";
export function Visit() {
  useEffect(() => {
    let id = crypto.randomUUID();
    try {
      const key = "ari-visit";
      const previous = JSON.parse(localStorage.getItem(key) || "null");
      if (previous?.at > Date.now() - 120000 && previous.id) id = previous.id;
    } catch {}
    const ping = () => {
      if (document.hidden) return;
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
export function Online() {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    const update = () => {
      if (!document.hidden)
        void online()
          .then(setCount)
          .catch(() => setCount(null));
    };
    update();
    const timer = setInterval(update, 20000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className={css.online}>
      <Users size={20} />
      <div>
        Na loja agora<small>Navegadores ativos nos últimos 2 min</small>
      </div>
      <strong>{count ?? "—"}</strong>
    </div>
  );
}
