import Schedule from "./Schedule";
import Finance from "./Finance";
import Orders from "./Orders";
import Sale from "./Sale";
import Backup from "./Backup";
import { Access, Info } from "./Settings";
import { Store, ImageIcon } from "lucide-react";
import Activity from "./Activity";
import Login from "./Login";
import Link from "next/link";
import { db, store } from "../../db";
import { authorized, settings } from "./actions";
import styles from "./admin.module.scss";
import { categories } from "../../shop";
import Products from "./Products";
import Panel from "./Panel";
import Dashboard from "./Dashboard";
import Credits from "../../Credits";
const titles = {
  dashboard: "Painel geral",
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
      "credenciais",
      "info",
      "notificacoes",
      "registros",
      "backup",
      "geral",
      "categorias",
      "financeiro",
      "venda",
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
        })
      : [];
  return (
    <div className={styles.shell}>
      <Panel key={tab} tab={tab} logo={s.logo} />
      <main className={styles.admin}>
        {tab !== "dashboard" && tab !== "produtos" && (
          <h2 className={styles.pageTitle}>
            {titles[tab as keyof typeof titles]}
          </h2>
        )}
        {ok && <p role="status">Alterações salvas.</p>}
        {erro === "saldo" ? (
          <p role="alert">
            Não foi possível atualizar. Confira se os itens existem e têm saldo
            suficiente.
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
              {(["brand", "logo", "favicon", "footer"] as const).map(
                (key, i) => (
                  <div key={key}>
                    <label>
                      {
                        [
                          "Logo principal",
                          "Logo horizontal",
                          "Favicon",
                          "Logo do rodapé",
                        ][i]
                      }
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
                ),
              )}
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
          <Products
            key={JSON.stringify([categoria, ok, erro])}
            items={await db.product.findMany({
              orderBy: [{ rank: "asc" }, { slug: "asc" }],
            })}
            category={filter?.[0] ?? ""}
          />
        ) : tab === "financeiro" ? (
          <Finance />
        ) : tab === "venda" ? (
          <Sale
            products={await db.product.findMany({
              where: { active: true },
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
    </div>
  );
}
