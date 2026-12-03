# Email Pengingat "Laporkan Hasil" - Desain

Tanggal: 2026-12-03
Status: disetujui

## Maksud
Ulasan dan sembunyi otomatis (spec 2026-12-03-collector-feedback) hanya bernilai bila warga mengisi hasil.
Banyak warga tidak kembali ke situs setelah pindah ke WhatsApp. Satu email pengingat menaikkan jumlah hasil yang terisi.

## Aturan
- Kandidat: laporan belum `cancelled`, `feedback_reminded_at` kosong, punya klik WhatsApp dalam rentang
  [sekarang - 7 hari, sekarang - 24 jam], dan minimal satu pengepul yang diklik dalam rentang itu belum diberi hasil.
- Maksimal satu email per laporan, maksimal 50 email per jalan.
- Klaim dulu (`update ... where feedback_reminded_at is null`) lalu kirim; bila pengiriman gagal, klaim dilepas agar dicoba lagi.
- Pemilik tanpa email: klaim tetap (tidak dicoba lagi).

## Isi email
Subjek "Bagaimana hasil dengan pengepul?"; isi: nama barang, nama pengepul yang belum diisi, link
`{APP_BASE_URL}/reports/{id}/rekomendasi`, satu kalimat bahwa email ini hanya dikirim sekali untuk laporan ini.

## Teknis
- Migrasi `202612030002_feedback_reminders.sql`: `item_submissions.feedback_reminded_at timestamptz`.
- Logika: `lib/collector/feedback-reminder.ts` (pesan), `lib/collector/services/feedback-reminders.ts` (alur), store Supabase.
- `POST /api/cron/feedback-reminders` dengan header `x-cron-secret` = `CRON_SECRET`.
- Penjadwal: `.github/workflows/feedback-reminders.yml`, tiap jam, memakai secret `APP_BASE_URL` dan `CRON_SECRET`.

## Pendekatan yang ditimbang
| Pendekatan | Dipilih | Alasan |
|---|---|---|
| GitHub Actions terjadwal | Ya | Tanpa konfigurasi server; secret sudah ada; telat beberapa menit tidak masalah untuk H+1 |
| Cron CloudPanel | Tidak | Butuh akses dan konfigurasi server manual |
| Pengingat di dashboard saja | Tidak | Tidak menjangkau warga yang tidak kembali |
