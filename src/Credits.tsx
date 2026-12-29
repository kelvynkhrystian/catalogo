import styles from "./Credits.module.scss";
export default function Credits({ name }: { name: string }) {
  return (
    <small className={styles.credits}>
      © {new Date().getFullYear()} {name}. Todos os direitos reservados.
      <br />
      Catálogo — Desenvolvido por{" "}
      <a
        href="https://kelvynk.com.br"
        target="_blank"
        rel="noopener noreferrer"
      >
        KelvynK
      </a>
    </small>
  );
}
