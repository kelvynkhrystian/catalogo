import Submit from "./Submit";
import { Headset, Globe, KeyRound, Mail, Info as InfoIcon } from "lucide-react";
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
            <input
              placeholder="seu@email.com"
              type="email"
              name="email"
              defaultValue={email}
              required
              autoComplete="username"
            />
          </label>
          <Current />
          <Submit>Salvar e-mail</Submit>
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
            <input
              placeholder="Use de 6 a 128 caracteres"
              name="password"
              type="password"
              minLength={6}
              maxLength={128}
              required
              autoComplete="new-password"
            />
          </label>
          <label>
            Confirme a nova senha
            <input
              placeholder="Repita a nova senha"
              name="confirm"
              minLength={6}
              maxLength={128}
              type="password"
              required
              autoComplete="new-password"
            />
          </label>
          <p>
            Use de 6 a 128 caracteres. Alterar a senha ou o e-mail encerra
            todas as sessões.
          </p>
          <Submit>Salvar senha</Submit>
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
      <input
        placeholder="Digite sua senha atual"
        type="password"
        name="current"
        required
        autoComplete="current-password"
      />
    </label>
  );
}
export function Info({ name }: { name: string }) {
  return (
    <div className={css.config}>
      <section>
        <h2>
          <InfoIcon size={20} />
          Detalhes do sistema
        </h2>
        <p>{name}</p>
        <p>As sessões administrativas duram até 8 horas.</p>
        <Link href="/login?tab=registros">Histórico de atividades</Link>
      </section>
      <section>
        <h2>
          <Headset size={20} />
          Suporte do app
        </h2>
        <p>
          Desenvolvido por <strong>Kelvyn Khrystian</strong>
        </p>
        <a
          href="https://kelvynk.com.br"
          target="_blank"
          rel="noopener noreferrer"
          className={css.supportLink}
        >
          <Globe size={18} />
          kelvynk.com.br ↗
        </a>
        <a
          className={css.download}
          href={
            "https://wa.me/5598991054292?text=" +
            encodeURIComponent(
              "Olá, Kelvyn! Preciso de suporte no catálogo da loja " +
                name +
                ".",
            )
          }
          target="_blank"
          rel="noopener noreferrer"
        >
          Falar com o suporte no WhatsApp ↗
        </a>
      </section>
    </div>
  );
}
