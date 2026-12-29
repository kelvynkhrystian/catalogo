import { Access, Info } from "./Settings";
import { Store, ImageIcon } from "lucide-react";
import Activity from "./Activity";
import Login from "./Login";
import Link from "next/link";
import { db, store } from "../../db";
import {
  authorized,
  deleteProduct,
  settings,
  product,
  status,
} from "./actions";
import styles from "./admin.module.scss";
import { categories, money } from "../../shop";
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
      {p && (
        <details>
          <summary>Excluir produto</summary>
          <form action={deleteProduct}>
            <input type="hidden" name="slug" value={p.slug} />
            <label>
              Para excluir definitivamente, digite {p.slug}
              <input
                required
                name="confirmation"
                pattern={p.slug}
                autoComplete="off"
              />
            </label>
            <button>Confirmar exclusão</button>
          </form>
        </details>
      )}
    </details>
  );
}
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{
    recover?: string;
    categoria?: string;
    tab?: string;
    erro?: string;
    ok?: string;
    page?: string;
  }>;
}) {
  const {
    recover,
    categoria,
    tab: requested,
    erro,
    ok,
    page,
  } = await searchParams;
  const s = await store();
  const account = await db.adminAccount.findUnique({
    where: { id: 1 },
    select: { email: true },
  });
  if (!(await authorized()) || recover === "1")
    return (
      <Login
        key={String(recover)}
        logo={s.logo}
        error={erro === "acesso"}
        initial={!account}
        reset={!account || recover === "1"}
        saved={ok === "acesso"}
      />
    );

  const tab =
    requested &&
    [
      "credenciais",
      "info",
      "notificacoes",
      "geral",
      "categorias",
      "pedidos",
      "produtos",
      "configuracoes",
    ].includes(requested)
      ? requested
      : "dashboard";
  const filter = Object.entries(categories).find(([key]) => key === categoria);
  const stock =
    tab === "geral" || tab === "categorias"
      ? await db.product.findMany({
          select: { category: true, active: true, original: true, price: true },
        })
      : [];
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
      <Panel key={tab} tab={tab} logo={s.logo} />
      <main className={styles.admin}>
        {ok && <p role="status">Alterações salvas.</p>}
        {erro === "acesso" ? (
          <p role="alert">
            Confira a senha atual, o novo valor e a confirmação. Após várias
            tentativas, aguarde um minuto.
          </p>
        ) : (
          erro && (
            <p role="alert">
              Confira os dados. Use código único, preço anterior maior que o
              atual e imagens PNG, JPG ou WebP de até 2 MB.
            </p>
          )
        )}
        {tab === "dashboard" ? (
          <Dashboard />
        ) : tab === "notificacoes" ? (
          <Activity key={n} page={n} />
        ) : tab === "credenciais" ? (
          <Access email={account?.email} />
        ) : tab === "info" ? (
          <Info />
        ) : tab === "configuracoes" ? (
          <form action={settings} className={styles.config}>
            <section>
              <h2>
                <Store size={20} />
                Dados da loja
              </h2>
              <label>
                Nome da loja
                <input
                  name="storeName"
                  required
                  maxLength={100}
                  defaultValue={s.storeName}
                />
              </label>
              <label>
                Descrição da loja
                <textarea
                  name="about"
                  maxLength={191}
                  rows={3}
                  defaultValue={s.about}
                />
              </label>
              <label>
                CNPJ
                <input
                  name="cnpj"
                  placeholder="00.000.000/0000-00"
                  defaultValue={s.cnpj}
                />
              </label>
              <label>
                Instagram
                <input
                  name="instagram"
                  placeholder="@perfil (opcional)"
                  defaultValue={s.instagram}
                />
              </label>
              <label>
                WhatsApp da loja com DDD
                <input name="whatsapp" required defaultValue={s.whatsapp} />
              </label>
            </section>
            <section>
              <h2>
                <ImageIcon size={20} />
                Identidade visual
              </h2>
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
            </section>
            <button>Salvar configurações</button>
          </form>
        ) : tab === "geral" ? (
          <section>
            <div className={styles.row}>
              Produtos cadastrados<b>{stock.length}</b>
            </div>
            <div className={styles.row}>
              Visíveis na loja<b>{stock.filter((p) => p.active).length}</b>
            </div>
            <div className={styles.row}>
              Ocultos<b>{stock.filter((p) => !p.active).length}</b>
            </div>
            <Link className={styles.row} href="/login?tab=produtos">
              Gerenciar produtos →
            </Link>
            <Link className={styles.row} href="/login?tab=categorias">
              Ver categorias →
            </Link>
          </section>
        ) : tab === "categorias" ? (
          <section>
            {Object.entries(categories).map(([id, label]) => (
              <Link
                key={id}
                className={styles.row}
                href={"/login?tab=produtos&categoria=" + id}
              >
                {label}
                <b>
                  {
                    stock.filter((p) =>
                      id === "promocoes"
                        ? (p.original ?? 0) > p.price
                        : p.category === id,
                    ).length
                  }{" "}
                  →
                </b>
              </Link>
            ))}
          </section>
        ) : tab === "produtos" ? (
          <section>
            {filter && <h2>{filter[1]}</h2>}
            {filter && <Link href="/login?tab=produtos">Ver todos</Link>}
            <Editor />
            {(
              await db.product.findMany({
                where: filter
                  ? filter[0] === "promocoes"
                    ? { original: { gt: db.product.fields.price } }
                    : { category: filter[0] }
                  : {},
                orderBy: { rank: "asc" },
              })
            ).map((p) => (
              <Editor key={p.slug} p={p} />
            ))}
          </section>
        ) : (
          <section>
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
        <Credits name={s.storeName} />
      </footer>
    </div>
  );
}
