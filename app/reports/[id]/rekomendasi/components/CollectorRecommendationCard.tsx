"use client";
import { useState } from "react";
import { feedbackOutcomes } from "@/lib/collector/feedback";
import type { RecommendationCardProps } from "../interfaces/recommendation-card-props.interface";
import FeedbackModal from "./FeedbackModal";
import styles from "../recommendations.module.css";
import reports from "../../../reports.module.css";

const oneDecimal = (value: number) => value.toLocaleString("id-ID", { maximumFractionDigits: 1 });

export default function CollectorRecommendationCard({ reportId, shop }: RecommendationCardProps) {
  const [contacted, setContacted] = useState(Boolean(shop.contactedAt));
  const [open, setOpen] = useState(false);
  const { stats, ownFeedback } = shop;

  function trackClick() {
    setContacted(true);
    void fetch(`/api/reports/${reportId}/whatsapp-click`, {
      method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collector_id: shop.id }),
    }).catch(() => {});
  }

  return <li className={styles.card}>
    <div className={styles.cardBody}>
      <span className={reports.badge}>{shop.pickupAvailable ? "Bisa jemput" : "Antar ke toko"}</span>
      <h2>{shop.name}</h2>
      <p>{oneDecimal(shop.distanceKm)} km dari lokasi Anda</p>
      {shop.address && <p>{shop.address}</p>}
      {stats && (stats.rating !== null || stats.responseRate !== null) && (
        <p className={styles.stats}>
          {stats.rating !== null && <span>Nilai {oneDecimal(stats.rating)}/5 dari {stats.reviewCount} transaksi</span>}
          {stats.responseRate !== null && <span>{Math.round(stats.responseRate * 100)}% membalas</span>}
        </p>
      )}
      {stats?.reviews.map(review => <blockquote key={review} className={styles.review}>{review}</blockquote>)}
      {ownFeedback && (
        <p className={styles.own}>
          Hasil Anda: {feedbackOutcomes[ownFeedback.outcome]}{ownFeedback.rating ? `, nilai ${ownFeedback.rating}/5` : ""}
        </p>
      )}
    </div>
    <div className={styles.actions}>
      <a className={reports.button} href={shop.waUrl} target="_blank" rel="noopener noreferrer" onClick={trackClick}>Hubungi WhatsApp</a>
      {contacted && (
        <button type="button" className={reports.secondaryButton} onClick={() => setOpen(true)}>
          {ownFeedback ? "Ubah hasil" : "Laporkan hasil"}
        </button>
      )}
    </div>
    {open && <FeedbackModal reportId={reportId} collectorId={shop.id} collectorName={shop.name} initial={ownFeedback} onClose={() => setOpen(false)} />}
  </li>;
}
