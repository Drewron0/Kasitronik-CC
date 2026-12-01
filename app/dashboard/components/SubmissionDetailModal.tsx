"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  formatCategory,
  formatCondition,
  formatDate,
  formatWeight,
} from "../utils/formatters";
import StatusStepper from "./StatusStepper";
import ReceiptModal from "./ReceiptModal";
import CollectorPanel from "./CollectorPanel";
import Link from "next/link";
import { ownerRequest } from "../actions/owner-request";
import type { SubmissionDetailModalProps } from "../interfaces/submission-detail-modal-props.interface";
import ProblemReportModal from "./ProblemReportModal";
import styles from "../dashboard.module.css";

export default function SubmissionDetailModal({
  item,
  onClose,
  onRequestCancel,
  onCompleted,
}: SubmissionDetailModalProps) {
  const [isCompleting, setCompleting] = useState(false);
  const [error, setError] = useState("");
  const [failedPhotoId, setFailedPhotoId] = useState<string | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [problemFor, setProblemFor] = useState<string | null>(null);

  useEffect(() => {
    if (!item) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const isImgError = failedPhotoId === item.id;

  return (
    <>
      <div
        className={styles.modalBackdrop}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onClose();
          }
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-modal-title"
      >
        <div className={styles.modal}>
          <div className={styles.modalHeader}>
            <h2 id="detail-modal-title" className={styles.modalTitle}>
              Detail Laporan
            </h2>
            <button
              type="button"
              className={styles.closeButton}
              onClick={onClose}
              aria-label="Tutup modal"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <div className={styles.modalBody}>
            {/* Progress / Status Section */}
            <div className={styles.modalStepperSection}>
              <StatusStepper status={item.status} />
            </div>

            {item.collector && <CollectorPanel item={item} />}


            {/* Photo Preview if available */}
            {item.photo_url && !isImgError ? (
              <div className={styles.modalPhotoWrapper}>
                <Image
                  src={item.photo_url}
                  alt={item.item_name}
                  fill
                  className={styles.thumbnailImage}
                  sizes="(max-width: 640px) 100vw, 520px"
                  onError={() => setFailedPhotoId(item.id)}
                />
              </div>
            ) : null}

            {/* Key Specifications Grid */}
            <div className={styles.detailGrid}>
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Nama Barang</span>
                <span className={styles.detailValue}>{item.item_name}</span>
              </div>

              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Kategori</span>
                <span className={styles.detailValue}>{formatCategory(item.category)}</span>
              </div>

              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Kondisi Barang</span>
                <span className={styles.detailValue}>{formatCondition(item.condition)}</span>
              </div>

              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Jumlah & Estimasi Berat</span>
                <span className={styles.detailValue}>
                  {item.quantity} Unit - {formatWeight(item)}
                </span>
              </div>

              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Tanggal Dilaporkan</span>
                <span className={styles.detailValue}>{formatDate(item.created_at)}</span>
              </div>

              {item.brand_model ? (
                <div className={styles.detailItem}>
                  <span className={styles.detailLabel}>Merek / Tipe</span>
                  <span className={styles.detailValue}>{item.brand_model}</span>
                </div>
              ) : null}

              {item.pickup_address ? (
                <div className={styles.detailItem} style={{ gridColumn: "1 / -1" }}>
                  <span className={styles.detailLabel}>Lokasi Penjemputan</span>
                  <span className={styles.detailValue}>{item.pickup_address}</span>
                  {item.pickup_instructions ? (
                    <span style={{ fontSize: 13, color: "var(--muted)", marginTop: 2 }}>
                      Patokan: {item.pickup_instructions}
                    </span>
                  ) : null}
                </div>
              ) : null}

              {item.notes ? (
                <div className={styles.detailItem} style={{ gridColumn: "1 / -1" }}>
                  <span className={styles.detailLabel}>Catatan Tambahan</span>
                  <span className={styles.detailValue}>{item.notes}</span>
                </div>
              ) : null}
            </div>
          </div>

          <div className={styles.modalFooter}>
            <Link className={styles.primaryActionButton} href={`/reports/${item.id}/rekomendasi`}>Lihat rekomendasi pengepul</Link>
            {item.status !== "completed" && item.status !== "cancelled" && onCompleted && (
              <button type="button" className={styles.actionButton} disabled={isCompleting} onClick={async () => {
                setCompleting(true);
                const result = await ownerRequest(`/api/reports/${item.id}/complete`);
                if (result.success) onCompleted(item.id);
                else setError(result.error || "Gagal menyelesaikan laporan.");
                setCompleting(false);
              }}>{isCompleting ? "Menyimpan..." : "Tandai selesai"}</button>
            )}
            {error && <p role="alert" className={styles.errorBanner}>{error}</p>}
            {item.status === "completed" && item.collector ? (
              <button
                type="button"
                className={styles.actionButton}
                onClick={() => setShowReceipt(true)}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                  <polyline points="10 9 9 9 8 9" />
                </svg>
                <span>Bukti Serah Terima</span>
              </button>
            ) : null}

            {(item.status === "accepted" || item.status === "completed") && item.collector ? (
              <button type="button" className={styles.actionButton} onClick={() => setProblemFor(item.id)}>
                Laporkan masalah
              </button>
            ) : null}

            {item.status !== "completed" && item.status !== "cancelled" && onRequestCancel ? (
              <button
                type="button"
                className={`${styles.actionButton} ${styles.cancelButton}`}
                onClick={() => {
                  onClose();
                  onRequestCancel(item);
                }}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="15" y1="9" x2="9" y2="15" />
                  <line x1="9" y1="9" x2="15" y2="15" />
                </svg>
                <span>Batalkan Laporan</span>
              </button>
            ) : null}

            <button
              type="button"
              className={styles.actionButton}
              onClick={onClose}
            >
              Tutup
            </button>
          </div>
        </div>
      </div>

      <ProblemReportModal submissionId={problemFor} onClose={() => setProblemFor(null)} />

      {/* Render Receipt Modal */}
      {showReceipt && (
        <ReceiptModal item={item} onClose={() => setShowReceipt(false)} />
      )}
    </>
  );
}
