import type { Metadata } from "next";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import CollectorRegisterForm from "./components/CollectorRegisterForm";
import auth from "@/app/login/login.module.css";
import styles from "./pengepul-daftar.module.css";

export const metadata: Metadata = {
  title: "Daftar Pengepul",
  description: "Daftarkan toko agar warga sekitar dapat menawarkan barang elektronik melalui WhatsApp.",
};

export default function CollectorRegistrationPage() {
  return (
    <div className={auth.page}>
      <Header />
      <main className={styles.content}>
        <div className={auth.introduction}>
          <h1>Pendaftaran <span>pengepul</span></h1>
          <p className={auth.description}>Setelah toko diverifikasi, warga dalam radius 25 km dapat menghubungi Anda melalui WhatsApp.</p>
        </div>
        <section className={styles.card} aria-label="Formulir pendaftaran toko">
          <CollectorRegisterForm />
        </section>
      </main>
      <Footer showBackToTop={false} />
    </div>
  );
}
