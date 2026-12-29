"use client";
import { remaining } from "./inventory";
import { Visit } from "./Presence";
import Credits from "./Credits";
import type { Product, Store } from "@prisma/client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useShopMotion, goBack } from "./useShopMotion";
import Image from "next/image";
import Link from "next/link";
import {
  ShoppingBag,
  ArrowRight,
  Truck,
  CreditCard,
  ShieldCheck,
  Package,
  X,
  ArrowLeft,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { useBag } from "./bag";
import { money, discount } from "./shop";
import styles from "./shop.module.scss";
import Checkout from "./Checkout";
type P = Product;
import { Logo, sprite } from "./Logo";
import { photos } from "./productPhoto";
export function Photo({
  p,
}: {
  p: Pick<P, "image" | "photo" | "color"> & { model?: string };
}) {
  const src = p.image || "/pares/" + photos[p.photo];
  return (
    <ProductPhoto key={src} src={src} alt={p.color || p.model || "Produto"} />
  );
}

function useBannerReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const image = new window.Image();
    image.onload = image.onerror = () => setReady(true);
    image.src = "/referencia.png";
    return () => {
      image.onload = image.onerror = null;
    };
  }, []);
  return ready;
}
function ProductPhoto({ src, alt }: { src: string; alt: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <span className="photo" aria-busy={!loaded}>
      <Image
        src={src}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        alt={alt}
        fill
        sizes="(max-width: 649px) 42vw, 300px"
        style={{ objectFit: "contain" }}
      />
    </span>
  );
}
function Hero({ ready }: { ready: boolean }) {
  const [slide, set] = useState(0);
  const hero = useRef<HTMLElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let stopped = false,
      dispose = () => {};
    Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([{ gsap }, { ScrollTrigger }]) => {
        if (stopped || !hero.current) return;
        gsap.registerPlugin(ScrollTrigger);
        const ctx = gsap.context(() => {
          const scrollTrigger = {
            trigger: hero.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
          };
          if (slide === 0)
            gsap.to(".beach", {
              scale: 1.04,
              yPercent: 1.7,
              ease: "none",
              scrollTrigger,
            });
          else {
            gsap.to(".photo", {
              yPercent: 6,
              rotation: 3,
              ease: "none",
              scrollTrigger,
            });
            gsap.to(".campaign>div", {
              yPercent: -5,
              ease: "none",
              scrollTrigger,
            });
          }
        }, hero);
        dispose = () => ctx.revert();
      },
    );
    return () => {
      stopped = true;
      dispose();
    };
  }, [slide]);
  return (
    <section
      aria-busy={slide === 0 && !ready}
      ref={hero}
      className="hero"
      aria-label="Destaques"
    >
      <Link
        href={["/produtos", "/promocoes", "/infantil"][slide]}
        key={slide}
        aria-label={
          [
            "Conforto, estilo e alegria em cada passo! Ver produtos",
            "Ver promoções",
            "Ver coleção infantil",
          ][slide]
        }
      >
        {slide === 0 ? (
          <span className="beach" style={sprite(14, 111, 772, 420)} />
        ) : (
          <div className={"campaign slide" + slide}>
            <div>
              <b>{slide === 1 ? "Preços especiais" : "Pequenos passos"}</b>
              <strong>{slide === 1 ? "Promoções" : "Linha Kids"}</strong>
              <span>
                Ver coleção <ArrowRight size={18} />
              </span>
            </div>
            <Photo
              p={{
                photo: slide === 1 ? 1 : 6,
                image: null,
                color: slide === 1 ? "Amarelo" : "Dinossauros",
              }}
            />
          </div>
        )}
      </Link>
      <div className={slide ? "dots" : "dots embedded"}>
        {[0, 1, 2].map((n) => (
          <button
            key={n}
            aria-label={"Banner " + (n + 1)}
            aria-pressed={n === slide}
            onClick={() => set(n)}
          />
        ))}
      </div>
    </section>
  );
}
function Categories({
  covers,
  categories,
  items,
}: {
  covers: Record<string, string | null>;
  categories: Record<string, string>;
  items: P[];
}) {
  const drag = useRef({ start: 0, left: 0, active: false, moved: false });
  return (
    <div
      className="cats"
      aria-label="Categorias"
      role="group"
      onDragStart={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        const el = event.currentTarget;
        drag.current = {
          start: event.clientX,
          left: el.scrollLeft,
          active:
            event.pointerType === "mouse" &&
            event.button === 0 &&
            el.scrollWidth > el.clientWidth,
          moved: false,
        };
      }}
      onPointerMove={(event) => {
        const state = drag.current;
        if (!state.active || !(event.buttons & 1)) return;
        const delta = event.clientX - state.start;
        if (!state.moved && Math.abs(delta) < 5) return;
        state.moved = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.scrollLeft = state.left - delta;
      }}
      onPointerUp={() => {
        drag.current.active = false;
      }}
      onPointerCancel={() => {
        drag.current.active = false;
      }}
      onClickCapture={(event) => {
        if (drag.current.moved && event.detail) event.preventDefault();
      }}
    >
      {Object.entries(categories).map(([k, label]) => (
        <Link key={k} href={"/" + k} draggable={false}>
          <Photo
            p={
              covers[k]
                ? { image: covers[k], photo: 0, color: label }
                : (items.find((p) =>
                    k === "promocoes" ? discount(p) > 0 : p.category === k,
                  ) ?? {
                    photo:
                      (
                        {
                          promocoes: 0,
                          feminino: 10,
                          masculino: 9,
                          infantil: 6,
                        } as Record<string, number>
                      )[k] ?? 0,
                    image: null,
                    color: label,
                  })
            }
          />
          <span className="categoryName">{label}</span>
        </Link>
      ))}
    </div>
  );
}
function Heading({ name, to }: { name: string; to?: string }) {
  return (
    <div className="heading">
      <h2 className={to ? undefined : "accentTitle"}>{name}</h2>
      {to && (
        <Link href={to}>
          Ver todos <ArrowRight size={18} />
        </Link>
      )}
    </div>
  );
}
function Price({ p }: { p: P }) {
  return (
    <div className="price">
      {discount(p) > 0 && (
        <small>
          <s>{money(p.original!)}</s> −{discount(p)}%
        </small>
      )}
      {money(p.price)}
    </div>
  );
}
function Buy({
  p,
  size,
  choose,
}: {
  p: P;
  size?: string;
  choose?: () => void;
}) {
  const { items, change } = useBag();
  function buy() {
    if (!size) return choose?.();
    if (!remaining(p, size, items))
      return toast.error("Limite disponível para este tamanho atingido.");
    change({ slug: p.slug, size, price: p.price, qty: 1 }, 1);
    toast.success("Adicionado à sacola");
  }
  return (
    <button className="cta" onClick={buy}>
      <ShoppingBag /> Comprar
    </button>
  );
}
function Choices({ p, close }: { p: P; close?: () => void }) {
  const [size, set] = useState("");
  return (
    <>
      <b>Escolha o tamanho</b>
      <div className="sizes">
        {p.sizes
          .split(",")
          .filter((s) => remaining(p, s) > 0)
          .map((s) => (
            <button key={s} aria-pressed={size === s} onClick={() => set(s)}>
              {s}
            </button>
          ))}
      </div>
      {size ? (
        <Buy p={p} size={size} />
      ) : (
        <button disabled className="cta">
          {p.stock === 0 ? "Esgotado" : "Selecione o tamanho"}
        </button>
      )}
      {close ? (
        <button className="plain" onClick={close}>
          Continuar comprando
        </button>
      ) : (
        <Link className="plain" href="/sacola">
          Ver sacola
        </Link>
      )}
    </>
  );
}
function Modal({ p, close }: { p: P; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  function dismiss() {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return close();
    el.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(8px)" }], {
      duration: 140,
    }).onfinish = () => el.close();
  }
  return (
    <dialog
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      ref={ref}
      onClose={close}
      aria-label="Selecionar tamanho"
    >
      <button className="close" aria-label="Fechar" onClick={dismiss}>
        <X />
      </button>
      <h2>
        {p.model} {p.color}
      </h2>
      <Price p={p} />
      <Choices p={p} close={dismiss} />
    </dialog>
  );
}
function Grid({
  items,
  highlights = false,
}: {
  items: P[];
  highlights?: boolean;
}) {
  const [count, more] = useState(8);
  const [selected, set] = useState<P>();
  if (!items.length)
    return (
      <p className="empty">
        Nenhum produto encontrado. <Link href="/produtos">Ver catálogo</Link>
      </p>
    );
  return (
    <>
      <div className={highlights ? "grid highlights" : "grid"}>
        {items.slice(0, count).map((p) => (
          <article key={p.slug}>
            <Link className="info" href={"/produto/" + p.slug}>
              <Photo p={p} />
              <h3>
                {p.model}
                {p.color && (
                  <>
                    <br />
                    {p.color}
                  </>
                )}
              </h3>
              <Price p={p} />
            </Link>
            <Buy p={p} choose={() => set(p)} />
          </article>
        ))}
      </div>
      {items.length > count && (
        <button className="plain" onClick={() => more(count + 8)}>
          Carregar mais produtos
        </button>
      )}
      {selected && <Modal p={selected} close={() => set(undefined)} />}
    </>
  );
}
function Detail({ p: initial, items }: { p: P; items: P[] }) {
  const [p, select] = useState(initial);
  const [previous, setPrevious] = useState<P | null>(null);
  function changeColor(item: P) {
    if (item.slug === p.slug) return;
    setPrevious(
      matchMedia("(prefers-reduced-motion: reduce)").matches ? null : p,
    );
    select(item);
    window.history.replaceState(null, "", "/produto/" + item.slug);
  }
  return (
    <section className="detail">
      <div className="mainPhoto">
        <div
          className={styles.turn}
          key={p.slug}
          data-flip={!!previous}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget.lastElementChild)
              setPrevious(null);
          }}
        >
          {previous && (
            <div aria-hidden="true">
              <Photo p={previous} />
            </div>
          )}
          <div key="current">
            <Photo p={p} />
          </div>
        </div>
      </div>
      <div>
        <small>Código {p.slug.toUpperCase()}</small>
        <h1>
          {p.model} {p.color}
        </h1>
        <Price p={p} />
        <p>{p.description}</p>
        {p.color && (
          <>
            <b>Cor • {p.color}</b>
            <div className="sizes">
              {items
                .filter((i) => i.color && i.model === p.model)
                .map((i) => (
                  <button
                    type="button"
                    key={i.slug}
                    onClick={() => changeColor(i)}
                    aria-current={i.slug === p.slug}
                    title={i.color}
                  >
                    <Photo p={i} />
                  </button>
                ))}
            </div>
          </>
        )}
        <Choices key={p.slug} p={p} />
      </div>
    </section>
  );
}
function Listing({
  items,
  route,
  categories,
}: {
  categories: Record<string, string>;
  items: P[];
  route: string;
}) {
  const [q, setQ] = useState(""),
    [filter, setFilter] = useState(route === "produtos" ? "" : route),
    [sort, setSort] = useState("");
  const clean = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const list = items.filter(
    (p) =>
      (!filter ||
        (filter === "promocoes" ? discount(p) > 0 : p.category === filter)) &&
      clean([p.model, p.color, p.slug].join(" ")).includes(clean(q)),
  );
  if (sort)
    list.sort((a, b) =>
      sort === "menor" ? a.price - b.price : b.price - a.price,
    );
  return (
    <>
      <h1>
        {categories[filter as keyof typeof categories] || "Todos os produtos"}
      </h1>
      <div className="filters">
        <label>
          <Search />
          <input
            type="search"
            placeholder="Buscar modelo ou cor"
            aria-label="Buscar"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <select
          value={filter}
          aria-label="Categoria"
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">Todas as categorias</option>
          {Object.entries(categories).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
        <select aria-label="Ordenar" onChange={(e) => setSort(e.target.value)}>
          <option value="">Destaques</option>
          <option value="menor">Menor preço</option>
          <option value="maior">Maior preço</option>
        </select>
      </div>
      <Grid key={q + filter + sort} items={list} />
    </>
  );
}
export default function Shop({
  covers,
  categories,
  items,
  settings,
  route,
  slug,
}: {
  items: P[];
  categories: Record<string, string>;
  covers: Record<string, string | null>;
  settings: Store;
  route: string;
  slug?: string;
}) {
  const router = useRouter();
  const qty = useBag((s) => s.items.reduce((a, i) => a + i.qty, 0));
  const root = useRef<HTMLDivElement>(null);
  useShopMotion(root);
  useEffect(() => {
    void useBag.persist.rehydrate();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let disposed = false,
      cleanup = () => {};
    Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([{ gsap }, { ScrollTrigger }]) => {
        if (disposed) return;
        gsap.registerPlugin(ScrollTrigger);
        const ctx = gsap.context(() => {
          for (const grid of root.current?.querySelectorAll(".grid,.cats") ||
            [])
            if (grid.getBoundingClientRect().top > window.innerHeight)
              gsap.from(grid.children, {
                clearProps: "transform,opacity",
                opacity: 0,
                y: 14,
                duration: 0.32,
                stagger: 0.045,
                scrollTrigger: { trigger: grid, start: "top 98%", once: true },
              });
        }, root);
        cleanup = () => ctx.revert();
      },
    );
    return () => {
      disposed = true;
      cleanup();
    };
  }, []);
  const promoReady = useBannerReady();

  return (
    <div className={styles.shop} ref={root}>
      <Visit />
      <header>
        <div>
          {route && (
            <button
              type="button"
              className={styles.back}
              aria-label="Voltar"
              onClick={() => goBack(router)}
            >
              <ArrowLeft size={26} strokeWidth={3.25} />
            </button>
          )}
          <Link className={styles.brand} href="/" aria-label="Página inicial">
            <Logo src={settings.logo} />
          </Link>
          <Link
            className="bag"
            href="/sacola"
            aria-label={"Sacola com " + qty + (qty === 1 ? " item" : " itens")}
          >
            <ShoppingBag />
            <b key={qty}>{qty}</b>
          </Link>
        </div>
      </header>
      <main className={!route ? styles.home : undefined}>
        {!route ? (
          <>
            <div className="top">
              <Hero ready={promoReady} />
              <div className="benefits">
                {[Truck, CreditCard, ShieldCheck, Package].map((Icon, n) => (
                  <div key={n}>
                    <Icon />
                    <span>
                      {["Entrega", "Pagamento", "Produto", "Qualidade"][n]}
                      <br />
                      {["Rápida", "Seguro", "Original", "Havaianas"][n]}
                    </span>
                  </div>
                ))}
              </div>
              <section>
                <Heading name="Categorias" />
                <Categories
                  covers={covers}
                  items={items}
                  categories={categories}
                />
              </section>
            </div>
            <Heading name="Mais Vendidos" />
            <Grid items={items.filter((i) => i.featured)} highlights />
            <Promo />
            <Heading name="Todos os produtos" to="/produtos" />
            <Grid items={items} />
            <Promo last />
          </>
        ) : route === "categorias" ? (
          <>
            <h1>Categorias</h1>
            <Categories covers={covers} items={items} categories={categories} />
          </>
        ) : route === "produto" ? (
          <Detail p={items.find((i) => i.slug === slug)!} items={items} />
        ) : route === "sacola" ? (
          <Checkout
            products={items}
            name={settings.storeName}
            logo={settings.logo}
          />
        ) : (
          <Listing categories={categories} items={items} route={route} />
        )}
      </main>
      <footer>
        <div className={styles.foot}>
          <Link href="/">
            {settings.footer ? (
              <Logo src={settings.footer} />
            ) : (
              <span
                className={styles.oval}
                role="img"
                aria-label="Ari das Havaianas"
              >
                <span style={sprite(33, 10, 180, 73)} />
                <span style={sprite(214, 10, 310, 73)} />
              </span>
            )}
          </Link>
          <strong>{settings.storeName}</strong>
          <p>{settings.about}</p>
          {settings.cnpj && (
            <small>
              CNPJ{" "}
              {settings.cnpj.replace(
                /^(.{2})(.{3})(.{3})(.{4})(.{2})$/,
                "$1.$2.$3/$4-$5",
              )}
            </small>
          )}
          <Link href="/produtos">Produtos</Link>
          <Link href="/categorias">Categorias</Link>

          <Link href="/sacola">Sacola</Link>
          <div className={styles.social}>
            {settings.instagram && (
              <a
                aria-label="Instagram"
                href={"https://www.instagram.com/" + settings.instagram + "/"}
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4.3" />
                  <circle cx="17.5" cy="6.6" r=".5" />
                </svg>
              </a>
            )}
            <a
              aria-label="WhatsApp"
              href={"https://wa.me/" + settings.whatsapp}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M3 21l1.4-5A9.4 9.4 0 1 1 8 19.7Z" />
                <path
                  fill="currentColor"
                  stroke="none"
                  d="M8 7q1-1 1.7 0l1 2q.3.5-.8 1.7 1 2.4 3.8 3.5l1.2-1.4 2.8 1.4q.3 3-3 2.9C10 16 4.8 10 8 7"
                />
              </svg>
            </a>
          </div>
        </div>
        <Credits name={settings.storeName} />
      </footer>
    </div>
  );
}

function Promo({ last = false }: { last?: boolean }) {
  const [ready, setReady] = useState(false);
  return (
    <Link
      className={"promo " + (last ? styles.last : styles.first)}
      aria-busy={!ready}
      href="/promocoes"
      aria-label={
        last
          ? "Descubra as ofertas da loja"
          : "Confira nossas promoções especiais"
      }
    >
      <span>
        {last ? "Seu próximo par" : "Confira nossas"}
        <b>{last ? "em oferta!" : "Promoções"}</b>
        {last ? "Veja os descontos" : "especiais!"}
      </span>
      <Image
        loading="lazy"
        src={last ? "/pares/top-marinho.png" : "/pares/slim-lilas.png"}
        width={460}
        height={460}
        alt=""
        onLoad={() => setReady(true)}
        onError={() => setReady(true)}
      />
      <ArrowRight strokeWidth={3} />
    </Link>
  );
}
