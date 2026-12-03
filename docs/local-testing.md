# Pengujian Lokal dengan Supabase Lokal

Seluruh alur Kasitronik bisa diuji tanpa menyentuh Supabase production dan tanpa akun sungguhan.

## Menyalakan

1. Jalankan Docker Desktop.
2. `pnpm dlx supabase@3.5.0 start` - menjalankan Postgres, Auth, Storage, dan Mailpit di `localhost`,
   menerapkan semua migrasi di `supabase/migrations/`, lalu mengisi `supabase/seed.sql`.
3. Buat `.env.local` (tidak di-commit) dari keluaran `pnpm dlx supabase@3.5.0 status -o env`:

   ```
   NEXT_PUBLIC_SUPABASE_URL=<API_URL>
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<PUBLISHABLE_KEY>
   SUPABASE_SECRET_KEY=<SECRET_KEY>
   APP_BASE_URL=http://localhost:3000
   ```

   `.env.local` menimpa `.env`, jadi aplikasi lokal tidak lagi memakai database production.
4. `pnpm dev`, buka `http://localhost:3000`.
5. Hapus `.env.local` (atau ganti namanya) untuk kembali ke database production.

Untuk menguji email (pengingat "Laporkan hasil"), tambahkan juga ke `.env.local`:

```
SMTP_HOST=127.0.0.1
SMTP_PORT=54325
SMTP_USER=local
SMTP_PASS=local
EMAIL_FROM=Kasitronik Lokal <noreply@kasitronik.local>
CRON_SECRET=<string acak>
```

Email tidak keluar dari komputer; semuanya tertangkap di Mailpit `http://127.0.0.1:54324`.
Jalankan pengingat secara manual (PowerShell):

```
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/cron/feedback-reminders -Headers @{ "x-cron-secret" = "<CRON_SECRET>" }
```

Pengingat hanya dikirim untuk klik WhatsApp berumur 24 jam - 7 hari yang belum diisi hasilnya, sekali per laporan.

Reset data ke kondisi awal: `pnpm dlx supabase@3.5.0 db reset`. Matikan: `pnpm dlx supabase@3.5.0 stop`.

## Akun dan email

- Daftar akun seperti biasa di `/register`. Kode OTP verifikasi email masuk ke Mailpit:
  `http://127.0.0.1:54324`.
- Akun uji yang dipakai saat pengembangan (hanya ada di database lokal):
  - Email `qa.warga@example.test`, kata sandi `Kasitronik-Lokal-2026`.
- Jadikan admin (untuk `/admin/pengepul`) lewat Studio `http://127.0.0.1:54323` -> SQL editor:

  ```sql
  update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}' where email = 'qa.warga@example.test';
  ```

  Lalu keluar dan masuk lagi agar sesi membawa peran baru.
- Login Google tidak tersedia di mode lokal.

## Data contoh (`supabase/seed.sql`)

Pengepul fiktif di sekitar Surabaya (pilih titik lokasi laporan di Surabaya agar mereka muncul):

| Pengepul | Kondisi yang diuji |
|---|---|
| Lapak Jaya Elektronik | 2 deal, nilai 4,5, ulasan tampil |
| Rongsok Makmur | 1 menolak + 1 deal, "Antar ke toko" |
| Pengepul Sentosa | 2 warga tidak dibalas -> jarang membalas, turun ke bawah |
| Toko Besi Abadi | 3 warga melapor -> disembunyikan otomatis, muncul di admin |
| Lapak Baru Menunggu Verifikasi | belum aktif -> tidak tampil |

Tiga harga deal untuk kategori "TV & Monitor" kondisi "Mati total" memunculkan patokan harga
(Rp 15.000 - Rp 40.000, median Rp 25.000).
