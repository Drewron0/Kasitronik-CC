"use client";

import { useState } from "react";
import { formatPhoneDisplay } from "@/lib/notifications/format";
import { adminRequest } from "../actions/admin-request";
import type { CollectorListProps } from "../interfaces/collector-list-props.interface";
import type { CollectorRecord } from "../interfaces/collector-record.interface";
import CollectorEditor from "./CollectorEditor";
import styles from "../admin.module.css";

export default function CollectorList({ collectors, onChanged }: CollectorListProps) {
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [error, setError] = useState("");
  async function change(collector: CollectorRecord, remove: boolean) {
    if (remove && !window.confirm(`Hapus data toko ${collector.name} dari Kasitronik?`)) return;
    setBusy(true);
    setError("");
    const result = await adminRequest(`/api/admin/collectors/${collector.id}`, remove ? "DELETE" : "PATCH",
      remove ? undefined : { active: !collector.active });
    if (result.ok) await onChanged();
    else setError(result.error);
    setBusy(false);
  }
  async function showAgain(collector: CollectorRecord) {
    setBusy(true);
    setError("");
    const result = await adminRequest(`/api/admin/collectors/${collector.id}`, "PATCH", { feedbackReset: true });
    if (result.ok) await onChanged();
    else setError(result.error);
    setBusy(false);
  }
  if (!collectors.length) return <p className={styles.muted}>Belum ada pengepul terdaftar.</p>;
  return (
    <>
      {error && <p className={styles.fieldError} role="alert">{error}</p>}
      <ul className={styles.list}>
        {collectors.map(c => (
          <li key={c.id} className={styles.row}>
            <div className={styles.rowMain}>
              <span className={c.active && !c.autoHidden ? styles.badge : styles.badgeWarn}>
                {!c.active ? "Nonaktif" : c.autoHidden ? "Disembunyikan otomatis" : "Aktif"}
              </span>
              <strong className={styles.rowTitle}>{c.name}</strong>
              <a className={styles.contact} href={`https://wa.me/${c.phone}`} target="_blank" rel="noopener noreferrer">{formatPhoneDisplay(c.phone)}</a>
              <span className={styles.muted}>{c.address || "Alamat belum diisi"}</span>
              <span className={styles.muted}>{c.pickup_available ? "Bisa jemput" : "Antar ke toko"}</span>
              {c.responseRate !== null && <span className={styles.muted}>{Math.round(c.responseRate * 100)}% membalas menurut laporan warga</span>}
            </div>
            {editingId === c.id ? (
              <CollectorEditor collector={c} onClose={() => setEditingId("")} onChanged={onChanged} />
            ) : (
              <div className={styles.rowActions}>
                {c.autoHidden && <button className={styles.primaryButton} disabled={busy} onClick={() => showAgain(c)}>Tampilkan lagi</button>}
                <button className={c.autoHidden ? styles.secondaryButton : styles.primaryButton} disabled={busy} onClick={() => change(c, false)}>{c.active ? "Nonaktifkan toko" : "Aktifkan toko"}</button>
                <button className={styles.secondaryButton} disabled={busy} onClick={() => setEditingId(c.id)}>Ubah data</button>
                <button className={styles.dangerButton} disabled={busy} onClick={() => change(c, true)}>Hapus toko</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
