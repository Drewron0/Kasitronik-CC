# Alur Pengepul & Rekomendasi Terdekat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Warga mengirim laporan barang bekas (foto AI autofill + detail + lokasi), lalu langsung mendapatkan hingga 10 rekomendasi pengepul aktif terdekat dalam radius 25 km, lengkap dengan info layanan jemput dan tombol kontak yang membuka WhatsApp dengan pesan penawaran otomatis (berisi signed URL foto). Pengepul mendaftar lewat form sederhana (`active = false` secara default hingga diverifikasi admin), dan website menyediakan slot `AdBanner` sebagai placeholder monetisasi.

**Architecture:** Logika domain murni di `lib/collector/` (normalisasi nomor WA, perhitungan jarak Haversine, filter radius <= 25 km, pengurutan rekomendasi berdasarkan jarak terdekat, dan pembentuk template pesan + URL `wa.me`). Penyimpanan data memakai Supabase (`collectors` dan `item_submissions`). UI mengikuti Feature-Based Clean Architecture dengan server actions di `actions/` dan tipe/interface terpisah di `interfaces/`.

**Tech Stack:** Next.js 16 App Router, React 19, Supabase (`@supabase/supabase-js`), Leaflet (`MapPicker` yang sudah ada), tes `node --test` dengan `--experimental-strip-types`.

**Spec:** `docs/superpowers/specs/2026-11-30-collector-whatsapp-design.md` (Revisi 5)

## Global Constraints

- Baca panduan Next.js yang relevan di `node_modules/next/dist/docs/` sebelum menulis route, page, atau server action (perhatikan `params` dan `searchParams` adalah `Promise`).
- Gunakan `pnpm` saja. Tidak perlu dependensi berat baru untuk WhatsApp atau push notification.
- Satu interface/type per file di folder `interfaces/` milik fiturnya. Tidak ada definisi interface di file UI.
- Server action di folder `actions/` per fitur dengan `"use server"`. Tidak ada logika bisnis di komponen UI.
- UI mengikuti `AGENTS.md`: palet token (`#faf9f7`, `#ffffff`, `#046645`, `#e8f2e8`, `#1c2621`, `#59665d`, `#e1e7de`, `#a12d24`), tanpa emoji/unicode non-ASCII, Flexbox, target sentuh 44px, satu aksi utama per layar, error di bawah kolomnya, setiap `page.tsx` mengekspor `metadata` (`title` + `description`).
- Konstanta rekomendasi di `lib/collector/rules.ts`: `RECOMMENDATION_MAX = 10`, `MAX_SEARCH_RADIUS_KM = 25`.
- Teks UI dan template WhatsApp dalam Bahasa Indonesia.
- Setiap task diakhiri `pnpm test`, `pnpm lint`, dan `pnpm exec tsc --noEmit` yang bersih.

> **Pelaksanaan 1 Desember 2026.** Implementasi enam task dan pengujian lokal tersedia. Migrasi serta insert percobaan lulus di PostgreSQL lokal. Penerapan Supabase, QA dengan akun nyata, dan validasi lapangan menunggu akses atau partisipan.

---

### Task 1: Logika domain murni (Nomor WA, Haversine, Ranking Terdekat <= 25 km, & Template WhatsApp)

**Files:**
- Create: `lib/collector/rules.ts`, `lib/collector/phone.ts`, `lib/collector/geo.ts`, `lib/collector/recommend.ts`, `lib/collector/whatsapp.ts`
- Create: `lib/collector/interfaces/collector.interface.ts`, `recommended-collector.interface.ts`, `whatsapp-offer-input.interface.ts`
- Test: `tests/collector-recommend.test.mjs`

**Interfaces:**
- `normalizeIndonesianPhone(input: string): string | null` -> hasil `"62"` + 9-12 digit (menerima awalan `0`, `+62`, `62`, `8`).
- `distanceKm(a: Coordinates, b: Coordinates): number` -> rumus Haversine (`R = 6371`).
- `rankCollectors(collectors: Collector[], origin: Coordinates, options?: { limit?: number; maxRadiusKm?: number }): RecommendedCollector[]` -> filter `active === true` dan `distanceKm <= maxRadiusKm` (default `25`), urutkan dari jarak terdekat, ambil maksimal `limit` (default `10`).
- `buildWhatsappOfferMessage(input: WhatsappOfferInput): string` -> menyusun teks penawaran bersih dari `ItemDetails`, `PickupLocation`, nama toko pengepul, dan *signed URL* foto (menyembunyikan field opsional yang kosong dan berat `"unknown"`).
- `buildWhatsappUrl(phone62: string, message: string): string` -> mengembalikan `https://wa.me/${phone62}?text=${encodeURIComponent(message)}`.

- [ ] **Step 1: Write failing tests** di `tests/collector-recommend.test.mjs`:
  - Normalisasi nomor telepon beragam format Indonesia (`0812...`, `+62812...`, `62812...`, `812...`, invalid input).
  - Perhitungan jarak Haversine antar dua koordinat, filter radius `<= 25 km`, dan pengurutan rekomendasi murni dari jarak terdekat.
  - Pembentukan pesan WhatsApp: field opsional (`brandModel`, `notes`, `instructions`, `weightKind === "unknown"`) tidak memunculkan baris kosong/`undefined`; URL foto dan link Google Maps tercantum; teks bebas emoji/non-ASCII.
- [ ] **Step 2: Run** `pnpm test` dan pastikan gagal sebelum implementasi.
- [x] **Step 3: Implement** file domain murni di `lib/collector/`.
- [x] **Step 4: Run** `pnpm test && pnpm exec tsc --noEmit`. Expected: PASS.

---

### Task 2: Migrasi database (`ALTER TABLE collectors`, `pickup_available`, default `active = false`, & `whatsapp_clicks`)

**Files:**
- Create: `supabase/migrations/202611300001_collectors_recommend.sql`
- Test: `tests/migration-collectors.test.mjs`

**Interfaces:**
- Perluas tabel `public.collectors` yang sudah ada dari `202611240001_collectors.sql` menggunakan `ALTER TABLE`:
  - Gunakan kolom `name` yang sudah ada untuk nama toko/usaha (tidak menambah kolom duplikat `shop_name`).
  - Tambah kolom: `address text`, `latitude double precision`, `longitude double precision`, `pickup_available boolean not null default true`.
  - Ubah default `active` menjadi `false` (`alter column active set default false`) dan izinkan `access_token_hash` nullable (`alter column access_token_hash drop not null`) agar pendaftaran sederhana tanpa token tidak gagal (`paused` dan `notify_mode` sudah memiliki default).
- Buat tabel `public.whatsapp_clicks`: `id uuid primary key default gen_random_uuid()`, `submission_id uuid not null references item_submissions(id) on delete cascade`, `collector_id uuid not null references collectors(id) on delete cascade`, `created_at timestamptz not null default now()`.
- RLS:
  - `collectors`: pertahankan `revoke all on public.collectors from anon, authenticated;` — pembacaan daftar rekomendasi dan penulisan pendaftaran dilakukan lewat **server (`service_role`)** agar nomor WA pengepul tidak bisa di-*scrape* lewat API publik Supabase.
  - `whatsapp_clicks`: enable RLS, insert hanya lewat server setelah verifikasi sesi, kepemilikan `submission_id`, dan `collector_id` aktif.

- [ ] **Step 1: Write failing test** `tests/migration-collectors.test.mjs` untuk memverifikasi SQL migrasi memakai `alter table public.collectors` (bukan `create table` ulang), menambahkan `address`, `latitude`, `longitude`, `pickup_available`, `active set default false`, `access_token_hash drop not null`, dan membuat `whatsapp_clicks`.
- [x] **Step 2: Write migration** dalam satu blok `begin; ... commit;`.
- [ ] **Step 3: Apply migration** ke Supabase development dan jalankan **insert percobaan** dari server/SQL dengan kolom minimal pendaftaran sederhana (`name`, `phone`, `address`, `latitude`, `longitude`, `pickup_available`) untuk memastikan tidak ada kolom lama `not null` yang bentrok sebelum lanjut ke Task 3.
- [x] **Step 4: Run** `pnpm test`. Expected: PASS.

---

### Task 3: Pendaftaran Pengepul Sederhana (+ Jalur Ubah/Hapus)

**Files:**
- Create: `app/pengepul/daftar/page.tsx` (ekspor `metadata` dengan `title: "Daftar Pengepul"`)
- Create: `app/pengepul/daftar/actions/register-collector.action.ts`
- Create: `app/pengepul/daftar/components/CollectorRegisterForm.tsx`
- Create: `app/pengepul/daftar/interfaces/collector-register-result.interface.ts`
- Create: `app/pengepul/daftar/pengepul-daftar.module.css`
- Test: `tests/collector-register.test.mjs`

**Details:**
- Form super simpel khusus untuk pengepul yang kurang familiar dengan sistem rumit:
  1. **Nama Toko / Usaha** (`name` — disimpan langsung ke kolom `collectors.name`)
  2. **Nomor Telepon / WhatsApp** (`phone`, dinormalisasi via `normalizeIndonesianPhone`)
  3. **Lokasi Toko** (memakai ulang komponen `MapPicker` + input alamat)
  4. **Layanan Penjemputan** (checkbox: `Bersedia menjemput barang ke lokasi warga`, `pickup_available`)
- Validasi error muncul di bawah masing-masing kolom sesuai `AGENTS.md`.
- Data disimpan dengan `active = false`. Setelah berhasil submit, tampilkan konfirmasi bahwa pendaftaran diterima dan **sedang menunggu verifikasi singkat dari admin** via WhatsApp sebelum tampil di daftar warga.
- Nomor WhatsApp yang ditampilkan pada rekomendasi adalah nomor toko yang dipilih warga.
- *(Opsional jika waktu memungkinkan)*: Tambahkan `manage_token_hash` di Task 2 dan halaman `/pengepul/kelola/[token]` (dengan `robots: { index: false, follow: false }` dan `Referrer-Policy: no-referrer`) untuk ubah/hapus mandiri.

- [ ] **Step 1: Write failing tests** untuk validasi, normalisasi nomor, dan penyimpanan `active = false` + `pickup_available`.
- [x] **Step 2: Implement** server action, interface, dan komponen form dengan gaya visual Kasitronik (`page.module.css` / `login.module.css`).
- [x] **Step 3: Run** `pnpm test && pnpm lint && pnpm exec tsc --noEmit`. Expected: PASS.

---

### Task 4: Rekomendasi Pengepul Setelah Submit, Signed URL Foto, & Empty State Jujur

**Files:**
- Modify: `app/api/reports/route.ts` dan `app/reports/components/ReportForm.tsx` (setelah submit berhasil, arahkan ke halaman rekomendasi laporan)
- Create: `app/reports/[id]/rekomendasi/page.tsx` (ekspor `metadata` dengan `title: "Rekomendasi Pengepul"`)
- Create: `app/reports/[id]/rekomendasi/components/CollectorRecommendationList.tsx`, `CollectorRecommendationCard.tsx`
- Create: `app/reports/[id]/rekomendasi/interfaces/recommendation-card-props.interface.ts`
- Create: `app/reports/[id]/rekomendasi/actions/get-recommendations.action.ts`
- Create: `app/api/reports/[id]/whatsapp-click/route.ts`
- Test: `tests/recommendations-page.test.mjs`

**Details:**
- Saat warga submit laporan di `/reports/new`, warga diarahkan ke `/reports/[id]/rekomendasi`.
- **Signed URL dibuat saat halaman rekomendasi dirender** (`get-recommendations.action.ts` / server component), bukan disimpan permanen saat submit, sehingga jika warga membuka ulang dari `/dashboard` berminggu-minggu kemudian, tautan foto di pesan WA tetap hidup (berlaku misal 7 hari).
- Pembacaan data `collectors` dilakukan di server menggunakan `service_role` (hanya `active = true`, tidak mengekspos seluruh tabel ke `anon`).
- Di `/reports/new` pada kolom alamat, sertakan keterangan singkat bahwa alamat akan dikirim ke pengepul yang dihubungi.
- Halaman rekomendasi menampilkan ringkasan singkat barang + daftar pengepul aktif dalam radius 25 km hasil `rankCollectors` (maksimal 10).
- Sertakan teks pengarah singkat yang bersih (tanpa kotak peringatan statis) di halaman rekomendasi:
  - Arahkan untuk menghubungi 2-3 pengepul terdekat terlebih dahulu.
  - *"Belum dibalas dalam 1 hari? Hubungi pengepul berikutnya."*
  - *"Barang kecil atau satuan disarankan diantar langsung ke toko."*
- Setiap kartu pengepul menampilkan:
  - Nama toko pengepul
  - Alamat singkat toko
  - Jarak (contoh: `1,8 km dari lokasi Anda`) + label layanan (`Bisa jemput` / `Antar ke toko`)
  - Satu tombol aksi utama per kartu: `<a href={waUrl} target="_blank" rel="noopener noreferrer">` biasa (jangan `await` sebelum buka tab agar tidak diblokir Safari iOS/browser mobile), dengan `onClick` memicu `fetch('/api/reports/' + id + '/whatsapp-click', { method: 'POST', body: ..., keepalive: true })` secara paralel di latar belakang.
- Route `POST /api/reports/[id]/whatsapp-click` wajib memverifikasi sesi login (`auth.getUser()`), kepemilikan `submission_id` (`user_id === user.id`), serta memastikan `collector_id` terdaftar dan `active = true` sebelum melakukan insert dengan `service_role`.
- **Empty / Partial State Jujur:** Jika pengepul terdekat hanya ada 0-3 toko di radius 25 km, tampilkan jumlah yang ada apa adanya (tanpa memaksa 5), dan bila 0 tampilkan informasi belum ada pengepul terdaftar di radius 25 km beserta tombol ajakan mendaftarkan pengepul lokal (`/pengepul/daftar`).

- [ ] **Step 1: Write failing tests** untuk action rekomendasi (termasuk kasus 0, 2, dan >10 pengepul), pembuatan *signed URL*, dan pembentukan link `wa.me`.
- [x] **Step 2: Implement** alur redirect pasca-submit dan halaman rekomendasi (cek responsivitas 320px, 390px, 768px, 1024px, 1440px).
- [x] **Step 3: Run** `pnpm test && pnpm lint && pnpm exec tsc --noEmit`. Expected: PASS.

---

### Task 5: Dashboard Warga (Riwayat & Status Laporan)

**Files:**
- Modify: `app/dashboard/components/SubmissionDetailModal.tsx`, `StatusStepper.tsx`
- Modify: `app/dashboard/interfaces/submission-item.interface.ts`
- Remove: `app/dashboard/components/RatingForm.tsx`, `app/dashboard/actions/rate-collector.action.ts`, `app/dashboard/rating.ts` (bersihkan komponen/aksi rating yang tidak dipakai)
- Test: `tests/dashboard.test.mjs`

**Details:**
- Di dashboard warga, tambahkan tombol untuk melihat kembali halaman rekomendasi (`/reports/[id]/rekomendasi`) jika warga ingin menghubungi pengepul lain.
- Sederhanakan status laporan agar warga dapat menandai laporan sebagai **Selesai** (`completed`) atau **Batalkan** (`cancelled`), tanpa form rating.

- [x] **Step 1: Update tests** di `tests/dashboard.test.mjs` tanpa skenario rating.
- [x] **Step 2: Implement** pembaruan UI modal dan pembersihan kode rating di dashboard.
- [x] **Step 3: Run** `pnpm test && pnpm lint && pnpm exec tsc --noEmit`. Expected: PASS.

---

### Task 6: Moderasi Admin, Slot Iklan Placeholder, & Validasi Lapangan

**Files:**
- Modify: `app/admin/pengepul/page.tsx`, `app/admin/components/CollectorList.tsx`, `app/api/admin/collectors/route.ts`, `app/api/admin/collectors/[id]/route.ts`
- Modify: `app/components/WorkflowSection.tsx` (selaraskan copy langkah 02-03 dengan alur rekomendasi pengepul & WhatsApp) dan `.env.example` (bersihkan/tandai variabel lama VAPID/cron jika modul lama dihapus)
- Create: `app/components/AdBanner.tsx`, `app/components/AdBanner.module.css`
- Modify: `app/reports/[id]/rekomendasi/page.tsx` (penempatan slot iklan non-intrusif)
- Test: `tests/admin-routes.test.mjs`

**Details:**
- Sederhanakan halaman admin `/admin/pengepul` agar fokus pada daftar pengepul terdaftar (nama toko, nomor WA, lokasi, status `pickup_available`, status aktif/nonaktif) dan tombol toggle aktif/nonaktif (tanpa token link `/p/`, web push, maupun rating). Admin memakai halaman ini untuk memverifikasi pengepul baru (`active: false -> true`) setelah mengecek nomor WA-nya.
- Tambahkan komponen `AdBanner` sebagai placeholder bersih di bawah daftar rekomendasi pengepul sesuai `AGENTS.md`.
- **Validasi Lapangan (Non-Kode, Wajib sebelum Demo/Sidang):**
  - Seed secara manual 8-10 pengepul nyata di satu area target (misal Surabaya) **dengan persetujuan mereka sebelumnya** agar mereka mengenal nama "Kasitronik" dan tidak menganggap pesan pertama sebagai spam/penipuan.
  - Uji coba kirim pesan template Kasitronik ke 2-3 pengepul nyata dan catat respons mereka, ditambah data klik dari tabel `whatsapp_clicks`, sebagai bukti empiris untuk laporan/sidang.

- [x] **Step 1: Update admin tests** agar sesuai dengan skema pengepul terbaru (`pickup_available`, default `active = false`).
- [x] **Step 2: Implement** penyederhanaan admin dan komponen placeholder `AdBanner`.
- [x] **Step 3: Run** `pnpm test && pnpm lint && pnpm exec tsc --noEmit && pnpm build`. Expected: PASS.
