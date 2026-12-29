"use client";
import { useEffect, useState, useTransition } from "react";
import Image from "next/image";
import {
  Plus,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Trash2,
  Pencil,
  Upload,
  Images,
} from "lucide-react";
import type { Slide } from "../../banner";
import { changeBanners, saveBanner } from "./showcaseActions";
import styles from "./admin.module.scss";
import css from "./Banners.module.scss";
const slots = { inicio: "Início", meio: "Meio", fim: "Fim" };
function date(d: Date | null | undefined) {
  return d ? new Date(+d - 14400000).toISOString().slice(0, 16) : "";
}
function Preview({
  src,
  video,
  title,
}: {
  src: string;
  video: boolean;
  title: string;
}) {
  return video ? (
    <video src={src} controls muted playsInline preload="metadata" />
  ) : (
    <Image
      unoptimized
      src={src}
      alt={title}
      loading="lazy"
      width={600}
      height={338}
    />
  );
}
export default function Banners({
  rows,
  destinations,
}: {
  rows: Slide[];
  destinations: string[][];
}) {
  const [edit, open] = useState<{ slot: string; item?: Slide } | null>(null);
  const [busy, start] = useTransition();
  const [error, fail] = useState("");
  const [upload, pick] = useState<File>();
  const [src, preview] = useState("");
  const [href, link] = useState("");
  useEffect(() => {
    return () => {
      if (src) URL.revokeObjectURL(src);
    };
  }, [src]);
  function show(slot: string, item?: Slide) {
    pick(undefined);
    preview("");
    fail("");
    link(item?.href ?? "");
    open({ slot, item });
    window.scrollTo(0, 0);
  }
  function run(task: () => Promise<void>) {
    fail("");
    start(async () => {
      try {
        await task();
      } catch {
        fail(
          "Não foi possível salvar. Confira a conexão e o tamanho do arquivo.",
        );
      }
    });
  }
  function move(slot: string, from: number, to: number) {
    const ids = rows.filter((b) => b.slot === slot).map((b) => b.id);
    if (from < 0 || to < 0 || to >= ids.length || from === to) return;
    ids.splice(to, 0, ids.splice(from, 1)[0]);
    run(() => changeBanners(ids));
  }
  const b = edit?.item;
  return (
    <div className={styles.config + " " + css.manager}>
      {error && <p role="alert">{error}</p>}
      {edit ? (
        <section>
          <h2>
            {b ? "Editar" : "Novo"} banner ·{" "}
            {slots[edit.slot as keyof typeof slots]}
            <label className={css.toggle}>
              Ativo
              <input
                type="checkbox"
                role="switch"
                name="enabled"
                form="banner-editor"
                defaultChecked={b?.enabled ?? true}
              />
            </label>
          </h2>
          <form
            id="banner-editor"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              run(async () => {
                const msg = await saveBanner(form);
                if (msg) {
                  fail(msg);
                  window.scrollTo(0, 0);
                } else open(null);
              });
            }}
          >
            <input type="hidden" name="id" value={b?.id ?? ""} />
            <input type="hidden" name="slot" value={edit.slot} />
            <div className={css.preview}>
              {src || b ? (
                <Preview
                  src={src || "/api/banner/" + b?.id}
                  video={(upload?.type ?? b?.mime ?? "").startsWith("video")}
                  title="Prévia"
                />
              ) : (
                <Images size={38} />
              )}
            </div>
            <label className={css.upload}>
              <Upload size={18} /> Escolher imagem ou vídeo
              <input
                name="file"
                type="file"
                required={!b}
                accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  pick(file);
                  preview(file ? URL.createObjectURL(file) : "");
                }}
              />
            </label>
            <small>
              {edit.slot === "inicio" ? "1200 × 675" : "1200 × 270"} px · PNG,
              JPG, WebP, MP4 ou WebM até 8 MB. Vídeos sem som na loja.
            </small>
            <label>
              Título acessível
              <input
                name="title"
                required
                maxLength={120}
                defaultValue={b?.title}
                placeholder="Ex. Coleção de verão"
              />
            </label>
            <label>
              Destino
              <select
                value={destinations.some(([url]) => url === href) ? href : ""}
                onChange={(e) => link(e.target.value)}
              >
                <option value="">Sem link ou personalizado</option>
                {destinations.map(([url, title]) => (
                  <option value={url} key={url}>
                    {title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Link opcional
              <input
                name="href"
                value={href}
                onChange={(e) => link(e.target.value)}
                placeholder="/promocoes ou https://…"
              />
            </label>
            <label>
              Segundos por banner
              <input
                type="number"
                name="seconds"
                min={3}
                max={60}
                required
                defaultValue={b?.seconds ?? 5}
                placeholder="5"
              />
            </label>
            <small>Agendamento opcional · UTC−4</small>
            <label>
              Início
              <input
                type="datetime-local"
                name="starts"
                defaultValue={date(b?.starts)}
              />
            </label>
            <label>
              Fim
              <input
                type="datetime-local"
                name="ends"
                defaultValue={date(b?.ends)}
              />
            </label>

            <button disabled={busy} aria-busy={busy}>
              Salvar banner
            </button>
            <button
              type="button"
              className={css.cancel}
              disabled={busy}
              onClick={() => open(null)}
            >
              Cancelar
            </button>
          </form>
        </section>
      ) : (
        <>
          <p>
            Arraste para ordenar ou use as setas. Sem banners ativos, a loja
            exibe os originais.
          </p>
          {Object.entries(slots).map(([slot, name]) => {
            const list = rows.filter((r) => r.slot === slot);
            return (
              <section key={slot}>
                <h2>
                  <Images size={19} />
                  {name}
                </h2>
                <small>
                  {slot === "inicio"
                    ? "Carrossel acima das categorias · 1200 × 675 px"
                    : (slot === "meio"
                        ? "Após Mais pedidos"
                        : "Antes do rodapé") + " · 1200 × 270 px"}
                </small>
                {list.map((r, i) => (
                  <article
                    key={r.id}
                    draggable={!busy}
                    onDragStart={(e) =>
                      e.dataTransfer.setData("text/plain", r.id)
                    }
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      move(
                        slot,
                        list.findIndex(
                          (v) => v.id === e.dataTransfer.getData("text/plain"),
                        ),
                        i,
                      );
                    }}
                  >
                    <Preview
                      src={"/api/banner/" + r.id}
                      video={r.mime.startsWith("video")}
                      title={r.title}
                    />
                    <div>
                      <strong>{r.title}</strong>
                      <small>
                        {r.original && "Original · "}
                        {r.enabled ? "Ativo" : "Desativado"} · {r.seconds}s{" "}
                        {r.starts &&
                          " · De " + date(r.starts).replace("T", " ")}{" "}
                        {r.ends && " · Até " + date(r.ends).replace("T", " ")}
                      </small>
                    </div>
                    <footer>
                      <GripVertical size={17} />
                      <button
                        disabled={!i || busy}
                        aria-label="Subir"
                        onClick={() => move(slot, i, i - 1)}
                      >
                        <ArrowUp />
                      </button>
                      <button
                        disabled={i === list.length - 1 || busy}
                        aria-label="Descer"
                        onClick={() => move(slot, i, i + 1)}
                      >
                        <ArrowDown />
                      </button>
                      <button
                        disabled={busy}
                        aria-label="Editar"
                        onClick={() => show(slot, r)}
                      >
                        <Pencil />
                      </button>
                      <button
                        disabled={busy}
                        aria-label="Excluir"
                        onClick={() => {
                          if (confirm("Excluir o banner " + r.title + "?"))
                            run(() => changeBanners([r.id], true));
                        }}
                      >
                        <Trash2 />
                      </button>
                    </footer>
                  </article>
                ))}
                <button disabled={busy} onClick={() => show(slot)}>
                  <Plus size={17} /> Adicionar banner
                </button>
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}
