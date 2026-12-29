import { remaining } from "./inventory";
import { useRef, useState, useEffect } from "react";
import type { Product } from "@prisma/client";
import Link from "next/link";
import {
  EllipsisVertical,
  Pencil,
  Trash2,
  Eye,
  Minus,
  Plus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useBag } from "./bag";
import { money, type Line } from "./shop";
import { Photo } from "./Storefront";
import styles from "./bagItem.module.scss";

export default function BagItem({
  item,
  products,
}: {
  item: Line;
  products: Product[];
}) {
  const { items, change, replaceLine } = useBag();
  const p = products.find((v) => v.slug === item.slug);
  const valid =
    p && p.price === item.price && p.sizes.split(",").includes(item.size);
  const menu = useRef<HTMLDetailsElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [slug, setSlug] = useState(item.slug);
  const [size, setSize] = useState(item.size);
  const selected = products.find((v) => v.slug === slug);
  const variants = products.filter((v) => v.color && v.model === p?.model);
  function closeMenu() {
    if (menu.current) menu.current.open = false;
  }
  useEffect(() => {
    function outside(e: Event) {
      if (!menu.current?.contains(e.target as Node)) closeMenu();
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, []);
  function edit() {
    closeMenu();
    setSlug(item.slug);
    setSize(p?.sizes.split(",").includes(item.size) ? item.size : "");
    dialog.current?.showModal();
  }
  function save() {
    if (!selected || !selected.sizes.split(",").includes(size)) return;

    if (
      item.qty >
      remaining(
        selected,
        size,
        items.filter((v) => v !== item),
      )
    )
      return toast.error("Quantidade acima do limite disponível.");
    replaceLine(item, { slug, size, price: selected.price, qty: item.qty });
    dialog.current?.close();
    toast.success("Item atualizado");
  }
  function remove() {
    change(item, -item.qty);
    toast.success("Item removido da sacola");
  }
  return (
    <article className={styles.item}>
      <div className={styles.details}>
        {p && <Photo p={p} />}
        <div>
          <h3>{p?.model ?? "Produto indisponível"}</h3>
          <small>Código: {item.slug.toUpperCase()}</small>
          {p?.color && <small>Cor: {p.color}</small>}
          <small>Tamanho: {item.size}</small>
        </div>
      </div>
      <details
        ref={menu}
        className={styles.menu}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            closeMenu();
            menu.current?.querySelector("summary")?.focus();
          }
        }}
      >
        <summary
          aria-label={"Opções de " + (p?.model ?? item.slug) + " " + item.size}
        >
          <EllipsisVertical size={21} />
        </summary>
        <div>
          {p && (
            <button onClick={edit}>
              <Pencil />
              Editar
            </button>
          )}
          {p && (
            <Link href={"/produto/" + item.slug}>
              <Eye />
              Ver produto
            </Link>
          )}
          <button onClick={remove}>
            <Trash2 />
            Excluir
          </button>
        </div>
      </details>
      {valid ? (
        <div className={styles.bottom}>
          <div className="cta counter">
            <button
              aria-label="Diminuir"
              disabled={item.qty === 1}
              onClick={() => change(item, -1)}
            >
              <Minus />
            </button>
            <b key={item.qty}>{item.qty}</b>
            <button
              aria-label="Aumentar"
              disabled={!p || !remaining(p, item.size, items)}
              onClick={() => change(item, 1)}
            >
              <Plus />
            </button>
          </div>
          <strong>{money(item.price * item.qty)}</strong>
        </div>
      ) : (
        <button className="plain" onClick={p ? edit : remove}>
          {p ? "Revisar preço ou tamanho" : "Remover produto indisponível"}
        </button>
      )}
      <dialog ref={dialog} aria-label="Editar item">
        <button
          className="close"
          aria-label="Fechar"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        <h2>Editar item</h2>
        {selected && (
          <>
            <div className={styles.details}>
              <Photo p={selected} />
              <div>
                <b>{selected.model}</b>
                <small>{money(selected.price)} por par</small>
              </div>
            </div>
            {selected.color && (
              <label>
                Cor
                <select
                  value={slug}
                  onChange={(e) => {
                    const v = variants.find((v) => v.slug === e.target.value);
                    setSlug(e.target.value);
                    if (!v?.sizes.split(",").includes(size)) setSize("");
                  }}
                >
                  {variants.map((v) => (
                    <option key={v.slug} value={v.slug}>
                      {v.color}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Tamanho
              <select value={size} onChange={(e) => setSize(e.target.value)}>
                <option value="" disabled>
                  Escolha o tamanho
                </option>
                {selected.sizes
                  .split(",")
                  .filter((s) => remaining(selected, s) > 0)
                  .map((s) => (
                    <option key={s}>{s}</option>
                  ))}
              </select>
            </label>
            <button className="cta" disabled={!size} onClick={save}>
              Salvar alterações
            </button>
          </>
        )}
      </dialog>
    </article>
  );
}
