# Alur Pengepul & Rekomendasi Terdekat - Desain

Tanggal: 2026-11-30
Status: disetujui (revisi 4: rekomendasi pengepul terdekat tanpa rating + redirect WhatsApp autofill)

## 1. Maksud dan alasan

Kasitronik menghubungkan warga yang ingin menjual/menyerahkan barang elektronik bekas dengan pengepul terdekat.
Sisi warga sudah tersedia (login, foto barang, AI autofill, pilih lokasi penjemputan, dan dashboard riwayat).

Pada rancangan sebelumnya, sistem direncanakan memakai grup WhatsApp otomatis (dengan monetisasi Gold VIP)
atau notifikasi web push + halaman kerja khusus pengepul. Namun, berdasarkan evaluasi pembimbing, banyak
pengepul yang masih terkendala literasi digital (*gaptek*) jika harus mempelajari alur aplikasi atau
dashboard yang rumit.

Oleh karena itu, alur dirombak menjadi jauh lebih sederhana:
- **Pengepul super simpel:** cukup mendaftarkan nama toko, lokasi, dan nomor WhatsApp satu kali ke database,
  lalu menerima penawaran langsung di WhatsApp mereka sehari-hari.
- **Warga lebih terarah:** setelah mengisi form dan submit, warga langsung mendapat **5 hingga 10 rekomendasi
  pengepul terdekat** berdasarkan jarak lokasi, lengkap dengan tombol kontak yang otomatis membuka
  WhatsApp berisi draf pesan penawaran dari data form.
- **Monetisasi iklan:** pendapatan berasal dari penempatan iklan di website, bukan dari biaya langganan
  pengepul atau biaya per pesan WhatsApp.

## 2. Tujuan, bukan-tujuan, anti-tujuan

**Tujuan**
- Warga login, mengambil foto barang (AI autofill), melengkapi form & lokasi, lalu submit laporan.
- Setelah submit, sistem menampilkan **5 sampai 10 rekomendasi pengepul terdekat** yang diurutkan
  berdasarkan jarak dari titik penjemputan warga.
- Setiap kartu pengepul memiliki tombol **Hubungi via WhatsApp** yang me-redirect ke `https://wa.me/<nomor>?text=<pesan>`
  dengan teks penawaran otomatis berdasarkan data form penjual (detail barang, kondisi, lokasi, dan link foto).
- Pengepul dapat mendaftar secara mandiri melalui form sederhana (nama toko, lokasi di peta, nomor telepon/WA).
- Warga dapat melihat riwayat laporan dan menandai laporan selesai di dashboard.
- Tersedia slot iklan yang bersih dan tidak mengganggu alur utama sebagai sumber pendapatan website.

**Bukan tujuan (tahap ini)**
- Sistem rating atau ulasan pengepul.
- Integrasi otomatis ke grup WhatsApp, bot WhatsApp tidak resmi (Baileys dsb.), atau WhatsApp Business API berbayar.
- Sistem akun/login khusus pengepul, dashboard operasional pengepul (`/p`, `/j`), web push notification, PWA pengepul,
  maupun cron dispatch bertahap.
- Kode serah terima 4 angka dan pencatatan harga transaksi wajib oleh pengepul.
- Pembayaran di dalam aplikasi atau paket Gold VIP pengepul.

**Anti-tujuan (gagal walau "jalan")**
- Pengepul harus membuka link aplikasi yang rumit atau melakukan banyak klik hanya untuk melihat tawaran barang.
- Template pesan WhatsApp menampilkan data mentah yang membingungkan (seperti `undefined`, field kosong, atau kode internal).
- Iklan menutupi tombol utama atau merusak konsistensi tata letak HIG sesuai `AGENTS.md`.
- URL `wa.me` gagal terbuka karena nomor telepon tidak dinormalisasi ke format `62...` atau teks tidak di-encode.

## 3. Batasan

- Next.js 16 (App Router) + Supabase, deploy ke VPS CloudPanel + PM2 lewat GitHub Actions.
- Aturan `AGENTS.md` berlaku penuh (palet token, tanpa emoji/unicode non-ASCII, Flexbox, satu aksi utama per layar,
  kesalahan tampil di bawah kolomnya, `pnpm` saja).
- Fitur `wa.me/?text=...` hanya mendukung teks (tidak bisa melampirkan file gambar secara langsung), sehingga foto
  barang wajib diunggah ke storage dan disertakan sebagai **tautan URL publik** di dalam pesan teks WhatsApp.

## 4. Pendekatan yang dipilih

| Aspek | Pendekatan Lama | Pendekatan Baru (Dipilih) |
|---|---|---|
| **Penerimaan tawaran pengepul** | Web push + link `/j/<token>` / Grup WA | Langsung di chat WhatsApp pribadi pengepul via `wa.me` |
| **Pendaftaran pengepul** | Input admin + token rahasia + atur radius | Form daftar mandiri: nama toko, lokasi, nomor WA |
| **Pencocokan** | Cron dispatch 3 pengepul per gelombang | Rekomendasi langsung Top 5-10 pengepul terdekat setelah submit |
| **Pendapatan (Revenue)** | Gold VIP grup WA | Iklan di website |

## 5. Desain

### 5.1 Peran

- **Warga (penjual):** akun Supabase seperti sekarang (login, buat laporan, pilih pengepul dari rekomendasi, kelola status laporan).
- **Pengepul:** tidak perlu akun login untuk operasional; cukup mendaftarkan data toko ke database dan berkomunikasi via WhatsApp.
- **Admin:** akun Supabase dengan `app_metadata.role = 'admin'` untuk moderasi (mengaktifkan/menonaktifkan pengepul jika ada data tidak valid).

### 5.2 Alur utama

1. **Pendaftaran Pengepul (Sekali di awal):**
   Pengepul membuka halaman pendaftaran pengepul, mengisi **Nama Toko**, **Nomor WhatsApp**, dan memilih **Lokasi Toko**
   di peta (`MapPicker` + alamat teks). Data disimpan ke tabel `collectors`.
2. **Pengajuan Barang oleh Warga:**
   Warga login, lalu di `/reports/new` mengambil/mengunggah foto barang, memakai AI autofill, melengkapi detail barang
   (`category`, `itemName`, `brandModel`, `quantity`, `condition`, `weightKind`, `notes`) dan lokasi penjemputan
   (`address`, `instructions`, `coordinates`), lalu klik **Kirim laporan**.
3. **Penyimpanan & Pencarian Rekomendasi:**
   Server menyimpan laporan ke `item_submissions` (termasuk URL foto yang dapat diakses) dan mencari **5 sampai 10 pengepul
   aktif terdekat** dari koordinat titik jemput warga menggunakan perhitungan jarak Haversine.
4. **Halaman Rekomendasi Pengepul:**
   Warga langsung diarahkan ke halaman hasil rekomendasi yang menampilkan daftar Top 5-10 pengepul:
   - Nama toko pengepul
   - Alamat singkat toko
   - Jarak estimasi (km) dari lokasi penjemputan
   - Tombol **Hubungi WhatsApp** di setiap kartu pengepul
5. **Redirect WhatsApp Autofill:**
   Saat warga menekan tombol **Hubungi WhatsApp**, browser membuka `https://wa.me/<nomor_62>?text=<encoded_message>`.
   Teks pesan otomatis berisi sapaan ke nama toko pengepul, ringkasan barang (nama, merek jika ada, kategori, jumlah,
   kondisi, berat jika diisi, catatan jika ada), alamat + patokan + link Google Maps, serta URL foto barang.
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
<URL publik foto barang>

Apakah berminat dan bersedia untuk dijemput? Terima kasih.
```

### 5.4 Formula Rekomendasi (Top 5-10)

- Jarak dihitung dari koordinat `PickupLocation` warga ke koordinat toko `collectors` dengan rumus Haversine (`R = 6371 km`).
- Daftar diurutkan murni berdasarkan **jarak terdekat** (ascending).
- Jumlah yang ditampilkan dibatasi antara **5 hingga 10 pengepul** terdekat yang berstatus `active = true`.

### 5.5 Data (Skema Database)

- `collectors`:
  - `id` (uuid, PK)
  - `shop_name` (text, wajib)
  - `phone` (text, wajib, dinormalisasi ke format `62...`)
  - `address` (text, wajib)
  - `latitude` (double precision, wajib)
  - `longitude` (double precision, wajib)
  - `active` (boolean, default `true`)
  - `created_at` (timestamptz)
- `item_submissions`:
  - Mempertahankan kolom laporan warga yang sudah ada (`category`, `item_name`, `brand_model`, `quantity`, `condition`,
    `weight_kind`, `weight_kg`, `weight_min_kg`, `weight_max_kg`, `notes`, `photo_path`, `address`, `instructions`,
    `latitude`, `longitude`, `status`).
- **Keamanan (RLS):**
  - Pendaftaran pengepul (`insert` ke `collectors`) divalidasi lewat server action / route agar nomor telepon ternormalisasi
    dan koordinat valid.
  - Pembacaan rekomendasi pengepul hanya mengekspos `id`, `shop_name`, `phone`, `address`, `latitude`, `longitude` untuk
    pengepul dengan `active = true`.

### 5.6 Monetisasi Iklan

- Penempatan slot iklan (misalnya banner horizontal di bagian bawah daftar rekomendasi atau di halaman informasi)
  dirancang menggunakan komponen terpisah agar mudah diisi penyedia iklan (seperti Google AdSense atau sponsor lokal)
  tanpa mengubah komponen inti form atau kartu pengepul.

## 6. Keputusan awal (bisa disesuaikan)

- Jumlah rekomendasi default: **5 atau 10** (konstanta `RECOMMENDATION_LIMIT = 10`, atau tampilkan 5 teratas dengan opsi
  "Tampilkan 5 lainnya" jika ada).
- Nomor telepon divalidasi dan dinormalisasi ke format `62...` (menerima awalan `0`, `+62`, `62`, atau `8`).
- Foto barang menggunakan signed URL atau public URL dari Supabase Storage agar dapat dibuka langsung oleh pengepul dari chat WA.
- Pengepul yang baru mendaftar langsung berstatus `active = true` agar langsung dapat ditemukan warga, dengan kontrol
  nonaktifkan oleh admin di `/admin/pengepul` jika ditemukan data fiktif.
