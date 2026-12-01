# Checklist Kesiapan Implementasi hingga Siap Deploy — Kasitronik (Revisi 5)

Dokumen ini adalah panduan langkah demi langkah dari nol hingga aplikasi siap di-deploy ke produksi. Ikuti setiap item secara berurutan; jangan melompati bagian **Edge Case**, **Keamanan**, maupun **Validasi Lapangan**.

Acuan arsitektur: `docs/superpowers/specs/2026-11-30-collector-whatsapp-design.md` (Revisi 5) & `docs/superpowers/plans/2026-11-30-collector-whatsapp-plan.md`.

> **Verifikasi 1 Desember 2026.** Bagian database di bawah diuji pada PostgreSQL 18 lokal dengan schema Auth dan Storage uji. Di Supabase terhubung, bucket foto privat dan akses anonim ke pengepul sudah diperiksa. Migrasi rekomendasi masih harus dijalankan di proyek tersebut.

---

## 1. Persiapan Environment & Layanan Eksternal

- [x] **Dependensi terpasang dengan `pnpm`:** Jalankan `pnpm install --frozen-lockfile` (dilarang memakai `npm` atau `yarn`).
- [ ] **Salin `.env.example` ke `.env`** dan isi semua kunci aktif:
  - [ ] `NEXT_PUBLIC_SUPABASE_URL` (URL project Supabase)
  - [ ] `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Anon/Publishable key Supabase)
  - [ ] `SUPABASE_SECRET_KEY` (Service role key — **jangan pernah** diberi prefix `NEXT_PUBLIC_`)
  - [ ] `GEMINI_API_KEY` dan `GEMINI_MODEL` (misal `gemini-3.1-flash-lite`)
  - [ ] `GEOAPIFY_API_KEY` (server-only) dan `NEXT_PUBLIC_GEOAPIFY_MAPS_KEY` (dibatasi domain website di dashboard Geoapify)
  - [ ] `APP_BASE_URL` (`http://localhost:3000` di lokal, `https://domain-produksi` di produksi, tanpa trailing slash)
- [x] **Bucket Supabase Storage siap:** Bucket foto laporan tersedia dan hanya diakses lewat *signed URL* (bukan bucket publik terbuka jika menyimpan foto rumah/barang warga).
- [ ] **Akun Admin dikonfigurasi:** Di Supabase Dashboard > Authentication > Users > pilih akun admin > isi `App Metadata` dengan `{"role": "admin"}`.
- [ ] **Auth Provider dikonfigurasi:** Email/Password aktif (OTP/konfirmasi email berjalan), dan jika memakai Google OAuth, pastikan Redirect URL `/auth/callback` terdaftar di Supabase & Google Cloud Console.

---

## 2. Database, Migrasi, & Keamanan RLS

- [x] **Periksa migrasi lama (`202611240001_collectors.sql`):** Pastikan migrasi baru (`202611300001_collectors_recommend.sql`) memakai `ALTER TABLE public.collectors` (bukan `CREATE TABLE` ulang).
- [x] **Kolom & Constraint `public.collectors` sudah selaras:**
  - [x] Memakai kolom `name` yang sudah ada untuk nama toko/usaha (tidak membuat kolom duplikat `shop_name`).
  - [x] Menambahkan `address text`, `latitude double precision`, `longitude double precision`, dan `pickup_available boolean not null default true`.
  - [x] Mengubah default `active` menjadi `false` (`alter column active set default false`) agar pendaftar baru tidak langsung tampil sebelum diverifikasi admin.
  - [x] Mengubah `access_token_hash` menjadi nullable (`alter column access_token_hash drop not null`) agar pendaftaran sederhana tidak gagal constraint `NOT NULL`.
  - [x] Memverifikasi constraint lama `phone unique check (phone ~ '^628[0-9]{8,11}$')`, `paused` (default `false`), dan `notify_mode` (default `'instant'`) tidak bentrok saat insert baru.
- [x] **Tabel `public.whatsapp_clicks` tersedia:**
  - [x] Kolom: `id uuid primary key default gen_random_uuid()`, `submission_id uuid not null references item_submissions(id) on delete cascade`, `collector_id uuid not null references collectors(id) on delete cascade`, `created_at timestamptz not null default now()`.
- [x] **Keamanan RLS terkunci:**
  - [x] `revoke all on public.collectors from anon, authenticated;` tetap aktif — pembacaan daftar rekomendasi dan pendaftaran dilakukan hanya di **server (`service_role`)** agar nomor WA pengepul tidak bisa di-*scrape* lewat API publik Supabase.
  - [x] `alter table public.whatsapp_clicks enable row level security;` aktif (insert hanya lewat route server terautentikasi).
- [x] **Uji Insert Percobaan (Wajib sebelum Task 3):**
  - [x] Jalankan insert percobaan ke `public.collectors` hanya dengan kolom minimal (`name`, `phone`, `address`, `latitude`, `longitude`, `pickup_available`) dan pastikan berhasil dengan `active = false` tanpa error constraint `NOT NULL`.

---

## 3. Logika Domain Murni (`lib/collector/`)

- [x] **Normalisasi nomor WA (`normalizeIndonesianPhone`):**
  - [x] Menerima awalan `08...`, `+628...`, `628...`, dan `8...`.
  - [x] Membersihkan spasi, tanda hubung `-`, titik, dan tanda kurung sebelum validasi.
  - [x] Mengembalikan `null` jika bukan nomor seluler Indonesia valid atau panjang digit di luar 9–12 digit setelah `62`.
  - [x] Hasil keluaran cocok dengan regex constraint DB `^628[0-9]{8,11}$`.
- [x] **Perhitungan jarak & ranking (`distanceKm`, `rankCollectors`):**
  - [x] Konstanta `MAX_SEARCH_RADIUS_KM = 25` dan `RECOMMENDATION_MAX = 10` didefinisikan di `lib/collector/rules.ts`.
  - [x] Hanya menyertakan pengepul dengan `active === true` dan `distanceKm <= 25`.
  - [x] Diurutkan menaik berdasarkan jarak terdekat, dibatasi maksimal 10 hasil (tidak error atau memaksa 5 jika hasil hanya 0–3).
- [x] **Template & URL WhatsApp (`buildWhatsappOfferMessage`, `buildWhatsappUrl`):**
  - [x] Field opsional kosong (`brandModel`, `notes`, `instructions`, `weightKind === "unknown"`) disembunyikan sehingga tidak muncul baris kosong atau kata `undefined`.
  - [x] Link Google Maps valid (`https://maps.google.com/?q=<lat>,<lng>`) dan *signed URL* foto tercantum rapi.
  - [x] Seluruh teks bebas emoji dan karakter non-ASCII sesuai `AGENTS.md`.
  - [x] `encodeURIComponent(message)` dipakai dengan benar agar karakter `&`, `#`, `?`, `%`, dan baris baru tidak memotong pesan di `https://wa.me/<phone>?text=...`.

---

## 4. API Routes, Server Actions, & Error Handling

### A. Pendaftaran Pengepul (`/pengepul/daftar`)
- [x] Validasi semua input di server (nama toko 1–100 karakter, nomor WA valid, alamat terisi, koordinat valid `lat` `[-90, 90]` dan `lng` `[-180, 180]`, boolean `pickup_available`).
- [x] Server selalu memaksa `active: false` saat insert publik (mengabaikan field `active` jika dimanipulasi dari client).
- [x] **Edge case nomor duplikat:** Jika nomor WA sudah terdaftar (`23505` unique violation), tampilkan error ramah di bawah kolom nomor WA (*"Nomor WhatsApp ini sudah terdaftar."*), bukan error server mentah 500.
- [x] Error validasi per kolom tampil tepat di bawah kolomnya; hanya error jaringan/server yang tampil di level form.

### B. Submit Laporan & Halaman Rekomendasi (`/reports/new` -> `/reports/[id]/rekomendasi`)
- [ ] **AI Autofill fallback:** Jika Gemini API gagal, timeout, atau kuota habis, pengguna tetap dapat mengisi/mengedit form secara manual tanpa memblokir pengiriman laporan.
- [ ] **Geoapify fallback:** Jika pencarian alamat gagal atau izin GPS ditolak browser, pengguna tetap bisa menggeser pin secara manual di `MapPicker` dan mengetik alamat.
- [x] **Otorisasi halaman rekomendasi:** `/reports/[id]/rekomendasi` memverifikasi sesi login dan memastikan `submission` benar-benar milik pengguna tersebut (menolak akses laporan milik user lain).
- [x] ***Signed URL* dibuat saat render:** URL foto dibuat setiap kali halaman `/reports/[id]/rekomendasi` dirender di server (masa berlaku misal 7 hari), bukan disimpan statis saat submit.
- [x] **Edge case foto gagal dibuatkan signed URL:** Jika file foto hilang di Storage, halaman rekomendasi tetap tampil normal tanpa crash (pesan WA tetap terbentuk tanpa baris foto yang rusak).
- [x] **Data pengepul dibaca lewat `service_role`:** Query ke `collectors` (`active = true`) dijalankan di server menggunakan `SUPABASE_SECRET_KEY`.

### C. Pencatatan Klik WhatsApp (`POST /api/reports/[id]/whatsapp-click`)
- [x] **Otorisasi ketat di server (karena memakai `service_role`):**
  - [x] Cek sesi login (`supabase.auth.getUser()`), kembalikan `401` jika belum login.
  - [x] Cek `submission_id` ada dan `user_id === user.id`, kembalikan `403`/`404` jika bukan pemiliknya.
  - [x] Cek `collector_id` valid, ada di `collectors`, dan berstatus `active = true`, kembalikan `400`/`404` jika tidak valid.
- [ ] **Non-blocking di browser mobile / Safari iOS:**
  - [x] Tombol **Hubungi WhatsApp** adalah elemen `<a href={waUrl} target="_blank" rel="noopener noreferrer">` biasa.
  - [x] `onClick` memanggil `fetch('/api/reports/' + id + '/whatsapp-click', { method: 'POST', headers: ..., body: ..., keepalive: true })` secara paralel tanpa `await` sebelum buka tab.
  - [ ] Jika endpoint pencatatan gagal/offline, navigasi ke WhatsApp tetap berjalan normal.

### D. Dashboard Warga & Moderasi Admin
- [ ] `/dashboard`: warga bisa membuka kembali `/reports/[id]/rekomendasi` dari detail laporan, menandai status `completed` atau `cancelled`, tanpa komponen rating (`RatingForm` sudah dibersihkan).
- [ ] `/admin/pengepul`: mengecek `app_metadata.role === 'admin'` di server, menampilkan status `active` & `pickup_available`, serta tombol aktif/nonaktif dan edit/hapus data pengepul setelah verifikasi pemilik toko.

---

## 5. UI, Konten, & Kepatuhan `AGENTS.md` (HIG)

- [ ] **Feature-Based Clean Architecture:** Server actions di `actions/` (`"use server"`), tipe/interface terpisah di `interfaces/` (1 interface per file), komponen di `components/`, tidak ada query DB langsung di komponen UI.
- [ ] **Metadata tiap halaman:** Semua `page.tsx` mengekspor `metadata: Metadata` dengan `title` + `description` yang jelas (tanpa judul generik seperti "Create Next App").
- [x] **Favicon & Logo:** Tab browser memakai `app/icon.svg` / `public/logo.svg`, header & footer memakai komponen bersama dari `app/components/`.
- [ ] **Palet, Spacing, & Tipografi:** Hanya memakai token Kasitronik (`#faf9f7`, `#ffffff`, `#046645`, `#034d34`, `#e8f2e8`, `#1c2621`, `#59665d`, `#e1e7de`, `#a12d24`), skala spasi 4/8/12/16/24/32/48/64px, Flexbox, Geist Sans/Mono, modal `backdrop-blur`, min target sentuh `44x44px`.
- [ ] **Bebas emoji & Unicode non-ASCII:** Tidak ada emoji atau simbol khusus di UI maupun template WhatsApp (kecuali `©` di footer).
- [ ] **Tidak ada pseudo-alert statis:** Instruksi singkat di form/halaman rekomendasi (*"Alamat dikirim ke pengepul yang dihubungi"*, arahkan hubungi 2-3 pengepul terdekat dulu, *"Belum dibalas dalam 1 hari? Hubungi pengepul berikutnya."*, *"Barang kecil atau satuan disarankan diantar langsung ke toko."*) ditulis sebagai teks pengarah biasa/subjudul bersih, **bukan** kotak alert statis.
- [x] **Empty / Partial State jujur:** Jika pengepul terdekat di radius 25 km ada 0, tampilkan pesan jelas beserta tautan ajakan daftar ke `/pengepul/daftar`; jika ada 1–3, tampilkan apa adanya tanpa memaksa 5.
- [ ] **Slot `AdBanner` bersih:** Tidak menutupi tombol utama, punya label jelas, dan tidak merusak lebar kontainer di semua ukuran layar.
- [x] **Copy halaman utama selaras:** `WorkflowSection.tsx` menggambarkan alur Revisi 5 (lapor barang -> pilih pengepul terdekat -> hubungi via WhatsApp -> selesai).

---

## 6. Verifikasi Teknis & Build Lokal

- [x] `pnpm test` lulus 100% (0 fail, 0 skipped).
- [x] `pnpm lint` bersih tanpa error maupun warning.
- [x] `pnpm exec tsc --noEmit` bersih tanpa error TypeScript.
- [x] `pnpm build` berhasil tanpa error Next.js App Router (perhatikan `params` dan `searchParams` berupa `Promise` di Next.js 16).
- [ ] Cek responsivitas manual di browser pada lebar: **320px, 390px, 768px, 1024px, dan 1440px** (tidak ada *horizontal scroll*, tidak ada elemen tumpang tindih, tombol utama di ponsel lebar penuh).

---

## 7. Validasi Lapangan & Seeding Awal (Wajib Sebelum Demo/Sidang)

- [ ] **Seeding 8–10 pengepul nyata** di area target (misal Surabaya) melalui koordinasi langsung dan **persetujuan mereka sebelumnya** agar mereka mengenal nama "Kasitronik".
- [ ] Verifikasi dan aktifkan (`active = true`) data pengepul hasil seeding lewat `/admin/pengepul`.
- [ ] Uji coba pengiriman pesan template Kasitronik ke **2–3 pengepul nyata** dan catat respons mereka.
- [ ] Pastikan data uji tercatat di tabel `whatsapp_clicks` sebagai bukti metrik interaksi untuk laporan/sidang.

---

## 8. Checklist Deployment Produksi (GitHub Actions + CloudPanel + PM2)

- [ ] Seluruh GitHub Secrets terisi lengkap dan cocok dengan `.github/workflows/deploy.yml`:
  - [ ] `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`
  - [ ] `NEXT_PUBLIC_GEOAPIFY_MAPS_KEY`, `GEOAPIFY_API_KEY`
  - [ ] `GEMINI_API_KEY`, `GEMINI_MODEL`
  - [ ] `APP_BASE_URL` (URL HTTPS produksi)
  - [ ] `SSH_HOST`, `SSH_USERNAME`, `SSH_PASSWORD`, `SSH_PORT`, `TARGET_DIR`
- [ ] Migrasi `supabase/migrations/202611300001_collectors_recommend.sql` sudah dijalankan di **Supabase Production** (bukan hanya dev).
- [ ] Domain produksi sudah dimasukkan ke daftar allowed domains di Geoapify & Redirect URLs di Supabase Auth.
- [ ] Push ke branch `main` berhasil menjalankan workflow GitHub Actions hingga tahap `pm2 reload kasitronik --update-env`.
- [ ] **Smoke Test Produksi:** Buka URL produksi, pastikan halaman beranda termuat dengan HTTPS, coba daftar/login, cek peta Leaflet & Geoapify muncul, uji `/pengepul/daftar`, dan verifikasi tidak ada error 500 di log PM2 (`pm2 logs kasitronik`).
