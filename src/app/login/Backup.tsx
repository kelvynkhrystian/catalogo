"use client";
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
};
export default function Backup({ children }: { children: React.ReactNode }) {
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState<Preview>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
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
        body: source,
        headers: { "X-Catalog-Backup": apply ? "apply" : "preview" },
      });
      if (!result.ok)
        throw Error(
          result.status === 401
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
      setBusy(false);
    }
  }
  return (
    <div className={styles.config}>
      {children}
      <section>
        <h2>
          <Download size={20} />
          Exportar catálogo
        </h2>
        <p>
          Salve produtos, preços, tamanhos, estoque, fotos, logos, cores e dados
          da loja em um arquivo JSON.
        </p>
        <a className={styles.download} href="/login/backup" download>
          Baixar backup
        </a>
      </section>
      <section>
        <h2>
          <Upload size={20} />
          Importar catálogo
        </h2>
        <p>
          Faça um backup do destino antes de importar. Produtos com o mesmo
          código e as configurações da loja serão atualizados. Os demais
          produtos serão mantidos.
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
            <button disabled={busy} onClick={() => send(file, true)}>
              Confirmar importação
            </button>
          </>
        )}
        <p role="status">{busy ? "Processando arquivo…" : message}</p>
      </section>
      <p>
        Pedidos, registros, sessões e credenciais ficam fora do backup. A marca
        padrão acompanha o aplicativo.
      </p>
    </div>
  );
}
