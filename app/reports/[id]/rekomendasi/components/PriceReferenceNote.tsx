import type { PriceReferenceProps } from "../interfaces/price-reference-props.interface";
import styles from "../recommendations.module.css";

const rupiah = (value: number) => "Rp " + value.toLocaleString("id-ID");

export default function PriceReferenceNote({ price }: PriceReferenceProps) {
  return <section className={styles.price} aria-labelledby="price-heading">
    <h2 id="price-heading">Harga deal barang sejenis</h2>
    <p className={styles.priceValue}>{rupiah(price.low)} - {rupiah(price.high)}</p>
    <p>Median {rupiah(price.median)} dari {price.count} transaksi warga dalam 90 hari terakhir.</p>
  </section>;
}
