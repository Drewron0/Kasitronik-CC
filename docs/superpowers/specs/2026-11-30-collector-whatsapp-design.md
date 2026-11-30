# Alur Pengepul & Rekomendasi Terdekat - Desain

Tanggal: 2026-11-30
Status: disetujui (revisi 5: verifikasi aktivasi admin, `pickup_available`, radius 25 km, signed URL foto, dan batas lingkup realistis)

## 1. Maksud dan alasan

Kasitronik menghubungkan warga yang ingin menjual/menyerahkan barang elektronik bekas dengan pengepul terdekat.
Sisi warga sudah tersedia (login, foto barang, AI autofill, pilih lokasi penjemputan, dan dashboard riwayat).

Pada rancangan sebelumnya, sistem direncanakan memakai grup WhatsApp otomatis (dengan monetisasi Gold VIP)
atau notifikasi web push + halaman kerja khusus pengepul. Namun, berdasarkan evaluasi pembimbing, banyak
pengepul yang masih terkendala literasi digital (*gaptek*) jika harus mempelajari alur aplikasi atau
dashboard yang rumit.

Oleh karena itu, alur disederhanakan menjadi:
- **Pengepul nol-aplikasi:** cukup mendaftarkan nama toko, lokasi, nomor WhatsApp, dan ketersediaan jemput satu kali ke database,
  lalu menerima penawaran langsung di WhatsApp mereka sehari-hari.
- **Verifikasi ringan sebelum tampil:** pengepul baru berstatus `active = false` (*pending*) dan diaktifkan oleh admin setelah mengecek nomor WhatsApp-nya untuk mencegah penyalahgunaan nomor orang lain.
- **Warga lebih terarah:** setelah mengisi form dan submit, warga langsung mendapat **rekomendasi hingga 10 pengepul terdekat** (dalam radius realistis 25 km) beserta informasi apakah toko bisa menjemput, lengkap dengan tombol kontak yang otomatis membuka WhatsApp berisi draf pesan penawaran dari data form.
- **Monetisasi iklan (placeholder):** tersedia slot `AdBanner` non-intrusif di website sebagai persiapan penempatan sponsor lokal atau iklan.

## 2. Tujuan, bukan-tujuan, anti-tujuan

**Tujuan**
- Warga login, mengambil foto barang (AI autofill untuk nama/kategori), memilih kondisi barang & lokasi, lalu submit laporan.
- Setelah submit, sistem menampilkan **hingga 10 pengepul aktif terdekat** dalam radius maksimal **25 km** yang diurutkan berdasarkan jarak dari titik penjemputan warga (serta menampilkan *empty state* yang jujur apabila hanya ada 0-3 pengepul di sekitar).
- Setiap kartu pengepul memiliki tombol **Hubungi WhatsApp** yang me-redirect ke `https://wa.me/<nomor>?text=<pesan>`
  dengan teks penawaran otomatis berdasarkan data form penjual (detail barang, kondisi, lokasi, dan *signed URL* foto yang memiliki masa berlaku).
- Pengepul dapat mendaftar secara mandiri melalui form sederhana (nama toko, lokasi di peta, nomor telepon/WA, opsi bisa jemput).
- Admin dapat meninjau, mengaktifkan/menonaktifkan, dan memperbarui/menghapus data pengepul di `/admin/pengepul`.
- Warga dapat melihat riwayat laporan dan menandai laporan selesai di dashboard.
- Tersedia slot iklan (`AdBanner`) yang bersih dan tidak mengganggu alur utama.

**Bukan tujuan / Pengembangan lanjutan (tahap ini)**
- Sistem rating, ulasan pengepul, atau tabel `collector_reports` ("nomor tidak aktif").
- Estimasi harga barang oleh AI (AI hanya membantu identifikasi nama/kategori dari foto; kondisi tetap diisi warga).
- Filter kategori barang per pengepul (pengepul tradisional umumnya menerima berbagai jenis elektronik selama ada nilai komponen/logamnya).
- Integrasi otomatis ke grup WhatsApp, bot WhatsApp tidak resmi (Baileys dsb.), WhatsApp Business API berbayar, atau verifikasi OTP otomatis.
- Rate limiting pendaftaran lanjutan dan mekanisme kepatuhan UU PDP otomatis (untuk versi awal, penghapusan data diproses via permintaan ke Admin).
- Sistem akun/login khusus pengepul, dashboard operasional pengepul (`/p`, `/j`), web push notification, PWA pengepul, maupun cron dispatch bertahap.
- Kode serah terima 4 angka, pencatatan harga transaksi wajib, atau integrasi AdSense/B2B aktif.
- *(Opsional jika waktu memungkinkan)*: Halaman kelola mandiri `/pengepul/kelola/[token]` dengan token ter-hash.

**Anti-tujuan (gagal walau "jalan")**
- Pengepul harus membuka link aplikasi yang rumit atau melakukan banyak klik hanya untuk melihat tawaran barang.
- Nomor asing yang didaftarkan tanpa izin langsung menerima chat dari warga sebelum dicek admin.
- Template pesan WhatsApp menampilkan data mentah yang membingungkan (seperti `undefined`, field kosong, atau kode internal).
- Iklan menutupi tombol utama atau merusak konsistensi tata letak HIG sesuai `AGENTS.md`.
- URL `wa.me` gagal terbuka karena nomor telepon tidak dinormalisasi ke format `62...` atau teks tidak di-encode.
- Foto rumah/barang warga tersebar lewat URL publik permanen tanpa batas waktu.

## 3. Batasan

- Next.js 16 (App Router) + Supabase, deploy ke VPS CloudPanel + PM2 lewat GitHub Actions.
- Aturan `AGENTS.md` berlaku penuh (palet token, tanpa emoji/unicode non-ASCII, Flexbox, satu aksi utama per layar,
  kesalahan tampil di bawah kolomnya, `pnpm` saja).
- Fitur `wa.me/?text=...` hanya mendukung teks (tidak bisa melampirkan file gambar secara langsung), sehingga foto
  barang disimpan di Supabase Storage dan disertakan sebagai **signed URL berkedaluwarsa** di dalam pesan teks WhatsApp.

## 4. Pendekatan yang dipilih

| Aspek | Pendekatan Lama | Pendekatan Baru (Revisi 5) |
|---|---|---|
| **Penerimaan tawaran pengepul** | Web push + link `/j/<token>` / Grup WA | Langsung di chat WhatsApp pribadi pengepul via `wa.me` |
| **Pendaftaran & Aktivasi** | Input admin + token rahasia / langsung aktif | Form daftar mandiri (`active = false` default), diaktifkan admin setelah cek nomor |
| **Pencocokan** | Cron dispatch 3 pengepul per gelombang | Rekomendasi langsung hingga 10 pengepul terdekat (radius <= 25 km) + info bisa jemput |
| **Privasi Foto** | URL publik permanen | *Signed URL* Supabase Storage dengan masa berlaku terbatas |
| **Pendapatan (Revenue)** | Gold VIP grup WA | Placeholder slot `AdBanner` untuk sponsor/iklan website |

## 5. Desain

### 5.1 Peran

- **Warga (penjual):** akun Supabase seperti sekarang (login, buat laporan, pilih pengepul dari rekomendasi, kelola status laporan).
- **Pengepul:** tidak perlu akun login untuk operasional; cukup mendaftarkan data toko ke database, menunggu aktivasi admin, dan berkomunikasi via WhatsApp. Jika ingin ubah/hapus data, dapat menghubungi admin via WA (atau via link kelola opsional).
- **Admin:** akun Supabase dengan `app_metadata.role = 'admin'` untuk verifikasi nomor WA pengepul baru, aktivasi/nonaktifkan toko, serta ubah/hapus data atas permintaan pemilik nomor lama.

### 5.2 Alur utama

1. **Pendaftaran Pengepul & Verifikasi Ringan:**
   Pengepul membuka halaman pendaftaran `/pengepul/daftar`, mengisi **Nama Toko**, **Nomor WhatsApp**, **Lokasi Toko**
   di peta (`MapPicker` + alamat teks), dan mencentang apakah **Bisa jemput ke lokasi** (`pickup_available`).
   Data disimpan ke tabel `collectors` dengan `active = false`. Admin mengecek nomor tersebut (misal lewat 1 pesan WA konfirmasi) lalu mengaktifkannya (`active = true`) di `/admin/pengepul`.
   *(Catatan lapangan: pada tahap awal, admin juga melakukan seeding manual 8-10 pengepul nyata di area target).*
2. **Pengajuan Barang oleh Warga:**
   Warga login, lalu di `/reports/new` mengambil/mengunggah foto barang, memakai AI autofill (untuk nama/kategori), melengkapi kondisi & detail barang
   (`category`, `itemName`, `brandModel`, `quantity`, `condition`, `weightKind`, `notes`) dan lokasi penjemputan
   (`address`, `instructions`, `coordinates`), lalu klik **Kirim laporan**.
3. **Penyimpanan & Pencarian Rekomendasi:**
   Server menyimpan laporan ke `item_submissions`. Saat halaman rekomendasi dirender (termasuk ketika dibuka ulang dari `/dashboard`), server membuat *signed URL* foto terbaru yang berlaku sementara (misal 7 hari) dan mencari **hingga 10 pengepul aktif terdekat** dalam radius `MAX_SEARCH_RADIUS_KM = 25` dari koordinat titik jemput warga menggunakan perhitungan jarak Haversine.
4. **Halaman Rekomendasi Pengepul:**
   Warga langsung diarahkan ke halaman hasil rekomendasi yang menampilkan daftar pengepul yang tersedia:
   - Jika ditemukan 1-10 pengepul: tampilkan kartu pengepul berisi nama toko, alamat singkat, jarak estimasi (km), badge layanan (`Bisa jemput` / `Antar ke toko`), dan tombol **Hubungi WhatsApp**.
   - Sertakan instruksi singkat non-intrusif (tanpa kotak peringatan statis agar sesuai `AGENTS.md`):
     - Arahkan warga menghubungi **2-3 pengepul terdekat terlebih dahulu** (mengingat alamat & pin Maps ikut terkirim di pesan).
     - *"Belum dibalas dalam 1 hari? Hubungi pengepul berikutnya."*
     - *"Barang kecil atau satuan disarankan diantar langsung ke toko."*
   - Jika hanya ada 0-3 pengepul di sekitar: tampilkan apa adanya secara jujur dengan *empty/partial state* yang membantu (misal informasi belum banyak pengepul terdaftar di area tersebut dan ajakan untuk mendaftarkan pengepul lokal).
5. **Redirect WhatsApp Autofill & Pencatatan Klik:**
   Tombol **Hubungi WhatsApp** dirender sebagai tautan `<a href={waUrl} target="_blank" rel="noopener noreferrer">` biasa agar tidak diblokir oleh browser mobile (seperti Safari iOS). Saat diklik, pencatatan ke tabel `whatsapp_clicks` (`submission_id`, `collector_id`, `created_at`) dikirim secara paralel di latar belakang (`fetch` dengan `keepalive: true`) tanpa menunda pembukaan WhatsApp.
   Teks pesan otomatis berisi sapaan ke nama toko pengepul, ringkasan barang (nama, merek jika ada, kategori, jumlah,
   kondisi, berat jika diisi, catatan jika ada), alamat + patokan + link Google Maps, serta *signed URL* foto barang.
6. **Dashboard Warga:**
   Di `/dashboard`, warga dapat melihat riwayat laporannya, membuka kembali halaman rekomendasi untuk menghubungi pengepul
   lain jika diperlukan, atau menandai laporan sebagai `completed` / `cancelled`.

### 5.3 Template Chat WhatsApp (Autofill)

Pesan disusun secara kondisional dari `ItemDetails` dan `PickupLocation` agar tidak ada baris kosong:

```text
Halo *<Nama Toko Pengepul>*, saya ingin menawarkan barang elektronik bekas melalui Kasitronik.

*Detail Barang:*
- Nama: <itemName> (<brandModel jika diisi>)
- Kategori: <label kategori>
- Jumlah: <quantity> unit
- Kondisi: <label kondisi>
- Berat: <hasil timbangan / perkiraan rentang, disembunyikan jika "unknown">
- Catatan: <notes, disembunyikan jika kosong>

*Lokasi Penjemputan:*
<address>
Patokan: <instructions, disembunyikan jika kosong>
Maps: https://maps.google.com/?q=<lat>,<lng>

*Foto Barang:*
<Signed URL foto barang>

Apakah berminat dan bersedia untuk dijemput? Terima kasih.
```

### 5.4 Formula Rekomendasi

- Jarak dihitung dari koordinat `PickupLocation` warga ke koordinat toko `collectors` dengan rumus Haversine (`R = 6371 km`).
- Hanya pengepul dengan `active = true` dan jarak `<= 25 km` (`MAX_SEARCH_RADIUS_KM = 25`) yang masuk daftar.
- Daftar diurutkan murni berdasarkan **jarak terdekat** (ascending), maksimal 10 pengepul (`RECOMMENDATION_MAX = 10`).

### 5.5 Data (Skema Database)

- `collectors` *(sudah ada di migrasi `202611240001_collectors.sql`, diperluas lewat `ALTER TABLE`)*:
  - `id` (uuid, PK)
  - `name` (text, wajib — memakai kolom `name` yang sudah ada sebagai nama toko/usaha, tanpa membuat kolom duplikat `shop_name`)
  - `phone` (text, wajib, dinormalisasi ke format `62...`, sesuai constraint `^628[0-9]{8,11}$`)
  - `address` (text, wajib pada alur baru)
  - `latitude` (double precision, wajib pada alur baru)
  - `longitude` (double precision, wajib pada alur baru)
  - `pickup_available` (boolean, default `true`)
  - `active` (boolean, diubah default-nya menjadi `false` — perlu diaktifkan admin setelah verifikasi nomor)
  - `access_token_hash` (dibuat nullable dengan `drop not null` agar pendaftaran sederhana tanpa token tidak gagal; kolom lama `paused` dan `notify_mode` sudah memiliki nilai default)
  - `created_at` (timestamptz)
  - *(Opsional jika fitur kelola mandiri dikerjakan)*: `manage_token_hash` (text, unique, nullable)
- `item_submissions`:
  - Mempertahankan kolom laporan warga yang sudah ada (`category`, `item_name`, `brand_model`, `quantity`, `condition`,
    `weight_kind`, `weight_kg`, `weight_min_kg`, `weight_max_kg`, `notes`, `photo_path`, `address`, `instructions`,
    `latitude`, `longitude`, `status`).
- `whatsapp_clicks`:
  - `id` (uuid, PK)
  - `submission_id` (uuid, FK ke `item_submissions.id`, not null)
  - `collector_id` (uuid, FK ke `collectors.id`, not null)
  - `created_at` (timestamptz, default `now()`)
- **Keamanan (RLS & Otorisasi Server):**
  - `collectors`: tutup akses baca/tulis langsung dari `anon` dan `authenticated` (`revoke all on public.collectors from anon, authenticated`). Pembacaan rekomendasi hanya dilakukan di **server menggunakan `service_role`**, sehingga nomor telepon pengepul tidak dapat di-*scrape* lewat API publik Supabase.
  - Pendaftaran pengepul (`insert` ke `collectors`) divalidasi lewat server action / route agar nomor telepon ternormalisasi, koordinat valid, dan `active` selalu dipaksa `false` saat insert publik.
  - Pencatatan klik WhatsApp (`POST /api/reports/[id]/whatsapp-click`): karena insert memakai `service_role`, route wajib memverifikasi **sesi login pengguna**, **kepemilikan `submission_id` oleh pengguna tersebut**, serta memastikan **`collector_id` ada dan berstatus `active = true`** sebelum menyimpan ke `whatsapp_clicks`.

### 5.6 Monetisasi Iklan (Placeholder)

- Penempatan slot iklan (`AdBanner`) dirancang sebagai komponen terpisah di bagian bawah daftar rekomendasi agar siap diisi sponsor lokal atau penyedia iklan di tahap lanjutan tanpa mengubah komponen inti form atau kartu pengepul.

## 6. Keputusan awal (bisa disesuaikan)

- Batas radius pencarian: `MAX_SEARCH_RADIUS_KM = 25` km; rekomendasi maksimal `RECOMMENDATION_MAX = 10` (tanpa memaksa minimal 5 jika area masih sepi).
- Nomor telepon divalidasi dan dinormalisasi ke format `62...` (menerima awalan `0`, `+62`, `62`, atau `8`).
- Foto barang menggunakan *signed URL* dari Supabase Storage dengan masa berlaku terbatas (misal `7 * 24 * 60 * 60` detik / 7 hari) agar tidak menjadi tautan publik permanen.
- Pengepul baru selalu berstatus `active = false` sampai admin mengaktifkannya di `/admin/pengepul`.
