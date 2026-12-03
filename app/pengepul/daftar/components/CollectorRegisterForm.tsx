"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import AddressSearch from "@/app/location/components/AddressSearch";
import MapPicker from "@/app/location/components/MapPicker";
import { getDevicePosition } from "@/app/location/device-position";
import { isCoordinates } from "@/app/location/location";
import type { Coordinates } from "@/app/location/interfaces/coordinates.interface";
import { registerCollector } from "../actions/register-collector.action";
import type { CollectorRegisterResult } from "../interfaces/collector-register-result.interface";
import auth from "@/app/login/login.module.css";
import location from "@/app/location/location.module.css";
import styles from "../pengepul-daftar.module.css";

export default function CollectorRegisterForm() {
  const [result, setResult] = useState<CollectorRegisterResult>({});
  const [pending, setPending] = useState(false);
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState("");
  const [locateMessage, setLocateMessage] = useState("");
  const point = { latitude: Number(latitude), longitude: Number(longitude) };
  const coordinates = latitude && longitude && isCoordinates(point) ? point : null;
  const errors = result.errors ?? {};

  function setPoint(next: Coordinates) {
    setLatitude(String(next.latitude));
    setLongitude(String(next.longitude));
  }

  async function locate() {
    setLocating(true); setLocateError(""); setLocateMessage("");
    try {
      const found = await getDevicePosition();
      setPoint(found.coordinates);
      setLocateMessage(`Lokasi ditemukan dengan perkiraan akurasi ${Math.round(found.accuracy)} meter. Geser pin bila belum tepat di toko.`);
    } catch (cause) {
      setLocateError(cause instanceof Error ? cause.message : "Lokasi tidak dapat diakses.");
    } finally {
      setLocating(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    setPending(true);
    try {
      setResult(await registerCollector(form));
    } catch {
      setResult({ message: "Pendaftaran belum tersimpan. Periksa koneksi lalu coba kembali." });
    } finally {
      setPending(false);
    }
  }

  if (result.success) return <div role="status">
    <h2 className={auth.confirmTitle}>Pendaftaran diterima</h2>
    <p className={auth.confirmText}>Toko Anda sedang menunggu verifikasi admin melalui WhatsApp.</p>
  </div>;

  return <form onSubmit={submit} noValidate aria-busy={pending}>
    <fieldset disabled={pending} className={styles.fields}>
      <legend className={styles.heading}>Data toko</legend>
      <div className={auth.field}>
        <label htmlFor="name">Nama toko atau usaha</label>
        <input id="name" name="name" autoComplete="organization" maxLength={100} required aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "name-error" : undefined} />
        {errors.name && <p className={styles.error} id="name-error" role="alert">{errors.name}</p>}
      </div>
      <div className={auth.field}>
        <label htmlFor="phone">Nomor WhatsApp</label>
        <input id="phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" required aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? "phone-error" : undefined} />
        {errors.phone && <p className={styles.error} id="phone-error" role="alert">{errors.phone}</p>}
      </div>
      <div className={auth.field}>
        <label htmlFor="address">Alamat toko</label>
        <input id="address" name="address" autoComplete="street-address" maxLength={500} required value={address} onChange={event => setAddress(event.target.value)} aria-invalid={Boolean(errors.address)} aria-describedby={errors.address ? "address-error" : undefined} />
        {errors.address && <p className={styles.error} id="address-error" role="alert">{errors.address}</p>}
      </div>
      <div className={styles.location} role="group" aria-labelledby="map-label" aria-describedby={errors.location ? "map-error" : undefined}>
        <p id="map-label">Titik toko pada peta</p>
        <AddressSearch disabled={pending} onPick={found => {
          setPoint(found.coordinates);
          setLocateError("");
          setLocateMessage("Alamat dipilih. Periksa pin dan geser bila belum tepat di toko.");
          // Keep an address the owner already typed; it is usually more precise than the search label.
          if (!address.trim()) setAddress(found.label);
        }} />
        <button type="button" className={location.secondary} onClick={locate} disabled={pending || locating}>{locating ? "Mencari lokasi..." : "Gunakan lokasi saya"}</button>
        {locateError && <p className={styles.error} role="alert">{locateError}</p>}
        {locateMessage && <p className={location.status} role="status">{locateMessage}</p>}
        <MapPicker disabled={pending} coordinates={coordinates} onSelect={setPoint} />
        <details className={styles.manual}>
          <summary>Isi koordinat secara manual</summary>
          <div className={styles.coordinates}>
            <div className={auth.field}>
              <label htmlFor="latitude">Lintang</label>
              <input id="latitude" name="latitude" type="number" step="any" min="-90" max="90" value={latitude} onChange={event => setLatitude(event.target.value)} />
            </div>
            <div className={auth.field}>
              <label htmlFor="longitude">Bujur</label>
              <input id="longitude" name="longitude" type="number" step="any" min="-180" max="180" value={longitude} onChange={event => setLongitude(event.target.value)} />
            </div>
          </div>
        </details>
        {errors.location && <p className={styles.error} id="map-error" role="alert">{errors.location}</p>}
      </div>
      <label className={styles.check}>
        <input type="checkbox" name="pickup_available" defaultChecked />
        Bersedia menjemput barang ke lokasi warga
      </label>
      {errors.pickup_available && <p className={styles.error} role="alert">{errors.pickup_available}</p>}
      {result.message && <p className={styles.error} role="alert">{result.message}</p>}
      <button type="submit" className={auth.submitButton} disabled={pending}>{pending ? "Mengirim pendaftaran..." : "Daftarkan toko"}</button>
    </fieldset>
  </form>;
}
