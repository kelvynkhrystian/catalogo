"use client";
import Submit from "./Submit";
import { useState, useRef, useEffect, useLayoutEffect } from "react";
import type { Product } from "@prisma/client";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  Plus,
  Search,
  SlidersHorizontal,
  EllipsisVertical,
  Pencil,
  Trash2,
  Eye,
  Box,
  X,
} from "lucide-react";
import { byModel, grid } from "../../inventory";
import { photos } from "../../productPhoto";
import { money, inCategory } from "../../shop";
import { product, deleteProduct } from "./actions";
import css from "./Products.module.scss";
function Editor({
  p,
  categories,
  base = p,
  colors,
}: {
  p?: Product;
  categories: Record<string, string>;
  base?: Product;
  colors: boolean;
}) {
  const [selectedCategories, selectCategories] = useState(
    () => base?.category.split(",") ?? [],
  );
  const formatPrice = (value: number) =>
    (value / 100).toFixed(2).replace(".", ",");
  const [price, setPrice] = useState(
    base ? formatPrice(base.original ?? base.price) : "",
  );
  const [promo, setPromo] = useState(p?.original ? formatPrice(p.price) : "");
  const normalValue = Number(price.replace(",", "."));
  const promoValue = Number(promo.replace(",", "."));
  const automatic = promoValue > 0 && promoValue < normalValue;
  const invalidPromo = !!promo && !automatic;
  const [color, setColor] = useState(p?.color || p?.savedColor || "");
  const [preview, setPreview] = useState("");
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  const [sizes, setSizes] = useState(base?.sizes ?? "");
  const [counts, setCounts] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      Object.entries(p ? grid(p) : {}).map(([k, v]) => [k, String(v)]),
    ),
  );
  const list = [
    ...new Set(
      sizes
        .split(",")
        .map((s) => s.trim())
        .filter((s) => /^\d{2}(\/\d{2})?$/.test(s)),
    ),
  ];
  return (
    <form
      action={product}
      className={css.editor}
      onSubmit={(e) => {
        if (invalidPromo) {
          e.preventDefault();
          e.currentTarget
            .querySelector<HTMLInputElement>('[name="promoPrice"]')
            ?.focus();
          return;
        }
        if (
          (!selectedCategories.length && !automatic) ||
          selectedCategories.join(",").length > 191
        ) {
          e.preventDefault();
          alert(
            selectedCategories.length
              ? "Limite de categorias atingido. Remova uma categoria."
              : "Selecione ao menos uma categoria.",
          );
        }
      }}
    >
      <label className={css.picture}>
        {preview || p ? (
          <Image
            loading="lazy"
            src={preview || p?.image || "/pares/" + photos[p!.photo]}
            alt="Foto do produto"
            width={180}
            height={150}
            unoptimized
          />
        ) : (
          <Plus size={36} />
        )}
        <b>{preview || p ? "Trocar foto" : "Adicionar foto"}</b>
        <small>PNG, JPG ou WebP · até 2 MB</small>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          name="image"
          required={!p}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f && f.size > 2097152) {
              e.target.value = "";
              alert("Escolha uma foto de até 2 MB.");
              setPreview("");
              return;
            }
            setPreview(f ? URL.createObjectURL(f) : "");
          }}
        />
      </label>
      {!p && <input type="hidden" name="new" value="1" />}

      {colors ? (
        <label>
          Cor
          <input
            placeholder="Ex. Azul Marinho"
            required
            name="color"
            minLength={2}
            maxLength={60}
            value={color}
            onChange={(e) => setColor(e.target.value)}
          />
        </label>
      ) : (
        <input type="hidden" name="color" value="" />
      )}
      <label>
        Código
        <input
          required
          name="slug"
          placeholder="top-azul"
          readOnly={!!p}
          defaultValue={p?.slug}
        />
      </label>
      <label>
        Modelo
        <input
          placeholder="Ex. Havaianas Top"
          required
          name="model"
          readOnly={!!base && !p}
          defaultValue={base?.model}
        />
      </label>
      <input
        type="hidden"
        name="previous"
        value={p?.bySize ?? String(p?.stock)}
      />
      <label style={{ gridColumn: "1/-1" }}>
        Tamanhos disponíveis
        <input
          name="sizes"
          required
          maxLength={191}
          placeholder="35/36,37/38"
          value={sizes}
          onChange={(e) => setSizes(e.target.value)}
        />
      </label>
      <p>
        {colors ? "Estoque desta cor" : "Estoque por tamanho"} ·{" "}
        {list.reduce((n, size) => n + Number(counts[size] || 0), 0)} pares
        <br />
        <small>
          Separe os tamanhos por vírgula. Use zero para esgotado.
          {p && !p.bySize && p.stock !== null
            ? " Total anterior: " + p.stock + " pares."
            : ""}
        </small>
      </p>
      {list.map((size) => (
        <label key={size}>
          {size} · pares
          <input
            type="number"
            min="0"
            max="9999999"
            name={"pairs-" + size}
            required
            placeholder="0"
            value={counts[size] ?? ""}
            onChange={(e) => setCounts({ ...counts, [size]: e.target.value })}
          />
        </label>
      ))}

      <fieldset className={css.categories}>
        <legend>Categorias</legend>
        <small>Selecione uma ou mais categorias.</small>
        <div>
          {Object.entries(categories).map(([key, name]) => {
            const included = selectedCategories.includes(key);
            const auto = key === "promocoes" && automatic;
            return (
              <label className={css.switchRow} key={key}>
                <span>{name}</span>
                <input
                  type="checkbox"
                  role="switch"
                  name="category"
                  value={key}
                  checked={included || auto}
                  disabled={auto}
                  onChange={() =>
                    selectCategories(
                      included
                        ? selectedCategories.filter((c) => c !== key)
                        : [...selectedCategories, key],
                    )
                  }
                />
                {auto && (included || !selectedCategories.length) && (
                  <input type="hidden" name="category" value={key} />
                )}
              </label>
            );
          })}
        </div>
        <small>
          {automatic
            ? "Promoções está ativa pelo desconto."
            : "Produtos com desconto entram em Promoções automaticamente."}
        </small>
      </fieldset>
      <label>
        Preço normal (R$)
        <input
          placeholder="49,90"
          inputMode="decimal"
          required
          name="price"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
      </label>
      <label>
        Novo preço promocional (R$)
        <input
          placeholder="39,90"
          inputMode="decimal"
          name="promoPrice"
          value={promo}
          aria-describedby="promo-help"
          aria-invalid={invalidPromo}
          onChange={(e) => setPromo(e.target.value)}
        />
        <small
          id="promo-help"
          style={{ color: invalidPromo ? "#ba0000" : "#52647a" }}
        >
          {invalidPromo
            ? "Informe um preço maior que zero e menor que o normal."
            : automatic
              ? "Desconto de " +
                money(
                  Math.round(normalValue * 100) - Math.round(promoValue * 100),
                )
              : "Deixe em branco para vender pelo preço normal."}
        </small>
      </label>
      <label>
        Descrição
        <textarea
          placeholder="Descreva o modelo e o material"
          required
          name="description"
          defaultValue={base?.description}
        />
      </label>
      <div>
        <p>
          <input
            id={"active" + p?.slug}
            type="checkbox"
            name="active"
            defaultChecked={p?.active ?? true}
          />
          <label htmlFor={"active" + p?.slug}>Visível</label>
        </p>
        <p>
          <input
            id={"best" + p?.slug}
            type="checkbox"
            name="featured"
            aria-describedby="showcase-help"
            defaultChecked={p?.featured}
          />
          <label htmlFor={"best" + p?.slug}>Mais vendidos</label>
        </p>
        <small id="showcase-help" className={css.showcaseHelp}>
          Com essa opção marcada em pelo menos um produto visível, “Mais
          pedidos” mostra só os modelos marcados. Desmarque todos para voltar à
          seleção automática. O relatório de vendas permanece igual.
        </small>
      </div>
      <Submit className={css.save}>Salvar</Submit>
      {colors && !p?.color && (
        <div className={css.nextColor}>
          <Submit name="nextColor" value="1">
            <Plus size={19} />
            Adicionar variação
          </Submit>
          <small>
            Preencha a ficha. Este botão salva a cor atual e abre a próxima.
          </small>
        </div>
      )}
    </form>
  );
}
function Delete({ p }: { p: Product }) {
  return (
    <form action={deleteProduct}>
      <input type="hidden" name="slug" value={p.slug} />
      <label>
        Para excluir definitivamente, digite {p.slug}
        <input
          placeholder="Digite o código do produto"
          required
          name="confirmation"
          pattern={p.slug}
          autoComplete="off"
        />
      </label>
      <Submit>Confirmar exclusão</Submit>
    </form>
  );
}
const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
type Mode = "Apagar produto" | "Ver produto";
export default function Products({
  categories,

  items,
  category,
  initialVisibility,
}: {
  categories: Record<string, string>;

  items: Product[];
  category: string;
  initialVisibility: string;
}) {
  const params = useSearchParams();
  const edit = params.get("editar"),
    variant = params.get("cor");
  const sheet = useRef<HTMLElement>(null);
  const key = variant ? "nova:" + variant : edit;
  const last = useRef(key);
  useLayoutEffect(() => {
    const previous = last.current;
    last.current = key;
    if (
      !previous ||
      !key ||
      previous === key ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const animation = sheet.current?.animate(
      [
        { opacity: 0, transform: "translateX(20px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 260, easing: "cubic-bezier(.2,.75,.25,1)" },
    );
    return () => animation?.cancel();
  }, [key]);
  function selectSheet(href: string) {
    return (event: { preventDefault: () => void }) => {
      event.preventDefault();
      toggle(undefined);
      window.history.replaceState(null, "", href);
    };
  }
  const [override, toggle] = useState<boolean>();
  const [q, search] = useState("");
  const [group, setGroup] = useState(category);
  const [visibility, setVisibility] = useState(initialVisibility);
  const [filters, showFilters] = useState(false);
  const [menu, setMenu] = useState("");
  const [modal, setModal] = useState<{ mode: Mode; p?: Product }>();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.close();
  }, [items]);
  useEffect(() => {
    if (!menu) return;
    function outside(e: Event) {
      if (e.target instanceof Element && !e.target.closest("[data-actions]"))
        setMenu("");
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") setMenu("");
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [menu]);
  function open(mode: Mode, p?: Product) {
    setMenu("");
    setModal({ mode, p });
    dialog.current?.showModal();
  }
  const [selectedColors, selectColor] = useState<Record<string, string>>({});
  const shown = items.filter(
    (p) =>
      normalize([p.model, p.color, p.slug].join(" ")).includes(
        normalize(q.trim()),
      ) &&
      (!group || inCategory(p, group)) &&
      (!visibility ||
        (visibility === "active"
          ? p.active
          : visibility === "hidden"
            ? !p.active
            : p.stock === 0)),
  );
  const router = useRouter();
  const current = modal?.p;
  if (edit || variant) {
    const base = items.find((v) => v.slug === (variant || edit));
    const colors = override ?? !!(variant || base?.color);
    return (
      <>
        <div className={css.heading}>
          <h2>
            {variant
              ? "Nova variação"
              : base
                ? "Editar produto"
                : "Novo produto"}
          </h2>
          <Link href="/login?tab=produtos">Voltar</Link>
        </div>
        <label className={css.switchRow}>
          <span>
            Variações de cor
            <small>
              {colors
                ? "Escolha de cor e tamanho"
                : base?.color || base?.savedColor
                  ? "Ao salvar, só este item ficará disponível."
                  : "Somente tamanho"}
            </small>
          </span>
          <input
            type="checkbox"
            role="switch"
            aria-label="Variações de cor"
            checked={colors}
            onChange={(e) => {
              if (variant && !e.target.checked) {
                window.history.replaceState(
                  null,
                  "",
                  "/login?tab=produtos&editar=" + variant,
                );
              }
              toggle(e.target.checked);
            }}
          />
        </label>
        {colors && base?.color && (
          <nav className={css.colors}>
            {items
              .filter((i) => i.color && i.model === base.model)
              .map((i) => (
                <Link
                  key={i.slug}
                  href={"/login?tab=produtos&editar=" + i.slug}
                  prefetch={false}
                  onNavigate={selectSheet(
                    "/login?tab=produtos&editar=" + i.slug,
                  )}
                  aria-current={i.slug === edit ? "page" : undefined}
                >
                  {i.color}
                </Link>
              ))}
            {!variant && (
              <Link
                className={css.addColor}
                prefetch={false}
                onNavigate={selectSheet("/login?tab=produtos&cor=" + base.slug)}
                href={"/login?tab=produtos&cor=" + base.slug}
              >
                <Plus size={18} /> Adicionar variação
              </Link>
            )}
          </nav>
        )}
        <section ref={sheet}>
          <Editor
            colors={colors}
            key={key}
            base={base}
            p={variant ? undefined : base}
            categories={categories}
          />
        </section>
      </>
    );
  }
  return (
    <>
      <div className={css.heading}>
        <h2>Produtos</h2>
        <button
          onClick={() => (
            toggle(undefined),
            router.push("/login?tab=produtos&editar=_novo")
          )}
        >
          <Plus size={19} />
          Novo produto
        </button>
      </div>
      <div className={css.tools}>
        <label>
          <Search size={21} />
          <input
            type="search"
            aria-label="Pesquisar por nome ou código"
            placeholder="Pesquisar por nome ou código"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <button
          aria-label="Filtros"
          aria-expanded={filters}
          onClick={() => showFilters(!filters)}
        >
          <SlidersHorizontal size={23} />
        </button>
      </div>
      {filters && (
        <div className={css.filters}>
          <select
            aria-label="Categoria"
            value={group}
            onChange={(e) => setGroup(e.target.value)}
          >
            <option value="">Todas as categorias</option>
            {Object.entries(categories).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select
            aria-label="Situação"
            value={visibility}
            onChange={(e) => setVisibility(e.target.value)}
          >
            <option value="">Todos os produtos</option>
            <option value="active">Visíveis</option>
            <option value="hidden">Ocultos</option>
            <option value="zero">Sem estoque</option>
          </select>
        </div>
      )}
      {(group || visibility) && (
        <div className={css.applied}>
          {(group || visibility) && (
            <h3>
              {[
                categories[group],
                visibility === "active"
                  ? "Visíveis"
                  : visibility === "hidden"
                    ? "Ocultos"
                    : visibility
                      ? "Sem estoque"
                      : "",
              ]
                .filter(Boolean)
                .join(" · ")}
            </h3>
          )}
          <button
            onClick={() => {
              setGroup("");
              setVisibility("");
            }}
          >
            Limpar filtros
          </button>
        </div>
      )}
      <div className={css.list}>
        {!shown.length && <p role="status">Nenhum produto encontrado.</p>}
        {Array.from(byModel(shown), ([model, variants]) => {
          const p =
            variants.find((v) => v.slug === selectedColors[model]) ??
            variants[0];
          return (
            <article key={model}>
              <Image
                loading="lazy"
                src={p.image || "/pares/" + photos[p.photo]}
                alt={p.color || p.model}
                width={150}
                height={150}
              />
              <div>
                <h3>
                  {p.model}
                  {p.color && (
                    <>
                      <br />
                      {p.color}
                    </>
                  )}
                </h3>
                <small>
                  Cód. {p.slug.toUpperCase()}
                  {!p.active && " · Oculto"}
                </small>
                <strong>{money(p.price)}</strong>
                <span>
                  <Box size={16} />
                  Estoque:{" "}
                  {p.stock == null
                    ? "Não informado"
                    : p.stock === 1
                      ? "1 par"
                      : p.stock + " pares"}
                </span>
                {p.bySize && (
                  <small>
                    {Object.entries(grid(p))
                      .map(([s, n]) => s + " × " + n)
                      .join(" · ")}
                  </small>
                )}
              </div>
              {variants.length > 1 && (
                <div className={css.options}>
                  {variants.map((v) => (
                    <button
                      key={v.slug}
                      aria-pressed={p.slug === v.slug}
                      onClick={() => {
                        setMenu("");
                        selectColor({ ...selectedColors, [model]: v.slug });
                      }}
                    >
                      <Image
                        loading="lazy"
                        src={v.image || "/pares/" + photos[v.photo]}
                        width={28}
                        height={34}
                        alt=""
                      />
                      {v.color}
                    </button>
                  ))}
                </div>
              )}
              <div data-actions="" className={css.actions}>
                <button
                  aria-label={"Ações de " + p.model + " " + p.color}
                  aria-expanded={menu === p.slug}
                  onClick={() => setMenu(menu === p.slug ? "" : p.slug)}
                >
                  <EllipsisVertical size={21} />
                </button>
                {menu === p.slug && (
                  <div>
                    <button
                      onClick={() => (
                        toggle(undefined),
                        router.push("/login?tab=produtos&editar=" + p.slug)
                      )}
                    >
                      <Pencil />
                      Editar
                    </button>
                    <button onClick={() => open("Apagar produto", p)}>
                      <Trash2 />
                      Apagar
                    </button>
                    {p.active ? (
                      <Link href={"/produto/" + p.slug}>
                        <Eye />
                        Ver
                      </Link>
                    ) : (
                      <button onClick={() => open("Ver produto", p)}>
                        <Eye />
                        Ver
                      </button>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
      <dialog
        ref={dialog}
        aria-label={modal?.mode}
        className={css.dialog}
        onClose={() => setModal(undefined)}
      >
        <div className={css.heading}>
          <h2>{modal?.mode}</h2>
          <button aria-label="Fechar" onClick={() => dialog.current?.close()}>
            <X size={18} />
          </button>
        </div>
        {modal &&
          (modal.mode === "Apagar produto" && current ? (
            <Delete p={current} />
          ) : modal.mode === "Ver produto" && current ? (
            <>
              <h3>
                {current.model} {current.color}
              </h3>
              <p>
                {money(current.price)} · {current.sizes}
              </p>
              <p>{current.description}</p>
            </>
          ) : null)}
      </dialog>
    </>
  );
}
