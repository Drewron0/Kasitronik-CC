import styles from "./reports.module.css";

export default function LoadingReport() {
  return <main className={styles.main} aria-busy="true">Memuat laporan...</main>;
}
