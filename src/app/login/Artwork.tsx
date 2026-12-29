"use client";
import { useState, useEffect } from "react";
import Image from "next/image";
import { Upload } from "lucide-react";
import { Logo, sprite } from "../../Logo";
import shop from "../../shop.module.scss";
import css from "./Artwork.module.scss";
const options = {
  brand: ["Logo principal", "Imagem do pedido", "600 × 600"],
  logo: ["Logo horizontal", "Cabeçalho e login", "1200 × 240"],
  favicon: ["Favicon", "Aba do navegador", "128 × 128"],
  footer: ["Logo do rodapé", "Final da loja", "900 × 400"],
};
export default function Artwork({
  field,
  src,
  name,
}: {
  field: keyof typeof options;
  src: string | null;
  name: string;
}) {
  const [title, where, size] = options[field];
  const [preview, set] = useState("");
  const [reset, restore] = useState(false);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  const url =
    preview ||
    (reset ? null : src) ||
    (field === "favicon" ? "/sacola.svg" : null);
  return (
    <div className={css.card}>
      <div className={css.preview} data-field={field}>
        {url ? (
          <Image
            loading="lazy"
            unoptimized
            width={240}
            height={96}
            src={url}
            alt={title}
          />
        ) : field === "footer" ? (
          <span className={shop.oval}>
            <span style={sprite(33, 10, 180, 73)} />
            <span style={sprite(214, 10, 310, 73)} />
          </span>
        ) : field === "brand" ? (
          <strong>{name}</strong>
        ) : (
          <Logo src={null} />
        )}
      </div>
      <div className={css.info}>
        <strong>{title}</strong>
        <small>
          {where} · {size} px
        </small>
        <label className={css.upload}>
          <Upload size={16} />
          {preview ? "Trocar imagem" : "Escolher imagem"}
          <input
            aria-label={title}
            type="file"
            name={field}
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f && f.size > 2097152) {
                e.target.value = "";
                set("");
                alert("Escolha uma imagem de até 2 MB.");
                return;
              }
              set(f ? URL.createObjectURL(f) : "");
              restore(false);
            }}
          />
        </label>
        {(src || preview) && (
          <label className={css.restore}>
            <input
              type="checkbox"
              name={"reset" + field}
              checked={reset}
              onChange={(e) => {
                restore(e.target.checked);
                set("");
                const input = e.target.form?.elements.namedItem(field);
                if (input instanceof HTMLInputElement) input.value = "";
              }}
            />{" "}
            Restaurar padrão
          </label>
        )}
      </div>
    </div>
  );
}
