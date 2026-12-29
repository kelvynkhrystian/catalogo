import Banners from "./Banners";
import { banners } from "../../banner";
import { highlights } from "./showcaseActions";
import Analytics from "./Analytics";
import { PresenceProvider } from "../../Presence";
import StockReport from "./StockReport";
import { stockReport } from "../../stockReport";
import { range } from "../../finance";
import Submit from "./Submit";
import Artwork from "./Artwork";
import Schedule from "./Schedule";
import Finance from "./Finance";
import Orders from "./Orders";
import Sale from "./Sale";
import Backup from "./Backup";
import { Access, Info } from "./Settings";
import {
  Store,
  ImageIcon,
  Boxes,
  Eye,
  EyeOff,
  LayoutGrid,
  ArrowUpRight,
} from "lucide-react";
import Activity from "./Activity";
import Login from "./Login";
import Link from "next/link";
import { db, store } from "../../db";
import { authorized, settings } from "./actions";
import styles from "./admin.module.scss";
import CategoryList from "./CategoryList";
import { groups } from "../../shop";
import Products from "./Products";
import Panel from "./Panel";
import Dashboard from "./Dashboard";
import Credits from "../../Credits";
const titles = {
  banners: "Banners",
  destaques: "Destaques",
  rodape: "Rodapé",
  dashboard: "Painel geral",
  analises: "Análises",
  financeiro: "Financeiro",
  venda: "Nova venda",
  pedidos: "Pedidos",
  geral: "Estoque geral",
  categorias: "Categorias",
  configuracoes: "Configurações",
  credenciais: "Credenciais",
  info: "Info",
  backup: "Backup",
  registros: "Registros",
  notificacoes: "Notificações",
};
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{
    visibilidade?: string;

    periodo?: string;
    recover?: string;
    categoria?: string;
    tab?: string;
    erro?: string;
    ok?: string;
    page?: string;
  }>;
}) {
  const {
    visibilidade,

    periodo,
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
      "banners",
      "destaques",
      "rodape",
      "credenciais",
      "info",
      "notificacoes",
      "registros",
      "backup",
      "geral",
      "categorias",
      "analises",
      "financeiro",
      "venda",
      "pedidos",
      "produtos",
      "configuracoes",
    ].includes(requested)
      ? requested
      : "dashboard";
  const rows = await db.category.findMany({ orderBy: { name: "asc" } });
  const categories = groups(rows);
  const filter = Object.entries(categories).find(([key]) => key === categoria);
  const stock = ["geral", "categorias", "banners", "destaques"].includes(tab)
    ? await db.product.findMany({
        where: { parkedBy: null },
        select: {
          slug: true,
          model: true,
          color: true,
          image: true,
          photo: true,
          category: true,
          featured: true,
          active: true,
          original: true,
          price: true,
        },
      })
    : [];
  const now = new Date().getTime();
  const history =
    tab === "geral"
      ? await db.purchase.findMany({
          where: {
            createdAt: {
              gte: new Date(
                Math.min(range("ano", now).start, range("semana", now).start),
              ),
            },
          },
          select: {
            status: true,
            rows: true,
            createdAt: true,
            simulated: true,
          },
        })
      : [];
  const n = Math.min(10000, Math.max(1, parseInt(page || "1") || 1));
  const orders =
    tab === "pedidos"
      ? await db.purchase.findMany({
          orderBy: { createdAt: "desc" },
          take: 21,
        })
      : [];
  return (
    <div className={styles.shell}>
      <PresenceProvider selected={periodo}>
        <Panel key={tab} tab={tab} logo={s.logo} />
        <main className={styles.admin}>
          {tab !== "analises" &&
            tab !== "categorias" &&
            tab !== "dashboard" &&
            tab !== "produtos" && (
              <h2 className={styles.pageTitle}>
                {titles[tab as keyof typeof titles]}
              </h2>
            )}
          {ok && <p role="status">Alterações salvas.</p>}
          {erro && tab === "categorias" ? (
            <p role="alert">
              Confira o nome da categoria. Use um nome único e remova os
              produtos antes de excluir.
            </p>
          ) : erro === "saldo" ? (
            <p role="alert">
              Não foi possível atualizar. Confira se os itens existem e têm
              saldo suficiente.
            </p>
          ) : erro === "acesso" ? (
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
            <Dashboard selected={periodo} />
          ) : tab === "analises" ? (
            <Analytics selected={periodo} />
          ) : tab === "backup" ? (
            <Backup>
              <Schedule />
            </Backup>
          ) : tab === "registros" ? (
            <Activity key={n} page={n} records />
          ) : tab === "notificacoes" ? (
            <Activity key={n} page={n} />
          ) : tab === "credenciais" ? (
            <Access email={account?.email} />
          ) : tab === "info" ? (
            <Info name={s.storeName} />
          ) : tab === "banners" ? (
            <Banners
              rows={await banners(true)}
              destinations={[
                ["/", "Início"],
                ["/produtos", "Todos os produtos"],
                ...Object.entries(categories).map(([key, name]) => [
                  "/" + key,
                  "Categoria · " + name,
                ]),
                ...stock
                  .filter((p) => p.active)
                  .map((p) => [
                    "/produto/" + p.slug,
                    "Produto · " + p.model + " " + p.color,
                  ]),
              ]}
            />
          ) : tab === "destaques" ? (
            <form className={styles.config} action={highlights}>
              <section>
                <h2>Mais pedidos</h2>
                <p>
                  Marque os produtos que deseja exibir. Sem seleção, a loja usa
                  os cinco modelos mais pedidos. As vendas reais permanecem
                  iguais.
                </p>
                {stock
                  .filter((p) => p.active)
                  .map((p) => (
                    <label key={p.slug}>
                      <input
                        type="checkbox"
                        name="slug"
                        value={p.slug}
                        defaultChecked={p.featured}
                      />{" "}
                      {p.model} {p.color}
                    </label>
                  ))}
              </section>
              <Submit>Salvar destaques</Submit>
            </form>
          ) : tab === "configuracoes" || tab === "rodape" ? (
            <form
              action={settings}
              className={`${styles.config} ${styles.storeSettings}`}
            >
              <section>
                <h2>
                  <Store size={20} />
                  Dados da loja
                </h2>
                <label>
                  Nome da loja
                  <input
                    placeholder="Ex. Ari das Havaianas"
                    name="storeName"
                    required
                    maxLength={100}
                    defaultValue={s.storeName}
                  />
                </label>
                <label>
                  Descrição da loja
                  <textarea
                    placeholder="Conte um pouco sobre a loja"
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
                  <input
                    placeholder="5595999999999"
                    name="whatsapp"
                    required
                    defaultValue={s.whatsapp}
                  />
                </label>
              </section>
              <section>
                <h2>
                  <ImageIcon size={20} />
                  {tab === "rodape" ? "Logo do rodapé" : "Identidade visual"}
                </h2>
                <p>
                  Use PNG, JPG ou WebP de até 2 MB. Prefira logos com fundo
                  transparente. Tamanhos recomendados abaixo.
                </p>
                {tab === "rodape" ? (
                  <>
                    <input type="hidden" name="rodape" value="1" />
                    <Artwork field="footer" src={s.footer} />
                  </>
                ) : (
                  (["logo", "favicon", "footer"] as const).map((field) => (
                    <Artwork
                      key={field + (s[field] ?? "")}
                      field={field}
                      src={s[field]}
                    />
                  ))
                )}
              </section>
              <Submit>Salvar configurações</Submit>
            </form>
          ) : tab === "geral" ? (
            <>
              <nav className={styles.stockGrid} aria-label="Atalhos de estoque">
                {(
                  [
                    ["Produtos cadastrados", stock.length, Boxes, "produtos"],
                    [
                      "Visíveis na loja",
                      stock.filter((p) => p.active).length,
                      Eye,
                      "produtos&visibilidade=active",
                    ],
                    [
                      "Ocultos",
                      stock.filter((p) => !p.active).length,
                      EyeOff,
                      "produtos&visibilidade=hidden",
                    ],
                    [
                      "Categorias",
                      Object.keys(categories).length,
                      LayoutGrid,
                      "categorias",
                    ],
                  ] as const
                ).map(([label, count, Icon, target]) => (
                  <Link key={target} href={"/login?tab=" + target}>
                    <span>
                      <Icon size={23} />
                      <ArrowUpRight size={19} />
                    </span>
                    <strong>{count}</strong>
                    {label}
                  </Link>
                ))}
              </nav>
              <StockReport
                now={now}
                data={stockReport(history, stock, now)}
                example={
                  history.some((r) => r.simulated)
                    ? stockReport(history, stock, now, true)
                    : null
                }
              />
            </>
          ) : tab === "categorias" ? (
            <CategoryList
              key={JSON.stringify(rows)}
              covers={Object.fromEntries(rows.map((c) => [c.slug, c.image]))}
              categories={categories}
              products={stock}
            />
          ) : tab === "produtos" ? (
            <Products
              categories={categories}

              initialVisibility={
                visibilidade === "active" || visibilidade === "hidden"
                  ? visibilidade
                  : ""
              }
              key={JSON.stringify([categoria, visibilidade, ok, erro])}
              items={await db.product.findMany({
                where: { parkedBy: null },
                orderBy: [{ rank: "asc" }, { slug: "asc" }],
              })}
              category={filter?.[0] ?? ""}
            />
          ) : tab === "financeiro" ? (
            <Finance />
          ) : tab === "venda" ? (
            <Sale
              products={await db.product.findMany({
                where: { active: true, parkedBy: null },
                orderBy: { model: "asc" },
              })}
            />
          ) : (
            <div>
              <Orders
                orders={orders}
                store={s.storeName}
                automatic={
                  !!(
                    process.env.WHATSAPP_TOKEN &&
                    process.env.WHATSAPP_PHONE_ID &&
                    process.env.WHATSAPP_GRAPH_VERSION
                  )
                }
              />
            </div>
          )}
        </main>
        <footer>
          <Credits name={s.storeName} />
        </footer>
      </PresenceProvider>
    </div>
  );
}
