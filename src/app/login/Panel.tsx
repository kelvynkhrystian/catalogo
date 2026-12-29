"use client";
import { Online } from "../../Presence";
import Submit from "./Submit";
import { useRef, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  PanelsTopLeft,
  Images,
  Star,
  PanelBottom,
  ChartNoAxesCombined,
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
  ["analises", "Análises", ChartNoAxesCombined],
  ["pedidos", "Pedidos", ShoppingBag],
  ["venda", "Nova venda", ShoppingCart],
  ["financeiro", "Financeiro", Wallet],
  ["estoque", "Estoque", Boxes],
  ["vitrine", "Vitrine", PanelsTopLeft],
  ["configuracoes", "Configurações", Settings],
] as const;
const showcase = [
  ["banners", "Banners", Images],
  ["destaques", "Destaques", Star],
  ["rodape", "Rodapé", PanelBottom],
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
      : showcase.some(([k]) => k === tab)
        ? "vitrine"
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
  const router = useRouter();
  function flow(exit = false, href?: string) {
    const el = ref.current;
    if (!el?.open || el.dataset.closing) return;
    const finish = () => {
      if (exit) {
        el.close();
        delete el.dataset.closing;
        if (href) router.push(href);
      }
    };
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) {
      finish();
      return;
    }
    if (exit) el.dataset.closing = "true";
    el.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    const rows = el.querySelectorAll(
      "div:first-child > nav > *, nav + a, nav ~ form, [data-presence], ." +
        css.brand,
    );
    rows.forEach((row, i) =>
      row.animate(
        [
          { opacity: 0, transform: "translate(-52px,-8px)" },
          { opacity: 1, transform: "none" },
        ],
        {
          delay: exit ? i * 12 : 80 + i * 38,
          duration: exit ? 150 : 300,
          direction: exit ? "reverse" : "normal",
          fill: exit ? "forwards" : "backwards",
          easing: "ease-out",
        },
      ),
    );
    const slide = el.animate(
      [{ transform: "translateX(-100%)" }, { transform: "none" }],
      {
        duration: exit ? 270 : 360,
        easing: exit ? "ease-in" : "cubic-bezier(.2,.75,.2,1)",
        direction: exit ? "reverse" : "normal",
      },
    );
    if (exit) slide.onfinish = finish;
  }
  function navigate(href: string) {
    return (e: { preventDefault: () => void }) => {
      if (ref.current?.open) {
        e.preventDefault();
        flow(true, href);
      }
    };
  }
  const links = (
    <div className={css.links}>
      <div className={css.brand}>
        <Link
          href="/login?tab=dashboard"
          aria-label="Ir ao painel geral"
          onClick={(e) => navigate("/login?tab=dashboard")(e)}
          className={css.mark}
        >
          <Logo src={logo} />
        </Link>
        <button aria-label="Fechar menu" onClick={() => flow(true)}>
          <X />
        </button>
      </div>
      <Online />
      <nav aria-label="Principal">
        {pages.map(([key, label, Icon]) =>
          key === "vitrine" || key === "estoque" || key === "configuracoes" ? (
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
                  {(key === "estoque"
                    ? inventory
                    : key === "vitrine"
                      ? showcase
                      : config
                  ).map(([id, name, Item]) => (
                    <Link
                      key={id}
                      href={"/login?tab=" + id}
                      aria-current={tab === id ? "page" : undefined}
                      onNavigate={(e) => navigate("/login?tab=" + id)(e)}
                    >
                      <Item size={18} />
                      {name}
                    </Link>
                  ))}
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
              onNavigate={(e) => navigate("/login?tab=" + key)(e)}
            >
              <Icon size={19} />
              {label}
              {tab === key && <ChevronRight size={16} />}
            </Link>
          ),
        )}
      </nav>
      <Link href="/" onNavigate={(e) => navigate("/")(e)}>
        <Store size={18} />
        Ver loja
      </Link>
      <form action={logout}>
        <Submit>
          <LogOut size={18} />
          Sair
        </Submit>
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
        onCancel={(e) => {
          e.preventDefault();
          flow(true);
        }}
        onClose={() => {
          setOpen(false);
          if (ref.current) delete ref.current.dataset.closing;
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) flow(true);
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
            flow();
            setOpen(true);
          }}
        >
          <Menu size={22} />
        </button>
        <div className={css.title}>
          <button
            className={css.refresh}
            aria-label="Atualizar página"
            onClick={() => window.location.reload()}
          >
            <Logo src={logo} />
          </button>
          <h1>
            {tab === "notificacoes" ? "Notificações" : null}
            {
              [...pages, ...inventory, ...showcase, ...config].find(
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
