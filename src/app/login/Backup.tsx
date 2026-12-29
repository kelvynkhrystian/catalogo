"use client";
import { useBusy } from "../../useBusy";
import DownloadLink from "./DownloadLink";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Upload } from "lucide-react";
import styles from "./admin.module.scss";
type Preview = {
  name: string;
  created: string;
  added: number;
  updated: number;
  images: number;
  history: {
    orders: number;
    expenses: number;
    activities: number;
    visits: number;
  } | null;
};
export default function Backup({ children }: { children: React.ReactNode }) {
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState<Preview>();
  const [busy, setBusy] = useBusy();
  const [message, setMessage] = useState("");
  const [password, setPassword] = useState("");
  const router = useRouter();
  async function send(source: File, apply = false) {
    setMessage("");
    if (source.size > 64 * 1024 * 1024) {
      setMessage("Escolha um arquivo de até 64 MB.");
      return;
    }
    setBusy(true);
    try {
      const result = await fetch("/login/backup", {
        method: "POST",
        body: apply
          ? new Blob([JSON.stringify(password) + "\n", source])
          : source,
        headers: { "X-Catalog-Backup": apply ? "apply" : "preview" },
      });
      if (!result.ok)
        throw Error(
          result.status === 403
            ? "Senha administrativa incorreta."
            : result.status === 429
              ? "Aguarde um minuto para tentar novamente."
              : result.status === 401
                ? "Entre no painel novamente."
                : result.status === 413
                  ? "Arquivo grande demais para o servidor."
                  : "Não foi possível importar. Confira o arquivo de backup.",
        );
      const summary = await result.json();
      if (!apply) setPreview(summary);
      else {
        setMessage("Backup importado. Confira os produtos e os dados da loja.");
        setPreview(undefined);
        router.refresh();
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Falha ao importar.");
    } finally {
      setPassword("");
      setBusy(false);
    }
  }
  return (
    <div className={styles.config}>
      {children}
      <section>
        <h2>
          <Download size={20} />
          Exportar loja
        </h2>
        <p>
          O arquivo JSON contém dados de clientes e da loja. Guarde em local
          protegido.
        </p>
        <DownloadLink className={styles.download} href="/login/backup">
          Baixar backup
        </DownloadLink>
      </section>
      <section>
        <h2>
          <Upload size={20} />
          Restaurar backup
        </h2>
        <p>
          Faça uma cópia do destino antes de restaurar. Produtos, pedidos e
          categorias com o mesmo código serão atualizados. Os demais serão
          mantidos.
        </p>
        <label>
          Arquivo de backup (até 64 MB)
          <input
            type="file"
            accept=".json,application/json"
            disabled={busy}
            onChange={(e) => {
              const selected = e.target.files?.[0];
              setPreview(undefined);
              setPassword("");
              setFile(selected);
              setMessage("");
              if (selected) void send(selected);
            }}
          />
        </label>
        {preview && file && (
          <>
            <strong>
              {preview.name} ·{" "}
              {new Date(preview.created).toLocaleString("pt-BR")}
            </strong>
            <p>
              Novos produtos: {preview.added} · Atualizações: {preview.updated}{" "}
              · Imagens: {preview.images}
            </p>
            {preview.history ? (
              <p>
                {preview.history.orders} pedidos · {preview.history.expenses}{" "}
                despesas · {preview.history.activities} registros ·{" "}
                {preview.history.visits} visitas. A agenda também será
                restaurada.
              </p>
            ) : (
              <p>Cópia antiga com apenas o catálogo.</p>
            )}
            <label>
              Senha do administrador
              <input
                type="password"
                placeholder="Senha atual desta loja"
                autoComplete="current-password"
                value={password}
                maxLength={128}
                onChange={(e) => setPassword(e.target.value)}
                disabled={busy}
              />
            </label>
            <button
              aria-busy={busy} disabled={busy || !password}
              onClick={() => send(file, true)}
            >
              Confirmar importação
            </button>
          </>
        )}
        <p role="status">{busy ? "Processando arquivo…" : message}</p>
      </section>
      <p>
        Contas, senhas, sessões de login e chaves de recuperação ficam fora do
        backup.
      </p>
    </div>
  );
}
