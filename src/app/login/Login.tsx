"use client";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import {
  Mail,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  TreePalm,
} from "lucide-react";
import { Logo } from "../../Logo";
import { login, recover } from "./actions";
import styles from "./login.module.scss";

function Submit({ reset }: { reset: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button className={styles.submit} aria-busy={pending} disabled={pending}>
      {pending ? "Aguarde…" : reset ? "Salvar acesso" : "Entrar"}{" "}
      <ArrowRight size={20} />
    </button>
  );
}
export default function Login({
  logo,
  reset,
  initial,
  saved,
  error,
}: {
  reset: boolean;
  initial: boolean;
  saved: boolean;
  logo: string | null;
  error: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const ConfirmIcon = showConfirm ? EyeOff : Eye;
  const Toggle = visible ? EyeOff : Eye;
  return (
    <main data-access="" className={styles.screen}>
      <section>
        <header>
          <TreePalm aria-hidden="true" />
          <Logo src={logo} />
        </header>
        <form action={reset ? recover : login}>
          <h1>
            {initial
              ? "Primeiro acesso"
              : reset
                ? "Redefinir senha"
                : "Área administrativa"}
          </h1>
          <p>
            {reset
              ? "Use a chave de recuperação da loja. A senha deve ter de 12 a 128 caracteres e ser diferente da chave."
              : saved
                ? "Acesso atualizado. Entre com seus novos dados."
                : "Entre para gerenciar a loja."}
          </p>
          {(initial || !reset) && (
            <>
              <label htmlFor="email">E-mail</label>
              <div className={styles.field}>
                <Mail size={19} />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  required
                  placeholder="seu@email.com"
                />
              </div>
            </>
          )}
          {reset && (
            <>
              <label htmlFor="key">Chave de recuperação</label>
              <div className={styles.field}>
                <LockKeyhole size={19} />
                <input
                  placeholder="Digite a chave de recuperação"
                  id="key"
                  name="key"
                  type="password"
                  autoComplete="off"
                  required
                />
              </div>
            </>
          )}
          <label htmlFor="password">{reset ? "Nova senha" : "Senha"}</label>
          <div className={styles.field}>
            <LockKeyhole size={19} />
            <input
              id="password"
              name="password"
              required
              type={visible ? "text" : "password"}
              minLength={reset ? 12 : undefined}
              maxLength={128}
              autoComplete={reset ? "new-password" : "current-password"}
              placeholder="Digite sua senha"
            />
            <button
              type="button"
              aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
              onClick={() => setVisible(!visible)}
            >
              <Toggle size={20} />
            </button>
          </div>
          {reset && (
            <>
              <label htmlFor="confirm">Confirme a senha</label>
              <div className={styles.field}>
                <LockKeyhole size={19} />
                <input
                  placeholder="Repita a nova senha"
                  id="confirm"
                  name="confirm"
                  type={showConfirm ? "text" : "password"}
                  minLength={12}
                  maxLength={128}
                  required
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  aria-label={
                    showConfirm ? "Ocultar confirmação" : "Mostrar confirmação"
                  }
                  onClick={() => setShowConfirm(!showConfirm)}
                >
                  <ConfirmIcon size={20} />
                </button>
              </div>
            </>
          )}
          {error && (
            <p role="alert">
              Acesso negado. Confira os dados ou aguarde um minuto.
            </p>
          )}
          <Submit reset={reset} />
          {!initial && (
            <Link href={reset ? "/login" : "/login?recover=1"}>
              {reset ? "Voltar ao login" : "Esqueci a senha"}
            </Link>
          )}
          <Link href="/">
            <ArrowLeft size={17} />
            Voltar à loja
          </Link>
        </form>
      </section>
    </main>
  );
}
