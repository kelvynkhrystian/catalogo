"use client";
import Link from "next/link";
import type { Product } from "@prisma/client";
import { useBag } from "./bag";
import { Photo, Buy } from "./Storefront";
import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { type Contact, contact, money } from "./shop";
import { order } from "./order";
import { toast } from "sonner";
import { MessageCircle, Download } from "lucide-react";
export default function Checkout({ products }: { products: Product[] }) {
  const { items, change, clear } = useBag();
  const [review, set] = useState<Contact>(),
    [link, done] = useState(""),
    [busy, wait] = useState(false);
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
      !i.p || i.p.price !== i.price || !i.p.sizes.split(",").includes(i.size),
  );
  const total = money(list.reduce((n, i) => n + i.price * i.qty, 0));
  const summary = lines.map(
    (i) =>
      i.qty +
      " × " +
      i.p?.model +
      " " +
      i.p?.color +
      " • " +
      i.size +
      " • " +
      money(i.price * i.qty),
  );
  async function submit() {
    if (!review || busy) return;
    wait(true);
    try {
      const result = await order({ customer: review, items, id: orderId });
      if (!result.whatsapp) return toast.error(result.error);
      const message = [
        "Olá, Ari! Quero confirmar meu pedido *" +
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
            <h2>Ari das Havaianas</h2>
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
              <button onClick={download}>
                <Download /> Baixar imagem do pedido
              </button>
            </>
          ) : (
            <>
              <button className="cta" disabled={busy} onClick={submit}>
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
          {lines.map((i) => (
            <div key={i.slug + i.size} className="row">
              {i.p && <Photo p={i.p} />}
              <div>
                {i.p?.model || i.slug} {i.p?.color}
                <small>
                  {i.size} • {money(i.price * i.qty)}
                </small>
              </div>
              {i.p &&
              i.p.price === i.price &&
              i.p.sizes.split(",").includes(i.size) ? (
                <Buy p={i.p} size={i.size} />
              ) : (
                <button onClick={() => change(i, -i.qty)}>
                  Remover item alterado
                </button>
              )}
            </div>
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
              <input autoComplete="name" {...register("name")} />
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
                <input {...register("address")} />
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
