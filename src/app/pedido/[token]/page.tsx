import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { db, store } from "../../../db";
import { Logo } from "../../../Logo";
import { money, type OrderedItem } from "../../../shop";
import css from "../../../Receipt.module.scss";
import ui from "./order.module.scss";
export const metadata = {
  robots: { index: false, follow: false, noarchive: true },
  referrer: "no-referrer",
  title: "Resumo do pedido",
  description: "Confira os itens e a situação do seu pedido.",
};
export default async function PublicOrder({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!/^[a-f0-9]{32}$/.test(token)) notFound();
  const [entry, s] = await Promise.all([
    db.orderLink.findFirst({
      where: {
        token,
        expires: { gt: new Date() },
        order: { simulated: false, origin: "loja" },
      },
      select: {
        pictures: true,
        expires: true,
        order: {
          select: {
            id: true,
            status: true,
            createdAt: true,
            address: true,
            rows: true,
            total: true,
          },
        },
      },
    }),
    store(),
  ]);
  if (!entry) notFound();
  const o = entry.order;
  const pics = entry.pictures as string[];
  const rows = o.rows as OrderedItem[];
  return (
    <main className={ui.page}>
      <div className={ui.paper}>
        <header>
          <Logo src={s.logo} />
        </header>
        <div className={ui.body}>
          <div className={ui.meta}>
            <span>
              {o.createdAt.toLocaleDateString("pt-BR", {
                timeZone: "America/Boa_Vista",
              })}
            </span>
            <strong>
              {o.status === "Concluído" ? "Concluído/Entregue" : o.status}
            </strong>
          </div>
          <h1>Pedido #{o.id.slice(0, 8).toUpperCase()}</h1>
          <p>
            {s.storeName} · {o.address ? "Entrega" : "Retirada"}
          </p>
          <div className={css.heading}>Itens do pedido</div>
          {rows.map((r, i) => (
            <div key={i} className={css.item}>
              <Image
                unoptimized
                loading="lazy"
                src={pics[i]}
                alt={r.model || r.title}
                width={80}
                height={96}
              />
              <div>
                <strong>{r.model || r.title}</strong>
                <small>Código: {r.slug.toUpperCase()}</small>
                <small>
                  {r.color && "Cor: " + r.color + " · "}Tam. {r.size}
                </small>
                <div className={css.row}>
                  <span>
                    {r.qty} × {money(r.price)}
                  </span>
                  <b>{money(r.qty * r.price)}</b>
                </div>
              </div>
            </div>
          ))}
          <div className={css.total}>
            <span>Valor total</span>
            <strong>{money(o.total)}</strong>
          </div>
          {o.status === "Recebido" && <p>Aguardando confirmação da loja.</p>}
          <Link href="/">Visitar a loja</Link>
        </div>
      </div>
    </main>
  );
}
