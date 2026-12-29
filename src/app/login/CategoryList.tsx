"use client";
import { useEffect, useRef, useState } from "react";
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
  covers,
  categories,
  products,
}: {
  covers: Record<string, string | null>;
  categories: Record<string, string>;
  products: Item[];
}) {
  const [query, search] = useState(""),
    [filter, set] = useState(""),
    [show, toggle] = useState(false),
    [key, select] = useState("");
  const [preview, setPreview] = useState("");
  const [reset, setReset] = useState(false);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  function cover(id: string, custom = true) {
    const first = products.find(
      (p) =>
        p.active &&
        (id === "promocoes" ? (p.original ?? 0) > p.price : p.category === id),
    );
    return (
      (custom && covers[id]) ||
      first?.image ||
      (first ? "/pares/" + photos[first.photo] : "")
    );
  }
  const src = preview || cover(key, !reset);
  const dialog = useRef<HTMLDialogElement>(null);
  function open(id: string) {
    setPreview("");
    setReset(false);
    dialog.current?.querySelector("form")?.reset();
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
            {cover(id) ? (
              <Image
                loading="lazy"
                width={120}
                height={112}
                unoptimized
                alt=""
                src={cover(id)}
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
            {
              <div className={css.actions}>
                <button aria-label={"Editar " + name} onClick={() => open(id)}>
                  <Pencil size={18} />
                </button>
              </div>
            }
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
          className={css.editor}
          key={key}
          action={categoryAction}
          onSubmit={() => dialog.current?.close()}
        >
          <input type="hidden" name="slug" value={key} />
          <label className={css.picture}>
            {src ? (
              <Image
                loading="lazy"
                width={150}
                height={130}
                src={src}
                alt="Capa da categoria"
                unoptimized
              />
            ) : (
              <Plus size={34} />
            )}
            <b>{src ? "Trocar foto" : "Adicionar foto"}</b>
            <small>600 × 600 px · PNG, JPG ou WebP até 2 MB</small>
            <input
              type="file"
              name="image"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file && file.size > 2097152) {
                  e.target.value = "";
                  setPreview("");
                  alert("Escolha uma foto de até 2 MB.");
                  return;
                }
                setReset(false);
                setPreview(file ? URL.createObjectURL(file) : "");
              }}
            />
          </label>
          {covers[key] && (
            <label style={{ gridColumn: "1/-1" }}>
              <input
                type="checkbox"
                name="resetimage"
                checked={reset}
                onChange={(e) => {
                  setReset(e.target.checked);
                  setPreview("");
                  const file = e.target.form?.elements.namedItem("image");
                  if (file instanceof HTMLInputElement) file.value = "";
                }}
              />{" "}
              Usar foto automática
            </label>
          )}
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
