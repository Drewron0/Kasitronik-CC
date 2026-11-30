# Kasitronik

Kasitronik adalah web untuk melaporkan barang elektronik bekas agar dapat ditinjau dan diproses untuk penjemputan. Warga dapat mengirim foto, detail barang, serta lokasi; admin meninjau laporan sebelum menentukan apakah laporan diterima atau ditolak.

## Tech Stack

| Bagian | Teknologi |
| --- | --- |
| Frontend dan backend web | Next.js 16, React 19, TypeScript |
| Tampilan | CSS Modules dan Geist |
| Autentikasi | Supabase Auth (email/password dan Google OAuth) |
| Database | Supabase PostgreSQL dengan Row Level Security (RLS) |
| Penyimpanan foto | Supabase Storage |
| AI saran barang | Google Gemini melalui `@google/genai` |
| Peta | Leaflet 1.9 dan Geoapify Maps/Address Autocomplete |
| Pengolahan foto | Sharp |
| Package manager | pnpm |
| Pemeriksaan kode | ESLint dan Node test runner |

## Fitur yang Sudah Selesai

### Akun dan keamanan

- Daftar dan masuk menggunakan email/password.
- Verifikasi email menggunakan kode OTP atau tautan konfirmasi.
- Masuk dengan Google OAuth setelah provider Google dikonfigurasi di Supabase.
- Pesan yang jelas untuk email yang telah terdaftar.
- Pengguna biasa hanya dapat membaca laporan miliknya sendiri dan membatalkan laporan yang masih pending.

### Laporan e-waste

- Upload satu foto JPEG atau PNG, maksimal 5 MB.
- Form kategori, nama, merek/tipe, kondisi, jumlah, berat, dan catatan.
- Saran detail barang dari foto menggunakan Gemini; pengguna tetap dapat mengubah seluruh saran.
- Validasi foto, ukuran, detail form, dan pembatasan percobaan AI.
- Foto dinormalisasi sebelum disimpan ke Storage.

### Lokasi penjemputan

- Pencarian alamat melalui Geoapify.
- Peta Leaflet dengan pin yang dapat dipilih atau digeser.
- Tombol lokasi perangkat jika pengguna mengizinkan akses lokasi.
- Alamat lengkap, patokan, dan konfirmasi titik sebelum laporan dikirim.

### Dashboard warga

- Riwayat laporan pribadi dengan filter dan pencarian.
- Status proses laporan.
- Detail laporan serta alasan penolakan jika laporan ditolak.
- Pembatalan laporan yang masih pending.


## Yang Belum Dibuat / Rencana Pengembangan

- Halaman rekomendasi pengepul terdekat (`<= 25 km`) beserta tombol WhatsApp autofill.
- Pencatatan klik kontak WhatsApp (`whatsapp_clicks`) untuk metrik interaksi.
- Pendaftaran pengepul mandiri (`/pengepul/daftar`) dengan aktivasi moderasi admin.
- Harga otomatis, rating pengepul, atau optimasi rute penjemputan (pengembangan lanjutan).


## Alur Pengepul

Pengepul tidak perlu akun login atau dashboard operasional. Mereka mendaftar satu kali lewat `/pengepul/daftar` (nama toko, nomor WhatsApp, lokasi, dan ketersediaan jemput) dengan status awal `active = false`. Admin memverifikasi nomor tersebut lalu mengaktifkannya di `/admin/pengepul`.

Setelah warga mengirim laporan di `/reports/new`, sistem menampilkan hingga 10 pengepul aktif terdekat dalam radius 25 km, lengkap dengan tombol **Hubungi WhatsApp** berisi pesan penawaran otomatis (detail barang, kondisi, link Google Maps, dan *signed URL* foto sementara).

### Persiapan

1. Jalankan seluruh migrasi di `supabase/migrations/` (termasuk `202611240001_collectors.sql` dan `202611300001_collectors_recommend.sql`) di SQL editor Supabase.
2. Isi variabel lingkungan pada `.env.example` (lokal di `.env`, produksi sebagai GitHub Secrets dengan nama yang sama).
3. Jadikan akun tim sebagai admin: di Supabase, Authentication > Users > pilih akun > App Metadata, isi `{"role": "admin"}`.

## Pembagian Tugas

### Nathan

- Melakukan deployment aplikasi.
- Mengembangkan dan mengurus antarmuka pengguna.

### Aaron

- Mengurus konfigurasi dan alur CI/CD.
- Mengembangkan dashboard pengguna.

### Jermy

- Menghubungkan aplikasi dengan Gemini API.
- Mengembangkan dan mengurus integrasi Supabase.
