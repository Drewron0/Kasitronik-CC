# Ulasan & Laporan Pengepul Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Warga melaporkan hasil kontak WhatsApp per pengepul; hasilnya menjadi ulasan, sinyal keaktifan, patokan harga, dan sembunyi otomatis.

**Architecture:** Tabel `collector_feedback` (service_role). Logika murni di `lib/collector/feedback.ts`; route `POST /api/reports/[id]/feedback`; halaman rekomendasi memuat statistik dan modal; admin melihat pengepul tersembunyi.

**Tech Stack:** Next.js 16 App Router, Supabase, node:test.

**Spec:** `docs/superpowers/specs/2026-12-03-collector-feedback-design.md`

## Global Constraints
- AGENTS.md: tanpa emoji, ASCII saja, modal dengan backdrop blur, error di bawah kolom, tombol kata kerja + objek, `pnpm`.
- Interface/type di file terpisah; logika di luar komponen UI.
- `FEEDBACK_NO_REPLY_HOURS = 24`, `FEEDBACK_WINDOW_DAYS = 30`, `HIDE_MIN_OWNERS = 3`, `LOW_RESPONSE_MIN = 2`, `LOW_RESPONSE_RATE = 0.5`, `PRICE_WINDOW_DAYS = 90`, `PRICE_MIN_SAMPLES = 3`, `REVIEW_MAX = 500`, `PUBLIC_REVIEWS = 2`.

## Review Focus
- Migrasi belum dijalankan: rekomendasi tetap tampil tanpa statistik (test di Task 3).
- Feedback tanpa klik WA atau laporan milik orang lain: 403/404 (test Task 2).
- `no_reply` < 24 jam setelah klik pertama: 409 (test Task 2).
- Satu warga melapor berkali-kali: dihitung satu warga per pengepul (test Task 1).
- Feedback sebelum `feedback_reset_at` tidak dihitung (test Task 1).

---

### Task 1: Migrasi + logika murni
**Files:** Create `supabase/migrations/202612030001_collector_feedback.sql`, `lib/collector/feedback.ts`, interfaces di `lib/collector/interfaces/`; Test `tests/collector-feedback.test.mjs`.
**Produces:** `validateFeedback(input) -> {ok, value}|{ok:false, field, error}`, `summarizeFeedback(rows, now, resetAt) -> CollectorFeedbackStats`, `orderRecommendations(cards, statsById)`, `priceReference(prices)`.
- [ ] Test: validasi (rating wajib utk deal, harga hanya deal, review <= 500), statistik (rata-rata, persen membalas, hidden per aturan, distinct owner, reset), urutan (jarang membalas turun, hidden dibuang), harga (null bila < 3, median).
- [ ] Implement, run `pnpm test`.

### Task 2: Route feedback
**Files:** Create `app/api/reports/[id]/feedback/route.ts`, `lib/collector/services/feedback.ts`; Test di file yang sama.
- [ ] Test service dengan store palsu: not_found, no_click (403), too_early (409), upsert, deal+complete.
- [ ] Implement; route memakai `getServerSession` seperti `whatsapp-click`.

### Task 3: Rekomendasi + UI
**Files:** Modify `get-recommendations.action.ts`, `CollectorRecommendationCard.tsx`, props interface, css; Create `FeedbackModal.tsx`, `PriceReference` di page.
- [ ] Test action: statistik, hidden dibuang, gagal-aman bila query feedback error.
- [ ] Implement UI; verifikasi di browser.

### Task 4: Admin
**Files:** Modify attention route/list/interfaces; Create `app/api/admin/collectors/[id]/feedback-reset` handling via PATCH body di route collectors yang ada.
- [ ] Implement daftar "Disembunyikan otomatis" + "Tampilkan lagi".

### Task 5: Dokumen bisnis, verifikasi, commit
- [ ] `docs/business-case.md`; lint, test, build; commit & push; jalankan migrasi di Supabase (oleh pemilik).
