"use client";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  TreePalm,
} from "lucide-react";
import { Logo } from "../../Logo";
import { login } from "./actions";
import styles from "./login.module.scss";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button className={styles.submit} disabled={pending}>
      {pending ? "Entrando…" : "Entrar"} <ArrowRight size={20} />
    </button>
  );
}
export default function Login({
  logo,
  error,
}: {
  logo: string | null;
  error: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const Toggle = visible ? EyeOff : Eye;
  return (
    <main className={styles.screen}>
      <section>
        <header>
          <TreePalm aria-hidden="true" />
          <Logo src={logo} />
        </header>
        <form action={login}>
          <h1>Área administrativa</h1>
          <p>Entre para gerenciar a loja.</p>
          <label htmlFor="password">Senha</label>
          <div className={styles.field}>
            <LockKeyhole size={19} />
            <input
              id="password"
              name="password"
              required
              type={visible ? "text" : "password"}
              autoComplete="current-password"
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
          {error && (
            <p role="alert">
              Acesso negado. Verifique a senha ou aguarde um minuto.
            </p>
          )}
          <Submit />
          <Link href="/">
            <ArrowLeft size={17} />
            Voltar à loja
          </Link>
        </form>
      </section>
    </main>
  );
}
