import Login from "./Login";
import Link from "next/link";
import { db, store } from "../../db";
import { authorized, settings, product, status } from "./actions";
import styles from "./admin.module.scss";
import { money } from "../../shop";
import type { Product } from "@prisma/client";
import Panel from "./Panel";
import Dashboard from "./Dashboard";
import Credits from "../../Credits";
function Editor({ p }: { p?: Product }) {
  return (
    <details>
      <summary>
        {p
          ? p.model +
            " • " +
            p.color +
            " | " +
            money(p.price) +
            (p.active ? "" : " • Oculto")
          : "+ Novo produto"}
      </summary>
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
          <input required name="model" defaultValue={p?.model} />
        </label>
        <label>
          Cor
          <input required name="color" defaultValue={p?.color} />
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
          <input
            required
            name="price"
            defaultValue={p && (p.price / 100).toFixed(2)}
          />
        </label>
        <label>
          Preço anterior (R$), se em promoção
          <input
            name="original"
            defaultValue={p?.original ? (p.original / 100).toFixed(2) : ""}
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
          <textarea required name="description" defaultValue={p?.description} />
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
    </details>
  );
}
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    erro?: string;
    ok?: string;
    page?: string;
  }>;
}) {
  const { tab: requested, erro, ok, page } = await searchParams;
  const s = await store();
  if (!(await authorized()))
    return <Login logo={s.logo} error={erro === "acesso"} />;

  const tab =
    requested && ["pedidos", "produtos", "configuracoes"].includes(requested)
      ? requested
      : "dashboard";
  const n = Math.min(10000, Math.max(1, parseInt(page || "1") || 1));
  const orders =
    tab === "pedidos"
      ? await db.purchase.findMany({
          orderBy: { createdAt: "desc" },
          take: 21,
          skip: (n - 1) * 20,
        })
      : [];
  return (
    <div className={styles.shell}>
      <Panel tab={tab} logo={s.logo} />
      <main className={styles.admin}>
        {ok && <p role="status">Alterações salvas.</p>}
        {erro && (
          <p role="alert">
            Confira os dados. Use código único, preço anterior maior que o atual
            e imagens PNG, JPG ou WebP de até 2 MB.
          </p>
        )}
        {tab === "dashboard" ? (
          <Dashboard />
        ) : tab === "configuracoes" ? (
          <section>
            <h2>Configurações</h2>
            <form action={settings}>
              <label>
                WhatsApp da loja com DDD
                <input name="whatsapp" required defaultValue={s.whatsapp} />
              </label>
              <h2>Aparência</h2>
              <label>
                Cor principal
                <input
                  name="primaryColor"
                  type="color"
                  defaultValue={s.primaryColor}
                />
              </label>
              <label>
                Fundo
                <input
                  name="background"
                  type="color"
                  defaultValue={s.background}
                />
              </label>
              <p>
                Use PNG, JPG ou WebP de até 2 MB. Para a marca, prefira PNG
                transparente.
              </p>
              {(["logo", "favicon", "footer"] as const).map((key, i) => (
                <div key={key}>
                  <label>
                    {["Logo do cabeçalho", "Favicon", "Logo do rodapé"][i]}
                    <input
                      type="file"
                      name={key}
                      accept="image/png,image/jpeg,image/webp"
                    />
                  </label>
                  {s[key] && (
                    <p>
                      <a href={s[key]!} target="_blank">
                        Ver imagem
                      </a>{" "}
                      <input type="checkbox" id={key} name={"reset" + key} />
                      <label htmlFor={key}>Restaurar padrão</label>
                    </p>
                  )}
                </div>
              ))}
              <button>Salvar configurações</button>
            </form>
          </section>
        ) : tab === "produtos" ? (
          <section>
            <h2>Produtos</h2>
            <Editor />
            {(await db.product.findMany({ orderBy: { rank: "asc" } })).map(
              (p) => (
                <Editor key={p.slug} p={p} />
              ),
            )}
          </section>
        ) : (
          <section>
            <h2>Pedidos</h2>
            {!orders.length && <p>Nenhum pedido recebido.</p>}
            {orders.slice(0, 20).map((o) => (
              <details key={o.id}>
                <summary>
                  #{o.id.slice(0, 8).toUpperCase()} • {o.name} •{" "}
                  {money(o.total)} • {o.status}
                </summary>
                <p>
                  {o.createdAt.toLocaleString("pt-BR", {
                    timeZone: "America/Sao_Paulo",
                  })}{" "}
                  • {o.phone} • {o.address || "Retirada"}
                </p>
                {(
                  o.rows as {
                    title: string;
                    size: string;
                    qty: number;
                    price: number;
                  }[]
                ).map((r, i) => (
                  <p key={i}>
                    {r.qty} × {r.title} • {r.size} • {money(r.qty * r.price)}
                  </p>
                ))}
                <form action={status}>
                  <input type="hidden" name="id" value={o.id} />
                  <select
                    aria-label="Situação"
                    name="status"
                    defaultValue={o.status}
                  >
                    {["Recebido", "Confirmado", "Concluído", "Cancelado"].map(
                      (t) => (
                        <option key={t}>{t}</option>
                      ),
                    )}
                  </select>
                  <button>Atualizar pedido</button>
                </form>
              </details>
            ))}
            {n > 1 && (
              <Link href={"/login?tab=pedidos&page=" + (n - 1)}>
                Anteriores{" "}
              </Link>
            )}
            {orders.length > 20 && (
              <Link href={"/login?tab=pedidos&page=" + (n + 1)}>Próximos</Link>
            )}
          </section>
        )}
      </main>
      <footer>
        <Credits />
      </footer>
    </div>
  );
}
