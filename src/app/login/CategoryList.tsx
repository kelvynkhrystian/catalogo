"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Plus, Search, SlidersHorizontal, Pencil, Box, X } from "lucide-react";
import { categoryAction } from "./actions";
import { photos } from "../../productPhoto";
import css from "./Products.module.scss";
type Item = {
  category: string;
  image: string | null;
  photo: number;
  active: boolean;
  price: number;
  original: number | null;
};
const normalize = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export default function CategoryList({
  categories,
  products,
}: {
  categories: Record<string, string>;
  products: Item[];
}) {
  const [query, search] = useState(""),
    [filter, set] = useState(""),
    [show, toggle] = useState(false),
    [key, select] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  function open(id: string) {
    select(id);
    dialog.current?.showModal();
  }
  const rows = Object.entries(categories)
    .map(([id, name]) => ({
      id,
      name,
      items: products.filter((p) =>
        id === "promocoes" ? (p.original ?? 0) > p.price : p.category === id,
      ),
    }))
    .filter(
      (r) =>
        normalize(r.name).includes(normalize(query.trim())) &&
        (!filter || !!r.items.length === (filter === "full")),
    );
  return (
    <>
      <div className={css.heading}>
        <h2>Categorias</h2>
        <button onClick={() => open("")}>
          <Plus size={18} />
          Nova categoria
        </button>
      </div>
      <div className={css.tools}>
        <label>
          <Search />
          <input
            type="search"
            aria-label="Pesquisar categoria"
            placeholder="Pesquisar categoria"
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <button
          aria-label="Filtros"
          aria-expanded={show}
          onClick={() => toggle(!show)}
        >
          <SlidersHorizontal />
        </button>
      </div>
      {show && (
        <div className={css.filters}>
          <select
            aria-label="Filtrar categorias"
            value={filter}
            onChange={(e) => set(e.target.value)}
          >
            <option value="">Todas</option>
            <option value="full">Com produtos</option>
            <option value="empty">Sem produtos</option>
          </select>
        </div>
      )}
      <div className={css.list}>
        {!rows.length && <p>Nenhuma categoria encontrada.</p>}
        {rows.map(({ id, name, items }) => (
          <article key={id}>
            {items.length ? (
              <Image
                width={120}
                height={112}
                unoptimized
                alt=""
                src={items[0].image || "/pares/" + photos[items[0].photo]}
              />
            ) : (
              <Box style={{ margin: "auto" }} />
            )}
            <div>
              <h3>
                <Link
                  style={{ color: "inherit" }}
                  href={"/login?tab=produtos&categoria=" + id}
                >
                  {name}
                </Link>
              </h3>
              <small>
                {id === "promocoes"
                  ? "Automática por desconto"
                  : items.filter((i) => i.active).length + " na vitrine"}
              </small>
              <Link href={"/login?tab=produtos&categoria=" + id}>
                {items.length} {items.length === 1 ? "produto" : "produtos"} →
              </Link>
            </div>
            {id !== "promocoes" && (
              <div className={css.actions}>
                <button aria-label={"Editar " + name} onClick={() => open(id)}>
                  <Pencil size={18} />
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
      <dialog ref={dialog} className={css.dialog}>
        <div className={css.heading}>
          <h2>{key ? "Editar categoria" : "Nova categoria"}</h2>
          <button aria-label="Fechar" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        <form
          key={key}
          action={categoryAction}
          onSubmit={() => dialog.current?.close()}
        >
          <input type="hidden" name="slug" value={key} />
          <label style={{ gridColumn: "1/-1" }}>
            Nome da categoria
            <input
              name="name"
              placeholder="Ex. Esportivas"
              defaultValue={categories[key] ?? ""}
              minLength={2}
              maxLength={40}
              required
            />
          </label>
          <button>Salvar categoria</button>
          {key.startsWith("cat-") &&
            !products.some((p) => p.category === key) && (
              <button
                name="remove"
                onClick={(e) => {
                  if (!confirm("Excluir esta categoria vazia?"))
                    e.preventDefault();
                }}
              >
                Excluir categoria
              </button>
            )}
        </form>
      </dialog>
    </>
  );
}
