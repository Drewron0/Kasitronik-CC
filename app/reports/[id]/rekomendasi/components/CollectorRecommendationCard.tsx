"use client";
import type { RecommendationCardProps } from "../interfaces/recommendation-card-props.interface";
import styles from "../recommendations.module.css";
import reports from "../../../reports.module.css";

export default function CollectorRecommendationCard({ reportId, shop }: RecommendationCardProps) {
  function trackClick() {
    void fetch(`/api/reports/${reportId}/whatsapp-click`, {
      method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collector_id: shop.id }),
    }).catch(() => {});
  }
  return <li className={styles.card}>
    <div>
      <span className={reports.badge}>{shop.pickupAvailable ? "Bisa jemput" : "Antar ke toko"}</span>
      <h2>{shop.name}</h2>
      <p>{shop.distanceKm.toLocaleString("id-ID", { maximumFractionDigits: 1 })} km dari lokasi Anda</p>
      {shop.address && <p>{shop.address}</p>}
    </div>
    <a className={reports.button} href={shop.waUrl} target="_blank" rel="noopener noreferrer" onClick={trackClick}>Hubungi WhatsApp</a>
  </li>;
}
