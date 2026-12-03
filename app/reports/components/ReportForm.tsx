"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { ReportRequestError, requestSuggestions, submitReport } from "../actions/submit-report.action";
import { emptyDetails, MAX_IMAGE_BYTES, mergeSuggestion, parseSubmission } from "../item-details";
import type { ItemDetails } from "../interfaces/item-details.interface";
import ItemFields from "./ItemFields";
import LocationFields from "@/app/location/components/LocationFields";
import { emptyLocation, parsePickupLocation } from "@/app/location/location";
import type { PickupLocation } from "@/app/location/interfaces/pickup-location.interface";
import styles from "../reports.module.css";

export default function ReportForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const photoSeqRef = useRef(0);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [details, setDetails] = useState<ItemDetails>({ ...emptyDetails });
  const [location, setLocation] = useState<PickupLocation>({ ...emptyLocation });
  const [consent, setConsent] = useState(false);
  const [aiError, setAiError] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [suggested, setSuggested] = useState<string[]>([]);
  const [loading, setLoading] = useState<"suggest" | "submit" | null>(null);
  const [pending, setPending] = useState<FormData | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [savedId, setSavedId] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.replace("/login?redirectTo=/reports/new");
      } else {
        setSignedIn(true);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
      if (!session) {
        router.replace("/login?redirectTo=/reports/new");
      }
    });

    return () => subscription.unsubscribe();
  }, [router]);

  useEffect(() => {
    if (preview) return () => URL.revokeObjectURL(preview);
  }, [preview]);

  function showError(message: string) {
    setError(message);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function change(key: keyof ItemDetails, value: string) {
    setDetails(current => ({ ...current, [key]: value }));
    setSuggested(current => current.filter(field => field !== key && !(key.startsWith("weight") && field === "weightKind")));
    setConfirmed(false);
    setStatus("");
  }

  function clearDetails() {
    setDetails({ ...emptyDetails });
    setSuggested([]);
    setConfirmed(false);
    setStatus("Detail barang dikosongkan.");
  }

  // Callers check consent; the consent checkbox calls this right after ticking, before state updates.
  async function runDetect(targetPhoto: File, seq: number) {
    if (!signedIn) return;
    const form = new FormData();
    form.set("photo", targetPhoto);
    form.set("consent", "yes");
    setLoading("suggest");
    setAiError("");
    setStatus("");
    try {
      const result = await requestSuggestions(form);
      if (seq !== photoSeqRef.current) return;
      setDetails(current => {
        const next = mergeSuggestion(current, result);
        const changed = (Object.keys(next) as (keyof ItemDetails)[]).filter(key => next[key] !== current[key]);
        setSuggested(prev => [...new Set([...prev, ...changed])]);
        setStatus(
          changed.length
            ? "Detail barang diisi otomatis dari foto. Anda dapat mengubah atau menghapusnya."
            : "Detail tambahan belum terbaca. Anda bisa mengisi formulir secara manual."
        );
        return next;
      });
      setConfirmed(false);
    } catch (cause) {
      if (seq !== photoSeqRef.current) return;
      setAiError(cause instanceof Error && cause.name === "Error" ? cause.message : "AI tidak dapat dihubungi. Anda tetap bisa mengisi manual.");
    } finally {
      if (seq === photoSeqRef.current) setLoading(null);
    }
  }

  function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    const seq = ++photoSeqRef.current;
    setPhoto(null);
    setPreview("");
    setError("");
    setAiError("");
    setStatus("");
    setConfirmed(false);
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type) || !file.size || file.size > MAX_IMAGE_BYTES) {
      showError("Pilih foto JPEG atau PNG, maksimal 5 MB.");
      event.target.value = "";
      return;
    }
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
    if (consent) void runDetect(file, seq);
  }

  async function suggest() {
    if (!photo || !consent || !signedIn || loading) return;
    await runDetect(photo, ++photoSeqRef.current);
  }

  function changeConsent(checked: boolean) {
    setConsent(checked);
    // Ticking consent after choosing a photo starts detection without an extra click.
    if (checked && photo && !loading && suggested.length === 0) void runDetect(photo, ++photoSeqRef.current);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError("");
    setStatus("");
    if (!signedIn || !photo) {
      showError("Masuk dan pilih foto sebelum submit barang.");
      return;
    }
    let form = pending;
    if (!form) {
      form = new FormData();
      form.set("photo", photo);
      form.set("submissionId", crypto.randomUUID());
      for (const [key, value] of Object.entries(details)) form.set(key, value);
      form.set("confirmed", confirmed ? "yes" : "no");
      form.set("pickupLatitude", location.coordinates ? String(location.coordinates.latitude) : "");
      form.set("pickupLongitude", location.coordinates ? String(location.coordinates.longitude) : "");
      form.set("pickupAddress", location.address);
      form.set("pickupInstructions", location.instructions);
      form.set("locationConfirmed", location.confirmed ? "yes" : "no");
      try {
        parseSubmission(form);
        parsePickupLocation(form);
      } catch (cause) {
        showError((cause as Error).message);
        return;
      }
    }
    setPending(form);
    setLoading("submit");
    try {
      const id = await submitReport(form);
      setSavedId(id);
      router.replace(`/reports/${id}/rekomendasi`);
      setPending(null);
    } catch (cause) {
      if (cause instanceof ReportRequestError && cause.status < 500) setPending(null);
      showError(cause instanceof ReportRequestError ? cause.message : "Status kiriman belum dapat dipastikan. Coba kirim kembali dengan data yang sama.");
    } finally {
      setLoading(null);
    }
  }

  if (savedId) {
    return (
      <section className={styles.result} role="status">
        <h2>Laporan tersimpan</h2>
        <div className={styles.authLinks}>
          <Link href={`/reports/${savedId}/rekomendasi`} className={styles.button}>Lihat rekomendasi pengepul</Link>
        </div>
      </section>
    );
  }

  return (
    <form ref={formRef} className={styles.form} onSubmit={submit} aria-busy={Boolean(loading)}>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <fieldset disabled={Boolean(loading || pending)} className={styles.fields}>
        <div className={styles.uploadPanel}>
          <label htmlFor="photo">Foto barang</label>
          <div className={styles.preview}>
            {preview ? (
              <Image src={preview} alt="Pratinjau barang" fill unoptimized sizes="(max-width: 720px) 100vw, 480px" />
            ) : (
              <span>Pratinjau foto</span>
            )}
          </div>
          <input
            id="photo"
            type="file"
            accept="image/jpeg,image/png"
            onChange={selectPhoto}
            aria-describedby="photo-hint"
            required
          />
          <p id="photo-hint" className={styles.hint}>
            Satu jenis barang. JPEG/PNG, maksimal 5 MB dan 20 megapiksel.
          </p>
          <section className={styles.aiPanel} aria-labelledby="ai-title">
            <p id="ai-title" className={styles.aiTitle}>Deteksi otomatis AI</p>
            <label className={styles.consent}>
              <input type="checkbox" checked={consent} onChange={e => changeConsent(e.target.checked)} />
              <span>Saya setuju foto dikirim ke Google Gemini untuk mengisi detail otomatis.</span>
            </label>
            <div className={styles.authLinks}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={suggest}
                disabled={!photo || !consent || !signedIn}
              >
                {loading === "suggest" ? "Membaca foto..." : suggested.length > 0 ? "Deteksi ulang" : "Deteksi dari foto"}
              </button>
              {suggested.length > 0 && (
                <button type="button" className={styles.secondaryButton} onClick={clearDetails}>
                  Hapus isian AI
                </button>
              )}
            </div>
            {aiError && <p className={styles.aiError} role="alert">{aiError}</p>}
            <p className={styles.status} role="status">
              {loading === "suggest" ? "AI sedang membaca foto..." : status}
            </p>
          </section>
        </div>
        <ItemFields details={details} suggested={suggested} onChange={change} />
      </fieldset>
      <LocationFields
        value={location}
        onChange={next => {
          setLocation(next);
          setConfirmed(false);
        }}
        disabled={Boolean(loading || pending)}
        signedIn={signedIn === true}
      />
      <div className={styles.submitArea}>
        <label className={styles.consent}>
          <input
            type="checkbox"
            checked={confirmed}
            onChange={e => setConfirmed(e.target.checked)}
            disabled={Boolean(loading || pending)}
            required
          />
          <span>Saya sudah memeriksa detail dan kondisi barang yang akan dikirim.</span>
        </label>
        {signedIn === false ? (
          <div className={styles.authLinks}>
            <Link href="/login?redirectTo=/reports/new" className={styles.button}>
              Masuk untuk submit
            </Link>
            <Link href="/register">Daftar akun</Link>
          </div>
        ) : (
          <button
            className={styles.button}
            type="submit"
            disabled={Boolean(loading) || signedIn === null}
          >
            {signedIn === null
              ? "Memuat akun..."
              : loading === "submit"
              ? "Menyimpan barang..."
              : pending
              ? "Coba kirim kembali"
              : "Kirim laporan"}
          </button>
        )}
      </div>
      {pending && !loading && (
        <p className={styles.status}>
          Data dikunci sementara agar percobaan ulang memakai kiriman yang sama.
        </p>
      )}
      <p className={styles.status} role="status">
        {loading === "submit" ? "Foto dan detail sedang disimpan." : ""}
      </p>
    </form>
  );
}
