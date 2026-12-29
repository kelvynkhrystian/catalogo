import styles from "./Credits.module.scss";
export default function Credits() {
  return (
    <small className={styles.credits}>
      © {new Date().getFullYear()} Ari das Havaianas. Todos os direitos
      reservados.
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
