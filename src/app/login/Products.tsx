"use client";
import { useState, useRef, useEffect } from "react";
import type { Product } from "@prisma/client";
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
import { photos } from "../../productPhoto";
import { categories, money } from "../../shop";
import { product, deleteProduct } from "./actions";
import css from "./Products.module.scss";
function Editor({ p }: { p?: Product }) {
  return (
    <form action={product}>
      {!p && <input type="hidden" name="new" value="1" />}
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
        <input placeholder="Ex. Havaianas Top" required name="model" defaultValue={p?.model} />
      </label>
      <label>
        Cor
        <input placeholder="Ex. Azul Marinho" required name="color" defaultValue={p?.color} />
      </label>
      <label>
        Categoria
        <select name="category" defaultValue={p?.category}>
          <option value="feminino">Feminino</option>
          <option value="masculino">Masculino</option>
          <option value="infantil">Infantil</option>
        </select>
      </label>
      <label>
        Preço de venda (R$)
        <input placeholder="39,90"
          required
          name="price"
          defaultValue={p && (p.price / 100).toFixed(2)}
        />
      </label>
      <label>
        Preço anterior (R$), se em promoção
        <input placeholder="49,90"
          name="original"
          defaultValue={p?.original ? (p.original / 100).toFixed(2) : ""}
        />
      </label>
      <label>
        Estoque em pares (manual)
        <input
          type="number"
          name="stock"
          min="0"
          max="9999999"
          placeholder="Não informado"
          defaultValue={p?.stock ?? ""}
        />
      </label>
      <label>
        Tamanhos disponíveis
        <input
          name="sizes"
          required
          placeholder="35/36,37/38"
          defaultValue={p?.sizes}
        />
      </label>
      <label>
        Foto • até 2 MB
        <input
          name="image"
          required={!p}
          type="file"
          accept="image/png,image/jpeg,image/webp"
        />
      </label>
      <label>
        Descrição
        <textarea placeholder="Descreva o modelo e o material" required name="description" defaultValue={p?.description} />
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
            defaultChecked={p?.featured}
          />
          <label htmlFor={"best" + p?.slug}>Mais vendidos</label>
        </p>
      </div>
      <button>Salvar produto</button>
    </form>
  );
}
function Delete({ p }: { p: Product }) {
  return (
    <form action={deleteProduct}>
      <input type="hidden" name="slug" value={p.slug} />
      <label>
        Para excluir definitivamente, digite {p.slug}
        <input placeholder="Digite o código do produto"
          required
          name="confirmation"
          pattern={p.slug}
          autoComplete="off"
        />
      </label>
      <button>Confirmar exclusão</button>
    </form>
  );
}
const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
type Mode =
  "Novo produto" | "Editar produto" | "Apagar produto" | "Ver produto";
export default function Products({
  items,
  category,
}: {
  items: Product[];
  category: string;
}) {
  const [q, search] = useState("");
  const [group, setGroup] = useState(category);
  const [visibility, setVisibility] = useState("");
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
  const shown = items.filter(
    (p) =>
      normalize([p.model, p.color, p.slug].join(" ")).includes(
        normalize(q.trim()),
      ) &&
      (!group ||
        (group === "promocoes"
          ? (p.original ?? 0) > p.price
          : p.category === group)) &&
      (!visibility ||
        (visibility === "active"
          ? p.active
          : visibility === "hidden"
            ? !p.active
            : p.stock === 0)),
  );
  const current = modal?.p;
  return (
    <>
      <div className={css.heading}>
        <h2>Produtos</h2>
        <button onClick={() => open("Novo produto")}>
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
          {group && <h3>{categories[group as keyof typeof categories]}</h3>}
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
        {shown.map((p) => (
          <article key={p.slug}>
            <Image
              src={p.image || "/pares/" + photos[p.photo]}
              alt={p.color}
              width={150}
              height={150}
            />
            <div>
              <h3>
                {p.model}
                <br />
                {p.color}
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
            </div>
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
                  <button onClick={() => open("Editar produto", p)}>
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
        ))}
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
          ) : (
            <Editor p={current} />
          ))}
      </dialog>
    </>
  );
}
