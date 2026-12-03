# Ulasan & Laporan Pengepul - Desain

Tanggal: 2026-12-03
Status: disetujui

## 1. Maksud

Alur WhatsApp langsung (spec 2026-11-30) berhenti di tombol "Hubungi WhatsApp". Akibatnya:
direktori pengepul membusuk (nomor mati, toko tutup, tidak membalas) tanpa ada yang tahu, warga
tidak punya sinyal kepercayaan untuk memilih pengepul, tidak ada data apakah transaksi terjadi,
dan warga tidak punya patokan harga.

Fitur ini menutup lingkaran: setelah menghubungi pengepul, warga melaporkan hasilnya. Hasil itu
dipakai untuk (a) ulasan dan rating, (b) menurunkan atau menyembunyikan pengepul yang tidak aktif,
(c) patokan harga dari transaksi nyata, dan (d) metrik keberhasilan produk.

## 2. Tujuan, bukan-tujuan, anti-tujuan

**Tujuan**
- Warga yang sudah mengklik WhatsApp pengepul dari laporannya sendiri dapat mengisi hasil:
  `deal` (rating 1-5 wajib, ulasan opsional, harga opsional), `refused`, `no_reply`
  (baru boleh 24 jam setelah klik pertama), `invalid_number`.
- Satu feedback per pasangan (laporan, pengepul); boleh diubah.
- Kartu rekomendasi menampilkan rating rata-rata, jumlah ulasan, persentase membalas, dan maksimal
  2 ulasan terbaru dari transaksi `deal`.
- Urutan: jarak, tetapi pengepul "jarang membalas" (>= 2 feedback, persentase membalas < 50%) turun ke bawah.
- Sembunyi otomatis: >= 3 warga berbeda melapor `no_reply`/`invalid_number` dalam 30 hari terakhir
  (sejak reset admin) dan 0 `deal` di jendela itu -> tidak tampil di rekomendasi, masuk daftar perhatian admin.
- Admin bisa "Tampilkan lagi" (reset jendela hitung) atau menonaktifkan pengepul.
- `deal` dapat sekaligus menandai laporan selesai.
- Patokan harga: median dan rentang harga `deal` untuk kategori + kondisi yang sama dalam 90 hari,
  tampil hanya jika >= 3 data.

**Bukan tujuan**
- Balasan pengepul atas ulasan, moderasi teks otomatis, foto di ulasan.
- Login/akun pengepul.

**Anti-tujuan**
- Orang yang tidak pernah menghubungi pengepul bisa memberi ulasan atau menjatuhkan pengepul.
- Pengepul dinonaktifkan permanen otomatis tanpa admin.
- Halaman rekomendasi rusak bila migrasi belum dijalankan (statistik harus gagal dengan aman).

## 3. Pendekatan

| Pendekatan | Kelebihan | Kekurangan |
|---|---|---|
| **Feedback terikat klik WhatsApp (dipilih)** | Ulasan terverifikasi interaksi, murah, pengepul tetap nol-aplikasi | Bergantung pada kemauan warga mengisi |
| Rating bebas siapa pun | Volume cepat | Mudah dipalsukan, merugikan pengepul |
| Konfirmasi dari pengepul (link WA) | Data dua sisi | Menambah beban pengepul yang gaptek - bertentangan dengan spec 2026-11-30 |

## 4. Desain

- Tabel `collector_feedback` (service_role saja): `submission_id`, `collector_id`, `owner_id`,
  `outcome`, `rating`, `review`, `price_idr`, `created_at`, `updated_at`, unik (`submission_id`, `collector_id`).
  Constraint: rating wajib & 1-5 hanya untuk `deal`; harga hanya untuk `deal`; ulasan <= 500 karakter.
- `collectors.feedback_reset_at timestamptz` untuk reset admin.
- `POST /api/reports/[id]/feedback` (sesi cookie): cek kepemilikan laporan, cek klik WA ada,
  aturan 24 jam untuk `no_reply`, upsert, opsional selesaikan laporan.
- Logika murni di `lib/collector/feedback.ts` (validasi, statistik, status sembunyi, urutan, patokan harga) - diuji unit.
- Halaman rekomendasi memuat klik & feedback milik laporan ini + statistik semua kandidat; kartu menampilkan
  statistik dan tombol "Laporkan hasil" (modal ber-backdrop blur) bila sudah diklik.
- Admin: di daftar `/admin/pengepul`, pengepul tersembunyi diberi label "Disembunyikan otomatis", persentase membalas, dan tombol "Tampilkan lagi".

## 5. Keputusan builder
- Ulasan publik hanya dari `deal` (transaksi terverifikasi warga) untuk mengurangi teks kasar/fitnah.
- Kolom rating lama di `item_submissions` tidak dipakai.
