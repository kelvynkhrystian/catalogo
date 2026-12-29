import { KeyRound, Mail, Info as InfoIcon } from "lucide-react";
import Link from "next/link";
import { changeAccess } from "./actions";
import css from "./admin.module.scss";
export function Access({ email }: { email?: string }) {
  if (!email)
    return (
      <section>
        <Link href="/login?recover=1">Cadastrar e-mail e senha</Link>
      </section>
    );
  return (
    <div className={css.config}>
      <section>
        <h2>
          <Mail size={20} />
          Alterar e-mail de acesso
        </h2>
        <form action={changeAccess}>
          <label>
            Novo e-mail
            <input placeholder="seu@email.com"
              type="email"
              name="email"
              defaultValue={email}
              required
              autoComplete="username"
            />
          </label>
          <Current />
          <button>Salvar e-mail</button>
        </form>
      </section>
      <section>
        <h2>
          <KeyRound size={20} />
          Alterar senha de acesso
        </h2>
        <form action={changeAccess}>
          <Current />
          <label>
            Nova senha
            <input placeholder="Use de 12 a 128 caracteres"
              name="password"
              type="password"
              minLength={12}
              maxLength={128}
              required
              autoComplete="new-password"
            />
          </label>
          <label>
            Confirme a nova senha
            <input placeholder="Repita a nova senha"
              name="confirm"
              type="password"
              required
              autoComplete="new-password"
            />
          </label>
          <p>
            Use de 12 a 128 caracteres. Alterar a senha ou o e-mail encerra
            todas as sessões.
          </p>
          <button>Salvar senha</button>
        </form>
        <Link href="/login?recover=1">Redefinir com chave de recuperação</Link>
      </section>
    </div>
  );
}
function Current() {
  return (
    <label>
      Senha atual
      <input placeholder="Digite sua senha atual"
        type="password"
        name="current"
        required
        autoComplete="current-password"
      />
    </label>
  );
}
export function Info() {
  return (
    <div className={css.config}>
      <section>
        <h2>
          <InfoIcon size={20} />
          Detalhes do sistema
        </h2>
        <p>Catálogo Ari das Havaianas</p>
        <p>As sessões administrativas duram até 8 horas.</p>
        <Link href="/login?tab=notificacoes">Histórico de atividades</Link>
      </section>
    </div>
  );
}
