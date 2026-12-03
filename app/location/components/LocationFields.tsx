"use client";

import { useEffect, useRef, useState } from "react";
import type { LocationFieldsProps } from "../interfaces/location-fields-props.interface";
import type { Coordinates } from "../interfaces/coordinates.interface";
import { getDevicePosition } from "../device-position";
import AddressSearch from "./AddressSearch";
import MapPicker from "./MapPicker";
import styles from "../location.module.css";

export default function LocationFields({ value, onChange, disabled, signedIn }: LocationFieldsProps) {
  const [locating, setLocating] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const generation = useRef(0);
  const latest = useRef({ value, onChange, disabled });
  useEffect(() => { latest.current = { value, onChange, disabled }; }, [value, onChange, disabled]);
  useEffect(() => () => { generation.current++; }, []);

  function selectPoint(coordinates: Coordinates) {
    generation.current++;
    setLocating(false);
    onChange({ ...value, coordinates, confirmed: false });
  }
  async function locate() {
    const request = ++generation.current;
    setLocating(true); setError("");
    try {
      const { coordinates, accuracy } = await getDevicePosition();
      if (request !== generation.current) return;
      setLocating(false);
      if (latest.current.disabled) return;
      setMapOpen(true);
      latest.current.onChange({ ...latest.current.value, coordinates, confirmed: false });
      setMessage(`Lokasi ditemukan dengan perkiraan akurasi ${Math.round(accuracy)} meter. Periksa titik penjemputan.`);
    } catch (cause) {
      if (request !== generation.current) return;
      setLocating(false); setError(cause instanceof Error ? cause.message : "Lokasi tidak dapat diakses.");
    }
  }

  return <fieldset className={styles.section} disabled={disabled}>
    <legend>Lokasi penjemputan</legend>
    <AddressSearch disabled={disabled || !signedIn} onPick={result => {
      generation.current++; setLocating(false); setMapOpen(true); setError("");
      onChange({ ...value, coordinates: result.coordinates, address: result.label, confirmed: false });
      setMessage("Alamat dipilih. Periksa pin dan lengkapi nomor rumah.");
    }} />
    <div className={styles.actions}>
      <button type="button" className={styles.secondary} onClick={locate} disabled={locating}>{locating ? "Mencari lokasi..." : "Gunakan lokasi saya"}</button>
      {!mapOpen && <button type="button" className={styles.secondary} onClick={() => setMapOpen(true)}>Tampilkan peta</button>}
    </div>
    {mapOpen && <MapPicker coordinates={value.coordinates} disabled={disabled} onSelect={selectPoint} />}
    {value.coordinates && <p className={styles.coordinates}>Titik dipilih: {value.coordinates.latitude.toFixed(6)}, {value.coordinates.longitude.toFixed(6)}</p>}
    <label htmlFor="pickupAddress">Alamat lengkap</label>
    <p className={styles.coordinates}>Alamat ini akan disertakan dalam pesan WhatsApp ke pengepul yang Anda hubungi.</p>
    <textarea id="pickupAddress" value={value.address} minLength={5} maxLength={500} rows={2} required placeholder="Jalan, nomor rumah, kelurahan, kecamatan, kota" onChange={event => onChange({ ...value, address: event.target.value, confirmed: false })} />
    <label htmlFor="pickupInstructions">Patokan / instruksi (opsional)</label>
    <input id="pickupInstructions" value={value.instructions} maxLength={500} placeholder="Contoh: gerbang depan, pagar hijau" onChange={event => onChange({ ...value, instructions: event.target.value, confirmed: false })} />
    <label className={styles.confirm}><input type="checkbox" checked={value.confirmed} disabled={!value.coordinates} onChange={event => onChange({ ...value, confirmed: event.target.checked })} />Titik dan alamat sudah sesuai untuk penjemputan.</label>
    {error && <p className={styles.error} role="alert">{error}</p>}
    <p className={styles.status} role="status">{message}</p>
  </fieldset>;
}
