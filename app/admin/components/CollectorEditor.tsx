"use client";

import { useState, type FormEvent } from "react";
import { adminRequest } from "../actions/admin-request";
import type { CollectorEditorProps } from "../interfaces/collector-editor-props.interface";
import styles from "../admin.module.css";

const fields = { name: "Nama toko", phone: "Nomor WhatsApp", address: "Alamat toko", latitude: "Lintang", longitude: "Bujur" } as const;

export default function CollectorEditor({ collector, onClose, onChanged }: CollectorEditorProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string,string>>({});
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    setErrors({});
    const result = await adminRequest(`/api/admin/collectors/${collector.id}`, "PATCH", {
      ...Object.fromEntries(form), pickup_available: form.has("pickup_available")
    });
    if (!result.ok) {
      if (result.errors) setErrors(result.errors);
      else setError(result.error);
    } else {
      await onChanged();
      onClose();
    }
    setBusy(false);
  }
  return (
    <form className={styles.editor} onSubmit={save}>
      {Object.entries(fields).map(([key,label]) => (
        <label key={key} className={styles.field}>{label}
          <input defaultValue={collector[key as keyof typeof fields] ?? ""} name={key} required
            aria-invalid={!!errors[key]} inputMode={key === "phone" ? "tel" : key === "latitude" || key === "longitude" ? "decimal" : "text"} />
          {errors[key] && <span className={styles.fieldError}>{errors[key]}</span>}
        </label>
      ))}
      {errors.location && <span role="alert" className={styles.fieldError}>{errors.location}</span>}
      <label><input name="pickup_available" type="checkbox" defaultChecked={collector.pickup_available} /> Bersedia menjemput barang</label>
      {error && <p className={styles.fieldError} role="alert">{error}</p>}
      <div className={styles.rowActions}>
        <button className={styles.primaryButton} disabled={busy}>{busy ? "Menyimpan..." : "Simpan perubahan"}</button>
        <button className={styles.secondaryButton} type="button" disabled={busy} onClick={onClose}>Batal</button>
      </div>
    </form>
  );
}
