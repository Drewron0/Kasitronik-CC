import Image from "next/image";
import Link from "next/link";
import styles from "./Header.module.css";

export default function BrandLink() {
  return (
    <Link href="/" className={styles.brand} aria-label="Kasitronik beranda">
      <Image
        src="/logo.svg"
        alt="Kasitronik"
        width={36}
        height={36}
        className={styles.brandLogo}
        priority
      />
      <span>Kasitronik</span>
    </Link>
  );
}
