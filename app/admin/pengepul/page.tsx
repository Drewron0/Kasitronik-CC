import type { Metadata } from "next";
import { getServerSession } from "@/lib/auth/server-session";
import { isAdminUser } from "@/lib/auth/is-admin";
import { notFound, redirect } from "next/navigation";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import AdminView from "../components/AdminView";
import { listCollectors } from "../actions/list-collectors";
import { Suspense } from "react";
import styles from "../admin.module.css";

export const metadata: Metadata = {
  title: "Kelola Pengepul",
  description: "Verifikasi data toko dan kelola status pengepul yang direkomendasikan kepada warga.",
  robots: { index: false, follow: false },
};

async function Moderation() {
  const { user } = await getServerSession();
  if (!user) redirect("/login?redirectTo=/admin/pengepul");
  if (!isAdminUser(user)) notFound();
  return <AdminView initialCollectors={await listCollectors()} />;
}

export default function AdminCollectorsPage() {
  return (
    <div className={styles.page}>
      <Header />
      <main className={styles.main}>
        <h1 className={styles.title}>Kelola pengepul</h1>
        <Suspense fallback={<p>Memuat data toko...</p>}><Moderation /></Suspense>
      </main>
      <Footer showBackToTop={false} />
    </div>
  );
}
