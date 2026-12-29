"use client";
import {
  Bell,
  Check,
  CheckCheck,
  ShoppingBag,
  Package,
  Settings,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import { activityFeed, markRead } from "./actions";
import css from "./Activity.module.scss";

export default function Activity({
  page,
  records = false,
}: {
  page?: number;
  records?: boolean;
}) {
  const [feed, setFeed] = useState<Awaited<ReturnType<typeof activityFeed>>>();
  const [error, setError] = useState(false);
  const refresh = useCallback(async () => {
    try {
      setFeed(await activityFeed(page ?? 1));
      setError(false);
    } catch {
      setError(true);
    }
  }, [page]);
  useEffect(() => {
    const update = () => {
      if (!document.hidden) void refresh();
    };
    const start = setTimeout(update, 0);
    const timer = setInterval(update, 30000);
    document.addEventListener("visibilitychange", update);
    window.addEventListener("activity-read", update);
    return () => {
      clearTimeout(start);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("activity-read", update);
    };
  }, [refresh]);
  async function read(id: number, all = false) {
    try {
      await markRead(id, all);
      window.dispatchEvent(new Event("activity-read"));
    } catch {
      setError(true);
    }
  }
  const content = (
    <div className={css.content}>
      <div className={css.head}>
        <strong>{page ? "Histórico de atividades" : "Notificações"}</strong>
        {feed?.count && feed.items.length && (!page || page === 1) ? (
          <button onClick={() => read(feed.items[0].id, true)}>
            <CheckCheck size={17} />
            Marcar todas como lidas
          </button>
        ) : null}
      </div>
      {error ? (
        <button onClick={refresh}>Falha ao atualizar. Tentar novamente</button>
      ) : !feed ? (
        <p>Carregando…</p>
      ) : !feed.items.length ? (
        <p>Nenhuma atividade registrada.</p>
      ) : null}
      {feed?.items.slice(0, page ? 20 : 5).map((item) => {
        const Icon = /pedido/i.test(item.title)
          ? ShoppingBag
          : /produto/i.test(item.title)
            ? Package
            : /configura/i.test(item.title)
              ? Settings
              : ShieldCheck;
        return (
          <div key={item.id} className={css.item} data-new={!item.readAt}>
            <Icon size={20} />
            <div>
              <strong>{item.title}</strong>
              <p>{item.detail}</p>
              <time dateTime={item.createdAt.toISOString()}>
                {item.createdAt.toLocaleString("pt-BR", {
                  timeZone: "America/Sao_Paulo",
                  dateStyle: "short",
                  timeStyle: "short",
                })}
              </time>
            </div>
            {!item.readAt && (
              <button
                title="Marcar como lida"
                aria-label={"Marcar como lida — " + item.title}
                onClick={() => read(item.id)}
              >
                <Check size={18} />
              </button>
            )}
          </div>
        );
      })}
      {page ? (
        <div className={css.head}>
          {page > 1 && (
            <Link
              href={
                "/login?tab=" +
                (records ? "registros" : "notificacoes") +
                "&page=" +
                (page - 1)
              }
            >
              Anteriores
            </Link>
          )}
          {feed?.more && (
            <Link
              href={
                "/login?tab=" +
                (records ? "registros" : "notificacoes") +
                "&page=" +
                (page + 1)
              }
            >
              Próximas
            </Link>
          )}
        </div>
      ) : (
        <Link
          href="/login?tab=notificacoes"
          onClick={() =>
            document.getElementById("recent-activity")?.hidePopover()
          }
        >
          Ver todas as notificações <ArrowRight size={16} />
        </Link>
      )}
    </div>
  );
  if (page) return content;
  return (
    <>
      <button
        className={css.bell}
        popoverTarget="recent-activity"
        aria-label={"Notificações, " + (feed?.count ?? 0) + " não lidas"}
        onClick={refresh}
      >
        <Bell size={21} />
        {!!feed?.count && <b>{feed.count > 99 ? "99+" : feed.count}</b>}
      </button>
      <div id="recent-activity" popover="auto" className={css.popup}>
        {content}
      </div>
    </>
  );
}
