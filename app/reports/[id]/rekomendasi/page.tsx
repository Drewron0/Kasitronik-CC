import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import AdBanner from "@/app/components/AdBanner";
import { getRecommendations } from "./actions/get-recommendations.action";
import CollectorRecommendationCard from "./components/CollectorRecommendationCard";
import PriceReferenceNote from "./components/PriceReferenceNote";
import styles from "./recommendations.module.css";
import reports from "../../reports.module.css";

export const metadata: Metadata = { title: "Rekomendasi Pengepul", description: "Hubungi pengepul terdekat untuk menawarkan barang elektronik Anda.", robots: { index: false, follow: false } };

export default async function RecommendationsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await getRecommendations(id);
  return <div className={reports.page}>
    <Header />
    <main className={styles.main}>
      <h1>Rekomendasi pengepul</h1>
      {"unavailable" in result ? <p role="alert">Rekomendasi belum dapat dimuat. Muat ulang halaman untuk mencoba lagi.</p> : <>
        <p className={styles.summary}>{result.details.itemName} / {result.details.quantity} unit</p>
        {result.price && <PriceReferenceNote price={result.price} />}
        {result.missingLocation ? <p>Laporan ini belum memiliki titik lokasi untuk mencari pengepul.</p>
          : result.cards.length ? <>
            <p>Hubungi 2-3 pengepul terdekat dulu. Belum dibalas dalam 1 hari? Hubungi pengepul berikutnya.</p>
            <p>Barang kecil atau satuan disarankan diantar langsung ke toko.</p>
            <ol className={styles.list}>{result.cards.map(shop => <CollectorRecommendationCard key={shop.id} reportId={id} shop={shop} />)}</ol>
          </> : <div className={styles.empty}>
            <p>Belum ada pengepul terdaftar dalam radius 25 km dari lokasi barang Anda.</p>
            <Link className={reports.button} href="/pengepul/daftar">Daftarkan pengepul lokal</Link>
          </div>}
        <AdBanner />
      </>}
      <Link className={styles.back} href="/dashboard">
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5" />
          <path d="m12 19-7-7 7-7" />
        </svg>
        <span>Kembali ke dashboard</span>
      </Link>
    </main>
    <Footer showBackToTop={false} />
  </div>;
}
