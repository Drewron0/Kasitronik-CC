"use client";

import { useEffect, useState } from "react";
import type { AddressSearchProps } from "../interfaces/address-search-props.interface";
import type { AddressResult } from "../interfaces/address-result.interface";
import { addressSearch } from "../actions/search-address";
import styles from "../location.module.css";

export default function AddressSearch({ disabled, onPick }: AddressSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AddressResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (disabled || query.trim().length < 3) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true); setError(""); setMessage("");
      try {
        const found = await addressSearch.searchAddress(query.trim(), controller.signal);
        if (!controller.signal.aborted) { setResults(found); setMessage(found.length ? "Pilih alamat dari hasil pencarian." : "Alamat belum ditemukan. Coba nama jalan atau pilih titik di peta."); }
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Pencarian gagal.");
      } finally { if (!controller.signal.aborted) setSearching(false); }
    }, 600);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, disabled]);

  function reset(next = "") { setQuery(next); setResults([]); setSearching(false); setMessage(""); setError(""); }

  return <div className={styles.search}>
    <label htmlFor="addressSearch">Cari jalan atau tempat</label>
    <input id="addressSearch" value={query} maxLength={200} autoComplete="off" placeholder="Contoh: nama jalan, kecamatan, kota" disabled={disabled}
      onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); if (event.key === "Escape") reset(); }}
      onChange={event => reset(event.target.value)} />
    {results.length > 0 && <ul className={styles.results} aria-label="Hasil pencarian alamat">
      {results.map((result, index) => <li key={`${result.label}-${index}`}><button type="button" onClick={() => { reset(); onPick(result); }}>{result.label}</button></li>)}
    </ul>}
    {error && <p className={styles.error} role="alert">{error}</p>}
    <p className={styles.status} role="status">{searching ? "Mencari alamat..." : message}</p>
    <a className={styles.attribution} href="https://www.geoapify.com/" target="_blank" rel="noreferrer">Powered by Geoapify</a>
  </div>;
}
