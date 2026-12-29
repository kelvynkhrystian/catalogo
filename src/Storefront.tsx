"use client";
import type { Product, Store } from "@prisma/client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShoppingBag,
  Heart,
  ArrowRight,
  Truck,
  CreditCard,
  ShieldCheck,
  Package,
  Flame,
  BadgePercent,
  Plus,
  Minus,
  X,
  ArrowLeft,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { useBag } from "./bag";
import { categories, money, discount } from "./shop";
import styles from "./shop.module.scss";
import Checkout from "./Checkout";
type P = Product;
function sprite(x: number, y: number, w: number, h: number) {
  return {
    aspectRatio: w + "/" + h,
    backgroundImage: "url(/referencia.png)",
    backgroundSize: 80000 / w + "% auto",
    backgroundPosition:
      (x * 100) / (800 - w) + "% " + (y * 100) / (1600 - h) + "%",
  };
}
function Logo({ src }: { src: string | null }) {
  return (
    <span
      role="img"
      aria-label="Ari das Havaianas"
      className={src ? "logo custom" : "logo"}
      style={
        src ? { backgroundImage: "url(" + src + ")" } : sprite(33, 10, 491, 73)
      }
    />
  );
}
export function Photo({ p }: { p: Pick<P, "image" | "photo" | "color"> }) {
  const i = p.photo;
  return (
    <span
      role="img"
      aria-label={p.color}
      className="photo"
      style={
        p.image
          ? { backgroundImage: "url(" + p.image + ")" }
          : i === 9
            ? sprite(99, 963, 222, 229)
            : i === 10
              ? sprite(478, 963, 220, 229)
              : {
                  backgroundImage: "url(/cores.png)",
                  backgroundSize: "300% 300%",
                  backgroundPosition:
                    (i % 3) * 50 + "% " + Math.floor(i / 3) * 50 + "%",
                }
      }
    />
  );
}
function Hero() {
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
    <section ref={hero} className="hero" aria-label="Destaques">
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
function Categories() {
  return (
    <div className="cats">
      {Object.entries(categories).map(([k, label], n) => (
        <Link key={k} href={"/" + k}>
          {n === 0 ? (
            <BadgePercent />
          ) : (
            <Photo p={{ photo: [0, 10, 9, 6][n], image: null, color: label }} />
          )}
          {label}
        </Link>
      ))}
    </div>
  );
}
function Heading({
  name,
  to,
  all = "Ver todos",
}: {
  name: string;
  to: string;
  all?: string;
}) {
  return (
    <div className="heading">
      <h2>
        {name === "Mais Vendidos" && <Flame fill="#ffd600" />}
        {name}
      </h2>
      <Link href={to}>
        {all} <ArrowRight size={18} />
      </Link>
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
function Like({ p }: { p: P }) {
  const { likes, toggle } = useBag();
  const liked = likes.includes(p.slug);
  return (
    <button
      className="heart"
      aria-label={"Favoritar " + p.model + " " + p.color}
      aria-pressed={liked}
      onClick={() => toggle(p.slug)}
    >
      <Heart fill={liked ? "currentColor" : "none"} />
    </button>
  );
}
export function Buy({
  p,
  size,
  choose,
}: {
  p: P;
  size?: string;
  choose?: () => void;
}) {
  const { items, change } = useBag();
  const matches = items.filter(
    (i) => i.slug === p.slug && (!size || i.size === size),
  );
  const qty = matches.reduce((a, b) => a + b.qty, 0);
  function act(delta: number) {
    if (!size && (!qty || matches.length > 1)) return choose?.();
    change(
      { slug: p.slug, size: size || matches[0].size, price: p.price, qty },
      delta,
    );
    if (!qty) toast.success("Adicionado à sacola");
  }
  return qty ? (
    <div className="cta counter">
      <button aria-label="Diminuir" onClick={() => act(-1)}>
        <Minus />
      </button>
      <b key={qty}>{qty}</b>
      <button
        disabled={matches.length === 1 && qty >= 20}
        aria-label="Aumentar"
        onClick={() => act(1)}
      >
        <Plus />
      </button>
    </div>
  ) : (
    <button className="cta" onClick={() => act(1)}>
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
        {p.sizes.split(",").map((s) => (
          <button key={s} aria-pressed={size === s} onClick={() => set(s)}>
            {s}
          </button>
        ))}
      </div>
      {size ? (
        <Buy p={p} size={size} />
      ) : (
        <button disabled className="cta">
          Selecione o tamanho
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
function Grid({ items }: { items: P[] }) {
  const router = useRouter();
  const bag = useBag((s) => s.items);
  const matchesFor = (p: P) => bag.filter((i) => i.slug === p.slug).length;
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
      <div className="grid">
        {items.slice(0, count).map((p) => (
          <article key={p.slug}>
            <Like p={p} />
            <Link className="info" href={"/produto/" + p.slug}>
              <Photo p={p} />
              <h3>
                {p.model}
                <br />
                {p.color}
              </h3>
              <Price p={p} />
            </Link>
            <Buy
              p={p}
              choose={() =>
                matchesFor(p) > 1 ? router.push("/sacola") : set(p)
              }
            />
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
function Detail({ p, items }: { p: P; items: P[] }) {
  return (
    <section className="detail">
      <div className="mainPhoto">
        <Photo p={p} />
        <Like p={p} />
      </div>
      <div>
        <small>Código {p.slug.toUpperCase()}</small>
        <h1>
          {p.model} {p.color}
        </h1>
        <Price p={p} />
        <p>{p.description}</p>
        <b>Cor • {p.color}</b>
        <div className="sizes">
          {items
            .filter((i) => i.model === p.model)
            .map((i) => (
              <Link
                key={i.slug}
                href={"/produto/" + i.slug}
                aria-current={i.slug === p.slug}
                title={i.color}
              >
                <Photo p={i} />
              </Link>
            ))}
        </div>
        <Choices p={p} />
      </div>
    </section>
  );
}
function Listing({ items, route }: { items: P[]; route: string }) {
  const [q, setQ] = useState(""),
    [filter, setFilter] = useState(
      route === "produtos" || route === "favoritos" ? "" : route,
    ),
    [sort, setSort] = useState("");
  const likes = useBag((s) => s.likes);
  const clean = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const list = items.filter(
    (p) =>
      (route !== "favoritos" || likes.includes(p.slug)) &&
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
        {route === "favoritos"
          ? "Favoritos"
          : categories[filter as keyof typeof categories] ||
            "Todos os produtos"}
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
  items,
  settings,
  route,
  slug,
}: {
  items: P[];
  settings: Store;
  route: string;
  slug?: string;
}) {
  const qty = useBag((s) => s.items.reduce((a, i) => a + i.qty, 0));
  const root = useRef<HTMLDivElement>(null);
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
  const promo = (
    <Link
      className="promo"
      href="/promocoes"
      aria-label="Confira nossas promoções especiais"
      style={sprite(25, 1416, 750, 157)}
    />
  );
  return (
    <div className={styles.shop} ref={root}>
      <header>
        <div>
          <Link href="/">
            <Logo src={settings.logo} />
          </Link>
          <Link
            className="bag"
            href="/sacola"
            aria-label={"Sacola com " + qty + " itens"}
          >
            <ShoppingBag />
            <b key={qty}>{qty}</b>
          </Link>
        </div>
      </header>
      <main>
        {route && (
          <nav>
            <Link href="/">
              <ArrowLeft size={18} /> Início
            </Link>
            <Link href="/favoritos">
              <Heart size={17} /> Favoritos
            </Link>
          </nav>
        )}
        {!route ? (
          <>
            <div className="top">
              <Hero />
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
                <Heading name="Categorias" to="/categorias" all="Ver todas" />
                <Categories />
              </section>
            </div>
            <Heading name="Mais Vendidos" to="/produtos" />
            <Grid items={items.filter((i) => i.featured)} />
            {promo}
            <Heading name="Todos os produtos" to="/produtos" />
            <Grid items={items} />
            <Link className="end" href="/promocoes">
              Descubra as ofertas da loja <ArrowRight />
            </Link>
          </>
        ) : route === "categorias" ? (
          <>
            <h1>Categorias</h1>
            <Categories />
          </>
        ) : route === "produto" ? (
          <Detail p={items.find((i) => i.slug === slug)!} items={items} />
        ) : route === "sacola" ? (
          <Checkout products={items} />
        ) : (
          <Listing items={items} route={route} />
        )}
      </main>
      <footer>
        <div>
          <Link href="/">
            <Logo src={settings.footer || settings.logo} />
          </Link>
          <Link href="/produtos">Produtos</Link>
          <Link href="/categorias">Categorias</Link>
          <Link href="/favoritos">Favoritos</Link>
          <Link href="/sacola">Sacola</Link>
          <a href={"https://wa.me/" + settings.whatsapp}>WhatsApp</a>
        </div>
      </footer>
    </div>
  );
}
