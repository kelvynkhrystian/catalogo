"use client";
import { useBusy } from "./useBusy";
import { Logo } from "./Logo";
import { remaining } from "./inventory";
import Link from "next/link";
import type { Product } from "@prisma/client";
import { visitId } from "./Presence";
import { useBag } from "./bag";

import { useRef, useState, useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { type Contact, contact, money } from "./shop";
import { order } from "./order";
import { toast } from "sonner";
import BagItem from "./BagItem";
import { MessageCircle, Download } from "lucide-react";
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
  const [image, setImage] = useState<File>();
  useEffect(() => {
    if (!link || !receipt.current) return;
    const node = receipt.current;
    let live = true;
    import("html-to-image")
      .then(({ toBlob }) =>
        toBlob(node, { pixelRatio: 2, backgroundColor: "#fff" }),
      )
      .then((blob) => {
        if (live && blob)
          setImage(new File([blob], "pedido-ari.png", { type: "image/png" }));
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [link]);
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
  const summary = lines.map(
    (i) =>
      i.qty +
      " × " +
      i.p?.model +
      " (" +
      i.slug.toUpperCase() +
      ")" +
      (i.p?.color ? " • Cor: " + i.p.color : "") +
      " • Tamanho: " +
      i.size +
      " • " +
      money(i.price * i.qty),
  );
  async function submit() {
    if (!review || busy) return;
    wait(true);
    try {
      const result = await order(
        { customer: review, items, id: orderId },
        visitId(),
      );
      if (!result.whatsapp) return toast.error(result.error);
      const message = [
        "Olá, " +
          name +
          "! Quero confirmar meu pedido *" +
          orderId.slice(0, 8).toUpperCase() +
          "*.",
        "",
        ...summary,
        "",
        "*Subtotal: " + total + "*",
        review.mode + (review.mode === "Entrega" ? " • " + review.address : ""),
        review.name,
        "Podemos combinar disponibilidade e pagamento?",
      ].join("\n");
      save(items);
      done(
        "https://wa.me/" +
          result.whatsapp +
          "?text=" +
          encodeURIComponent(message),
      );
      clear();
      toast.success("Pedido registrado");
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
      const { toPng } = await import("html-to-image");
      const a = document.createElement("a");
      a.href = await toPng(receipt.current!, {
        pixelRatio: 2,
        backgroundColor: "#ffffff",
      });
      a.download = "pedido-ari.png";
      a.click();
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
          <div className="receipt" ref={receipt}>
            <div className="receiptLogo">
              <Logo src={logo} />
            </div>
            <b>Pedido {orderId.slice(0, 8).toUpperCase()}</b>
            {summary.map((s) => (
              <p key={s}>{s}</p>
            ))}
            <h3>Subtotal {total}</h3>
            <p>
              {review.name} • {review.phone}
            </p>
            {review.mode} {review.mode === "Entrega" && review.address}
          </div>
          <p>Disponibilidade, frete e pagamento a combinar com a loja.</p>
          {link ? (
            <>
              <a
                className="cta whatsapp"
                href={link}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle /> Enviar pelo WhatsApp
              </a>
              {image && navigator.canShare?.({ files: [image] }) ? (
                <button
                  onClick={() =>
                    navigator
                      .share({
                        files: [image],
                        title: "Pedido " + orderId.slice(0, 8),
                      })
                      .catch(() => {})
                  }
                >
                  Compartilhar imagem do pedido
                </button>
              ) : null}
              <p>
                Envie a imagem na conversa com a loja. O botão do WhatsApp abre
                a mensagem preenchida.
              </p>
              <button
                aria-busy={downloading}
                disabled={downloading}
                onClick={download}
              >
                <Download /> Baixar imagem do pedido
              </button>
            </>
          ) : (
            <>
              <button
                className="cta"
                aria-busy={busy}
                disabled={busy}
                onClick={submit}
              >
                {busy ? "Registrando…" : "Registrar pedido"}
              </button>
              <button disabled={busy} onClick={() => set(undefined)}>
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
