"use client";
import { useState } from "react";
import { ChartColumn, LoaderCircle } from "lucide-react";
import { saveGoogle } from "./actions";
import css from "./Analytics.module.scss";
function check(id: string) {
  return new Promise<boolean>((resolve) => {
    const frame = document.createElement("iframe");
    frame.hidden = true;
    frame.title = "Teste do Google Analytics";
    function done(ok: boolean) {
      clearTimeout(timer);
      window.removeEventListener("message", receive);
      frame.remove();
      resolve(ok);
    }
    function receive(e: MessageEvent) {
      if (
        e.source === frame.contentWindow &&
        e.origin === location.origin &&
        e.data?.readyGA === id
      )
        done(true);
    }
    const timer = setTimeout(() => done(false), 9000);
    window.addEventListener("message", receive);
    frame.src = "/?checkGA=1";
    document.body.append(frame);
  });
}
export default function GoogleSettings({
  origin,
  initial,
}: {
  origin: string;
  initial: string;
}) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <>
      <h2>
        <ChartColumn />
        Google Analytics 4
      </h2>
      <p>
        Conecte a vitrine ao fluxo da Web. O painel administrativo fica fora do
        rastreamento.
      </p>
      <form
        className={css.google}
        onChange={() => setStatus("")}
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          setBusy(true);
          setStatus("Salvando…");
          try {
            const result = await saveGoogle(data);
            if (result.error) setStatus(result.error);
            else if (!result.measurement)
              setStatus("Google Analytics desativado.");
            else {
              setStatus("Configuração salva. Testando a tag na vitrine…");
              setStatus(
                (await check(result.measurement))
                  ? "Tag ativa e respondendo. Confirme as visitas em Tempo real no Google Analytics."
                  : "Configuração salva, mas a tag não respondeu. Confira o ID, a conexão e os bloqueadores de anúncios.",
              );
            }
          } catch {
            setStatus(
              "Não foi possível confirmar a configuração. Tente novamente.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Endereço da loja
          <input
            type="url"
            name="origin"
            required
            placeholder="https://catalogo.kelvynk.com.br"
            defaultValue={origin}
            disabled={busy}
          />
        </label>
        <label>
          ID de métricas
          <input
            name="measurement"
            placeholder="G-XXXXXXXXXX"
            defaultValue={initial}
            disabled={busy}
            maxLength={22}
            autoComplete="off"
          />
        </label>
        <small>
          Deixe o ID em branco e salve para desativar. O teste verifica a
          resposta da tag. Só o Google confirma se os dados chegaram à
          propriedade.
        </small>
        <button disabled={busy}>
          {busy && <LoaderCircle size={18} />}{" "}
          {busy ? "Verificando…" : "Salvar e verificar"}
        </button>
        <strong role="status">{status}</strong>
      </form>
      <a
        href="https://analytics.google.com/"
        target="_blank"
        rel="noopener noreferrer"
      >
        Abrir Google Analytics ↗
      </a>
    </>
  );
}
