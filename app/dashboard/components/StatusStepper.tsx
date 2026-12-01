import type { SubmissionStatus } from "../interfaces/submission-status.type";
import { STATUS_LABELS } from "../utils/formatters";
import styles from "../dashboard.module.css";

export default function StatusStepper({ status }: { status: SubmissionStatus }) {
  if (status === "cancelled") {
    return <div className={styles.cancelledStatusLine}><span className={styles.cancelledDot} aria-hidden="true" />Laporan dibatalkan</div>;
  }
  const completed = status === "completed";
  return (
    <div className={styles.stepper} role="progressbar" aria-label="Status laporan" aria-valuenow={completed ? 2 : 1}
      aria-valuemin={1} aria-valuemax={2} aria-valuetext={STATUS_LABELS[status]}>
      <div className={`${styles.stepLine} ${completed ? styles.stepLineDone : ""}`} style={{ left: "25%", right: "25%" }} />
      {[completed ? "Berjalan" : STATUS_LABELS[status], "Selesai"].map((label, index) => (
        <div key={index} className={styles.stepItem}>
          <span className={`${styles.stepCircle} ${completed || index === 0 ? styles.stepCircleActive : ""}`}>{index + 1}</span>
          <span className={styles.stepLabel}>{label}</span>
        </div>
      ))}
    </div>
  );
}
