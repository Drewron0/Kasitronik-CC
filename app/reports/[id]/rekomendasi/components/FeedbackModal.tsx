"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { feedbackOutcomes, REVIEW_MAX } from "@/lib/collector/feedback";
import type { FeedbackOutcome } from "@/lib/collector/interfaces/feedback-outcome.type";
import type { FeedbackFormState } from "../interfaces/feedback-form-state.interface";
import type { FeedbackModalProps } from "../interfaces/feedback-modal-props.interface";
import styles from "../recommendations.module.css";
import reports from "../../../reports.module.css";

type FieldErrors = Partial<Record<"outcome" | "rating" | "review" | "price" | "form", string>>;

export default function FeedbackModal({ reportId, collectorId, collectorName, initial, onClose }: FeedbackModalProps) {
  const router = useRouter();
  const [form, setForm] = useState<FeedbackFormState>({
    outcome: initial?.outcome ?? "", rating: initial?.rating ?? null, review: initial?.review ?? "",
    price: initial?.priceIdr != null ? initial.priceIdr.toLocaleString("id-ID") : "", complete: true,
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const deal = form.outcome === "deal";
  const activeRating = hoverRating ?? form.rating ?? 0;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && !saving) onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [saving, onClose]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.outcome) return setErrors({ outcome: "Pilih hasil kontak dengan pengepul." });
    if (deal && !form.rating) return setErrors({ rating: "Beri nilai 1-5." });
    setSaving(true);
    setErrors({});
    try {
      const response = await fetch(`/api/reports/${reportId}/feedback`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collector_id: collectorId, ...form }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setErrors({ [body.field ?? "form"]: body.error ?? "Ulasan belum dapat disimpan. Coba lagi." });
        return;
      }
      onClose();
      router.refresh();
    } catch {
      setErrors({ form: "Koneksi terputus. Coba lagi." });
    } finally {
      setSaving(false);
    }
  }

  const set = <K extends keyof FeedbackFormState>(key: K, value: FeedbackFormState[K]) => setForm(prev => ({ ...prev, [key]: value }));

  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true" aria-labelledby="feedback-title"
      onClick={event => { if (event.target === event.currentTarget && !saving) onClose(); }}>
      <form className={styles.modal} onSubmit={submit} noValidate>
        <h2 id="feedback-title">Hasil dengan {collectorName}</h2>
        {errors.form && <p className={reports.error} role="alert">{errors.form}</p>}

        <fieldset className={styles.group} disabled={saving}>
          <legend>Bagaimana hasilnya?</legend>
          {(Object.keys(feedbackOutcomes) as FeedbackOutcome[]).map(outcome => (
            <label key={outcome} className={styles.choice}>
              <input type="radio" name="outcome" value={outcome} checked={form.outcome === outcome} onChange={() => set("outcome", outcome)} />
              {feedbackOutcomes[outcome]}
            </label>
          ))}
          {errors.outcome && <p className={styles.fieldError}>{errors.outcome}</p>}
        </fieldset>

        {deal && <>
          <fieldset className={styles.group} disabled={saving}>
            <legend>Nilai pengepul</legend>
            <div className={styles.rating} onMouseLeave={() => setHoverRating(null)}>
              {[1, 2, 3, 4, 5].map(value => {
                const active = value <= activeRating;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-label={`${value} bintang`}
                    aria-pressed={form.rating === value}
                    data-active={active}
                    onMouseEnter={() => setHoverRating(value)}
                    onClick={() => set("rating", value)}
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                  </button>
                );
              })}
            </div>
            {errors.rating && <p className={styles.fieldError}>{errors.rating}</p>}
          </fieldset>
          <label className={styles.field}>
            Harga yang disepakati (Rp, opsional)
            <input inputMode="numeric" value={form.price} placeholder="25.000" disabled={saving} onChange={event => set("price", event.target.value)} />
            {errors.price && <span className={styles.fieldError}>{errors.price}</span>}
          </label>
        </>}

        <label className={styles.field}>
          Ulasan (opsional)
          <textarea value={form.review} maxLength={REVIEW_MAX} rows={3} disabled={saving} onChange={event => set("review", event.target.value)} />
          {errors.review && <span className={styles.fieldError}>{errors.review}</span>}
        </label>

        {deal && (
          <label className={styles.choice}>
            <input type="checkbox" checked={form.complete} disabled={saving} onChange={event => set("complete", event.target.checked)} />
            Tandai laporan ini selesai
          </label>
        )}

        <div className={styles.modalActions}>
          <button type="button" className={reports.secondaryButton} onClick={onClose} disabled={saving}>Tutup</button>
          <button type="submit" className={reports.button} disabled={saving}>{saving ? "Menyimpan..." : "Kirim hasil"}</button>
        </div>
      </form>
    </div>
  );
}
