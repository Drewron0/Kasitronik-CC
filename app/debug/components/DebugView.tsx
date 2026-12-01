"use client";

import { useState } from "react";
import Link from "next/link";
import StatusStepper from "@/app/dashboard/components/StatusStepper";
import type { DebugSubmissionRow } from "../interfaces/debug-submission.interface";
import { debugStatuses, labels, type DebugStatus } from "../status";
import styles from "../debug.module.css";

export default function DebugView() {
  const [preview, setPreview] = useState<DebugStatus>("pending");
  const [rows, setRows] = useState<DebugSubmissionRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function request(row?: DebugSubmissionRow, status?: DebugStatus) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (row && status) {
        const response = await fetch("/api/debug/submissions", {
          method: "PATCH", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: row.id, previous: row.status, status }),
        });
        if (!response.ok) throw new Error((await response.json()).error);
        setNotice(`Status ${row.item_name} tersimpan sebagai ${labels[status]}.`);
      }
      const response = await fetch("/api/debug/submissions", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setRows(result.submissions);
      setLoaded(true);
    } catch (cause) {
      setRows([]);
      setLoaded(false);
      setError(cause instanceof Error ? cause.message : "Permintaan gagal. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return <main className={styles.main}>
    <div className={styles.heading}><h1>Pengujian status laporan</h1></div>
    <section className={styles.panel} aria-labelledby="preview-title">
      <h2 id="preview-title">Pratinjau status</h2>
      <div className={styles.rowActions}>{debugStatuses.map(status =>
        <button key={status} className={styles.actionBtn} aria-pressed={preview === status} onClick={() => setPreview(status)}>{labels[status]}</button>
      )}</div>
      <StatusStepper status={preview} />
    </section>
    <section className={styles.panel} aria-labelledby="qa-title">
      <h2 id="qa-title">Laporan uji admin</h2>
      <p>Masuk sebagai admin. Awali nama barang dengan QA dan spasi, misalnya <strong>QA Monitor</strong>.</p>
      <div className={styles.rowActions}>
        <Link href="/reports/new" className={styles.linkButton}>Buat laporan</Link>
        <button className={styles.actionBtn} disabled={busy} onClick={() => request()}>{busy ? "Memproses..." : "Muat laporan uji"}</button>
        <Link href="/dashboard" className={styles.linkButton}>Buka dashboard</Link>
      </div>
      {error && <p role="alert" className={styles.errorText}>{error}</p>}
      {notice && <p role="status" className={styles.statusText}>{notice}</p>}
      {loaded && !rows.length && <p>Belum ada laporan uji pada akun ini.</p>}
      {rows.map(row => <div className={styles.row} key={row.id}>
        <strong>{row.item_name}</strong>
        <div className={styles.rowActions} aria-label={`Status ${row.item_name}`}>{debugStatuses.map(status =>
          <button key={status} className={styles.actionBtn} aria-pressed={row.status === status} disabled={busy || row.status === status}
            onClick={() => request(row, status)}>{labels[status]}</button>
        )}</div>
      </div>)}
    </section>
  </main>;
}
