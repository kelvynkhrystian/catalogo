"use client";
import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import {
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
import { Logo } from "../../Logo";
import { logout } from "./actions";
import css from "./Panel.module.scss";
const pages = [
  ["dashboard", "Dashboard", LayoutDashboard],
  ["pedidos", "Pedidos", ShoppingBag],
  ["produtos", "Produtos", Package],
  ["configuracoes", "Configurações", Settings],
] as const;
export default function Panel({
  tab,
  logo,
}: {
  tab: string;
  logo: string | null;
}) {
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
        <Logo src={logo} />
        <button aria-label="Fechar menu" onClick={() => ref.current?.close()}>
          <X />
        </button>
      </div>
      <nav aria-label="Principal">
        {pages.map(([key, label, Icon]) => (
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
        ))}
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
          <strong>{pages.find(([key]) => key === tab)?.[1]}</strong>
        </div>
        <Link href="/" aria-label="Ver loja">
          <Store size={20} />
          <span>Ver loja</span>
        </Link>
      </header>
    </>
  );
}
