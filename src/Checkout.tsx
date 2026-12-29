"use client";
import { useBusy } from "./useBusy";
import { Logo } from "./Logo";
import { remaining } from "./inventory";
import Link from "next/link";
import type { Product } from "@prisma/client";
import { visitId } from "./Presence";
import { useBag } from "./bag";

import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { type Contact, contact, money } from "./shop";
import { order } from "./order";
import { toast } from "sonner";
import BagItem from "./BagItem";
import { MessageCircle, Download } from "lucide-react";
import Image from "next/image";
import { photos } from "./productPhoto";
import css from "./Receipt.module.scss";

async function renderReceipt(node: HTMLDivElement) {
  const [{ toBlob }] = await Promise.all([
    import("html-to-image"),
    document.fonts.ready,
    ...Array.from(node.querySelectorAll("img"), (img) => img.decode()),
  ]);
  const blob = await toBlob(node, {
    pixelRatio: Math.min(2.5, 10000 / node.offsetHeight),
    backgroundColor: "#fff",
    skipFonts: true,
  });
  if (!blob) throw Error();
  return new File([blob], "pedido-ari.png", { type: "image/png" });
}
function saveImage(file: File) {
  const a = document.createElement("a");
  a.download = file.name;
  a.href = URL.createObjectURL(file);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export default function Checkout({
  products,
  name,
  logo,
}: {
  products: Product[];
  name: string;
  logo: string | null;
}) {
  const { items, clear } = useBag();
  const [review, set] = useState<Contact>(),
    [link, done] = useState(""),
    [busy, wait] = useBusy();
  const [downloading, setDownloading] = useBusy();
  const [orderId, setId] = useState(""),
    receipt = useRef<HTMLDivElement>(null);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<Contact>({
    resolver: zodResolver(contact),
    defaultValues: { mode: "Retirada", address: "" },
  });
  const [snapshot, save] = useState(items);
  const list = link ? snapshot : items;
  const mode = useWatch({ control, name: "mode" });
  if (!list.length)
    return (
      <section className="panel">
        <h1>Sua sacola está vazia</h1>
        <Link className="cta" href="/produtos">
          Escolher produtos
        </Link>
      </section>
    );
  const lines = list.map((i) => ({
    ...i,
    p: products.find((p) => p.slug === i.slug),
  }));
  const invalid = lines.some(
    (i) =>
      !i.p ||
      i.p.price !== i.price ||
      i.qty >
        remaining(
          i.p,
          i.size,
          lines.filter((v) => v !== i),
        ),
  );
  const total = money(list.reduce((n, i) => n + i.price * i.qty, 0));
  async function submit() {
    if (!review || busy) return;
    wait(true);
    try {
      const result = await order(
        { customer: review, items, id: orderId },
        visitId(),
      );
      if (!result.whatsapp) return toast.error(result.error);
      save(items);
      const message = [
        "Olá, verifique meu pedido!",
        "*Pedido #" + orderId.slice(0, 8).toUpperCase() + "*",
        ...lines.map(({ qty, p, slug, size, price }) =>
          [
            "*" + qty + " × " + p?.model + "*",
            "Código: " + slug.toUpperCase(),
            p?.color ? "Cor: " + p.color : "",
            "Tamanho: " + size,
            money(price * qty),
          ]
            .filter(Boolean)
            .join("\n"),
        ),
        "*Total: " + total + "*\n" + review.mode,
        result.path
          ? "Ver pedido com fotos\n" +
            new URL(result.path, location.origin).href
          : "",
      ]
        .filter(Boolean)
        .join("\n\n");
      const url =
        "https://wa.me/" +
        result.whatsapp +
        "?text=" +
        encodeURIComponent(message);
      done(url);
      clear();
      toast.success("Pedido registrado");
      window.location.assign(url);
    } catch {
      toast.error("Falha de conexão. Tente novamente.");
    } finally {
      wait(false);
    }
  }

  async function download() {
    if (downloading) return;
    setDownloading(true);
    try {
      saveImage(await renderReceipt(receipt.current!));
    } catch {
      toast.error(
        "Não foi possível baixar a imagem. Use a impressão do navegador.",
      );
    } finally {
      setDownloading(false);
    }
  }
  return (
    <section className="panel">
      <h1>
        {link
          ? "Pedido registrado"
          : review
            ? "Revise seu pedido"
            : "Minha sacola"}
      </h1>
      {review ? (
        <>
          <div className={"receipt " + css.receipt} ref={receipt}>
            <div className="receiptLogo">
              <Logo src={logo} />
            </div>
            <div className={css.title}>
              <strong>Pedido #{orderId.slice(0, 8).toUpperCase()}</strong>
              <span>{review.mode}</span>
            </div>
            <div className={css.heading}>Itens do pedido</div>
            {lines.map(({ slug, size, p, price, qty }) => (
              <div key={slug + ":" + size} className={css.item}>
                {p && (
                  <Image
                    src={p.image || "/pares/" + photos[p.photo]}
                    width={64}
                    height={78}
                    loading="eager"
                    unoptimized
                    alt={p.model}
                  />
                )}
                <div>
                  <strong>{p?.model}</strong>
                  <small>Cód. {slug.toUpperCase()}</small>
                  <small>
                    {p?.color && "Cor · " + p.color + "  •  "}Tam. {size}
                  </small>
                  <div className={css.row}>
                    <span>
                      {qty} × {money(price)}
                    </span>
                    <b>{money(qty * price)}</b>
                  </div>
                </div>
              </div>
            ))}
            <div className={css.customer}>
              <div className={css.heading}>Dados do cliente</div>
              <strong>{review.name}</strong>
              <span>
                {review.phone.replace(
                  /^(\d{2})(\d{4,5})(\d{4})$/,
                  "($1) $2-$3",
                )}
              </span>
              {review.mode === "Entrega" && review.address && (
                <span>Endereço · {review.address}</span>
              )}
            </div>
            <div className={css.total}>
              <span>Valor total</span>
              <strong>{total}</strong>
            </div>
          </div>
          <p>Disponibilidade, frete e pagamento a combinar com a loja.</p>
          {link ? (
            <>
              <p role="status">Pedido salvo. Confirme o envio no WhatsApp.</p>
              <details>
                <summary>Precisa de ajuda com o envio?</summary>
                <a
                  className={css.direct}
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Abrir conversa da loja
                </a>
                <small>
                  Você também pode guardar uma cópia do pedido de {name}.
                </small>
                <button
                  aria-busy={downloading}
                  disabled={downloading}
                  onClick={download}
                >
                  <Download /> Baixar imagem do pedido
                </button>
              </details>
            </>
          ) : (
            <>
              <button
                className="cta whatsapp"
                aria-busy={busy}
                disabled={busy || invalid}
                onClick={submit}
              >
                <MessageCircle />
                {busy
                  ? "Registrando…"
                  : "Registrar pedido e enviar pelo WhatsApp"}
              </button>
              <small>
                O resumo inclui um link com fotos, válido por 7 dias.
              </small>
              <button
                disabled={busy}
                onClick={() => {
                  set(undefined);
                }}
              >
                Editar sacola
              </button>
            </>
          )}
        </>
      ) : (
        <>
          {items.map((i) => (
            <BagItem key={i.slug + ":" + i.size} item={i} products={products} />
          ))}
          <h2>Subtotal {total}</h2>
          <form
            style={{ display: "grid", gap: 14 }}
            onSubmit={handleSubmit((v) => {
              setId(crypto.randomUUID());
              set(v);
            })}
          >
            <label>
              Nome
              <input
                placeholder="Seu nome completo"
                autoComplete="name"
                {...register("name")}
              />
            </label>
            <label>
              WhatsApp com DDD
              <input
                inputMode="tel"
                placeholder="98999999999"
                {...register("phone")}
              />
            </label>
            <label>
              Como deseja receber?
              <select {...register("mode")}>
                <option>Retirada</option>
                <option>Entrega</option>
              </select>
            </label>
            {mode === "Entrega" && (
              <label>
                Endereço
                <input
                  placeholder="Rua, número, bairro e cidade"
                  {...register("address")}
                />
              </label>
            )}
            {Object.values(errors).map((e) => (
              <p key={e.message} role="alert" className="error">
                {e.message}
              </p>
            ))}
            <button className="cta" disabled={invalid}>
              Revisar pedido
            </button>
          </form>
        </>
      )}
    </section>
  );
}
