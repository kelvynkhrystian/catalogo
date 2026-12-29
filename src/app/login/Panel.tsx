"use client";
import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import {
  Wallet,
  ShoppingCart,
  DatabaseBackup,
  History,
  KeyRound,
  Info,
  Boxes,
  Tags,
  Ticket,
  ChartPie,
  LayoutDashboard,
  ShoppingBag,
  Package,
  Settings,
  LogOut,
  Menu,
  X,
  Store,
  ChevronRight,
} from "lucide-react";
import Activity from "./Activity";
import { Logo } from "../../Logo";
import { logout } from "./actions";
import css from "./Panel.module.scss";
const pages = [
  ["dashboard", "Painel geral", LayoutDashboard],
  ["pedidos", "Pedidos", ShoppingBag],
  ["venda", "Nova venda", ShoppingCart],
  ["financeiro", "Financeiro", Wallet],
  ["estoque", "Estoque", Boxes],
  ["configuracoes", "Configurações", Settings],
] as const;
const config = [
  ["configuracoes", "Geral", Settings],
  ["credenciais", "Credenciais", KeyRound],
  ["backup", "Backup", DatabaseBackup],
  ["registros", "Registros", History],
  ["info", "Info", Info],
] as const;
const inventory = [
  ["geral", "Geral", ChartPie],
  ["produtos", "Produtos", Package],
  ["categorias", "Categorias", Tags],
] as const;
export default function Panel({
  tab,
  logo,
}: {
  tab: string;
  logo: string | null;
}) {
  const inStock = inventory.some(([key]) => key === tab);
  const [expanded, setExpanded] = useState(
    inStock
      ? "estoque"
      : config.some(([k]) => k === tab)
        ? "configuracoes"
        : "",
  );
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const media = matchMedia("(min-width:1024px)");
    const close = () => ref.current?.close();
    media.addEventListener("change", close);
    return () => media.removeEventListener("change", close);
  }, []);
  const links = (
    <div className={css.links}>
      <div className={css.brand}>
        <div className={css.mark}>
          <Logo src={logo} />
        </div>
        <button aria-label="Fechar menu" onClick={() => ref.current?.close()}>
          <X />
        </button>
      </div>
      <nav aria-label="Principal">
        {pages.map(([key, label, Icon]) =>
          key === "estoque" || key === "configuracoes" ? (
            <div key={key}>
              <button
                aria-expanded={expanded === key}
                onClick={() => setExpanded(expanded === key ? "" : key)}
              >
                <Icon size={20} />
                {label}
                <ChevronRight size={18} />
              </button>
              {expanded === key && (
                <div className={css.sub}>
                  {(key === "estoque" ? inventory : config).map(
                    ([id, name, Item]) => (
                      <Link
                        key={id}
                        href={"/login?tab=" + id}
                        aria-current={tab === id ? "page" : undefined}
                        onClick={() => ref.current?.close()}
                      >
                        <Item size={18} />
                        {name}
                      </Link>
                    ),
                  )}
                  {key === "estoque" && (
                    <button disabled>
                      <Ticket size={18} />
                      Cupons<small>Em breve</small>
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <Link
              key={key}
              href={"/login?tab=" + key}
              aria-current={tab === key ? "page" : undefined}
              onClick={() => ref.current?.close()}
            >
              <Icon size={19} />
              {label}
              {tab === key && <ChevronRight size={16} />}
            </Link>
          ),
        )}
      </nav>
      <Link href="/">
        <Store size={18} />
        Ver loja
      </Link>
      <form action={logout}>
        <button>
          <LogOut size={18} />
          Sair
        </button>
      </form>
    </div>
  );
  return (
    <>
      <aside className={css.side}>{links}</aside>
      <dialog
        ref={ref}
        aria-label="Menu administrativo"
        className={css.drawer}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) ref.current?.close();
        }}
      >
        {links}
      </dialog>
      <header className={css.top}>
        <button
          aria-label="Abrir menu"
          aria-expanded={open}
          onClick={() => {
            ref.current?.showModal();
            setOpen(true);
          }}
        >
          <Menu size={22} />
        </button>
        <div className={css.title}>
          <Logo src={logo} />
          <h1>
            {tab === "notificacoes" ? "Notificações" : null}
            {
              [...pages, ...inventory, ...config].find(
                ([key]) => key === tab,
              )?.[1]
            }
          </h1>
        </div>
        <Activity />
      </header>
    </>
  );
}
