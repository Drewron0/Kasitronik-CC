# Analisis Menyeluruh Produk Kasitronik: Semua Pihak, Hipotesis Nilai, dan Lingkup Realistis

Dokumen ini diselaraskan dengan rancangan terbaru (`docs/superpowers/specs/2026-11-30-collector-whatsapp-design.md` Revisi 5) dan disusun dengan mempertimbangkan konteks **proyek tim mahasiswa**: sistem harus berjalan *end-to-end*, keputusannya dapat dipertanggungjawabkan secara teknis maupun lapangan, serta jujur memisahkan mana yang **dikerjakan sekarang**, **opsional**, dan **pengembangan lanjutan**.

---

## 1. Inti Permasalahan di Lapangan

Realitas pengepul tradisional di Indonesia memang *"asal ada nilai besi/tembaga/komponennya, gas ambil"*. Karena itu, masalah utamanya **bukan** pengepul yang terlalu pilih-pilih kategori elektronik, melainkan:

1. **Hambatan Penjemputan & Skala Ekonomis:** Pengepul bersedia menjemput selama nilainya menutup ongkos jalan. Untuk barang kecil atau jarak terlalu jauh (> 25 km), pengepul enggan menjemput; sementara warga tidak tahu lapak terdekat mana yang bisa didatangi atau mau menjemput.
2. **Ketidaksinkronan Informasi di Chat Awal:** Warga bingung lapak mana yang masih aktif dan mau menerima barang elektronik; di sisi lain, pengepul yang nomornya ada di Google Maps atau grup warga sering menerima chat mentah tanpa foto, tanpa kondisi, dan tanpa lokasi jelas.
3. **Risiko Penyalahgunaan Nomor & Privasi:** Direktori terbuka yang langsung menayangkan nomor pendaftar berisiko disalahgunakan (memasang nomor orang lain tanpa izin), sementara pengiriman foto barang via URL publik permanen berisiko terhadap privasi rumah warga.
4. **Masalah Ayam-Telur (*Cold Start*):** Pengepul tidak otomatis mendapat tawaran hanya dengan mendaftar jika belum ada warga yang memakai situs, dan warga tidak akan kembali jika hasil pencarian di sekitarnya kosong.

---

## 2. Tabel Pemetaan Masalah, Alternatif, Kekurangan, dan Hipotesis Solusi (Semua Pihak)

| Pihak Terlibat | Masalah Utama | Solusi Alternatif Saat Ini | Kekurangan Solusi Alternatif | Solusi Produk Kita (Kasitronik) |
|---|---|---|---|---|
| **Warga (Penjual / Penyerah E-Waste)** | Bingung menyalurkan barang elektronik rusak/mati total; malas menjelaskan detail, foto, dan lokasi berulang kali ke banyak kontak; khawatir privasi foto/alamat tersebar bebas. | 1. Google Maps ("rongsok terdekat") + WA manual.<br>2. Tunggu tukang rongsok keliling.<br>3. Posting di FB Marketplace / OLX. | - Google Maps tidak punya format penawaran terstruktur & tidak selalu jelas apakah toko mau jemput.<br>- Rongsok keliling jadwalnya tidak menentu.<br>- FB/OLX sepi peminat untuk barang mati total. | Foto barang -> AI bantu isi nama & kategori -> warga isi kondisi & titik peta -> dapat daftar pengepul aktif dalam radius 25 km (beserta info bisa jemput) + tombol **Hubungi WhatsApp** berisi pesan terstruktur dan *signed URL* foto berbatas waktu. |
| **Pengepul / Lapak Rongsok** | Keterbatasan literasi digital untuk memakai aplikasi/dashboard baru; sering dapat chat WA tidak jelas tanpa foto/lokasi; butuh cara aman agar nomor tidak dipasang sembarangan dan bisa diubah/dihapus jika tutup. | 1. Keliling komplek secara fisik.<br>2. Pasang plang di depan lapak.<br>3. Titip nomor di Google Maps / grup RT. | - Jangkauan keliling terbatas & boros waktu.<br>- Chat dari Google Maps sering bertele-tele karena tidak langsung memuat foto dan pin lokasi.<br>- Sulit memperbarui atau menghapus nomor secara cepat. | Daftar 1 kali via form simpel (nama, WA, lokasi, bisa jemput). Status awal **pending (`active = false`)** sampai admin cek nomornya. Setelah aktif, pengepul cukup terima chat WA rapi tanpa perlu login/aplikasi. Perubahan/penghapusan data diproses via admin (atau link kelola opsional). |
| **Admin / Pengelola Platform** | Menjaga direktori tetap bersih dari nomor palsu/milik orang lain, melakukan *seeding* awal di area target, dan memproses permintaan ubah/hapus data pengepul. | Input dan cek manual lewat spreadsheet/grup WA. | Sulit terintegrasi langsung dengan daftar rekomendasi di aplikasi web. | Dashboard `/admin/pengepul` untuk verifikasi & aktivasi pengepul baru (`active: false -> true`), nonaktifkan toko tidak aktif, serta edit/hapus data setelah verifikasi nomor lama. |
| **Mitra / Sponsor (Tahap Lanjutan)** | Ingin menjangkau audiens lokal saat melepas perangkat elektronik bekas (misal sponsor lokal atau program CSR/EPR). | Pasang iklan umum di media sosial atau spanduk. | Tidak spesifik menyasar warga yang sedang melepas *e-waste*. | Komponen placeholder `AdBanner` disiapkan di halaman rekomendasi; integrasi bisnis nyata dicatat sebagai pengembangan lanjutan. |

---

## 3. Value Proposition & Positioning (Sebagai Hipotesis Kerja)

> **Catatan Kejujuran Akademik & Produk:** Klaim keunggulan dibanding Google Maps maupun marketplace biasa di bawah ini diposisikan sebagai **hipotesis** yang harus diuji di lapangan (dengan *seeding* 8-10 pengepul nyata dan menguji 2-3 pengepul merespons template pesan Kasitronik), bukan diklaim sebagai fakta sebelum terbukti.

| Dimensi | Rumusan Hipotesis Kasitronik |
|---|---|
| **Hipotesis Nilai (Untuk Warga)** | *"Mengurangi usaha warga dalam menawarkan barang elektronik bekas/rusak ke pengepul sekitar: cukup foto dan isi kondisi sekali, pesan penawaran lengkap beserta lokasi dan tautan foto sementara langsung siap dikirim ke WhatsApp pengepul terdekat yang melayani penjemputan."* |
| **Hipotesis Nilai (Untuk Pengepul)** | *"Membantu pengepul tradisional menerima tawaran barang dari warga sekitar langsung di WhatsApp dalam format yang sudah memuat foto, kondisi, dan link Google Maps—tanpa perlu menginstal atau mempelajari aplikasi baru."* |
| **Positioning** | **Penghubung instan e-waste lokal berbasis WhatsApp**: bukan marketplace penuh dan bukan sekadar daftar nomor telepon, melainkan jembatan ringan yang merapikan penawaran warga agar pengepul lokal bisa langsung menilai dan menjemput. |

---

## 4. Prioritas Implementasi (Skala Mahasiswa: Murah & Berdampak Besar)

### A. Wajib Dikerjakan (Versi Awal *End-to-End*)
1. **Kolom `pickup_available` & `active = false` Default:**
   - Di `/pengepul/daftar`, pengepul mencentang apakah bersedia jemput ke lokasi (`pickup_available`).
   - Pendaftaran baru selalu masuk dengan `active = false`. Admin memverifikasi nomor WA tersebut (misal lewat 1 pesan WA konfirmasi) lalu mengaktifkannya di `/admin/pengepul` yang sudah tersedia. Ini menutup celah nomor palsu/milik orang lain tanpa menambah kompleksitas OTP.
2. **Radius Realistis 25 km (`MAX_SEARCH_RADIUS_KM = 25`):**
   - Pengepul di atas 25 km tidak realistis untuk penjemputan e-waste skala rumah tangga.
3. ***Signed URL* Berkedaluwarsa Dibuat Saat Halaman Dirender:**
   - Menggunakan *signed URL* Supabase Storage (misal masa berlaku 7 hari) yang dibuat **ketika `/reports/[id]/rekomendasi` dirender** (bukan disimpan statis saat submit), sehingga saat warga membuka ulang rekomendasi dari `/dashboard` beberapa minggu kemudian, link foto tetap hidup namun tidak menjadi URL publik permanen.
4. **Proteksi Data Pengepul (`service_role` Server-Only) & Pencatatan Klik Non-Blocking:**
   - Tabel `collectors` (yang sudah ada di `202611240001_collectors.sql` dan diperluas lewat `ALTER TABLE` dengan tetap memakai kolom `name` yang sudah ada) tetap ditutup akses bacanya dari `anon`/`authenticated`; rekomendasi hanya dibaca lewat server (`service_role`) agar daftar nomor WA tidak bisa di-*scrape*.
   - Tombol **Hubungi WhatsApp** tetap memakai `<a href={waUrl}>` biasa dan mencatat klik ke `whatsapp_clicks` lewat `fetch(..., { keepalive: true })` secara paralel agar tidak diblokir sebagai popup di Safari iOS / browser mobile. Endpoint pencatatan klik wajib memverifikasi sesi login, kepemilikan `submission_id`, dan bahwa `collector_id` ada serta `active = true`.
5. ***Empty / Partial State* yang Jujur:**
   - Jika di sekitar lokasi warga hanya ada 0-3 pengepul aktif, halaman rekomendasi menampilkan jumlah yang ada apa adanya (tidak memaksakan minimal 5), disertai pesan yang jelas bila hasil masih kosong.
6. **Ubah & Hapus Data Pengepul via Admin (Jalur Dasar):**
   - Pengepul yang ingin mengubah atau menghapus data menghubungi admin lewat tombol WhatsApp di `/pengepul/daftar`. Admin memverifikasi kecocokan dengan **nomor lama yang tercatat** sebelum mengubah/menghapus di `/admin/pengepul`.
7. **Pencatatan Klik WhatsApp (`whatsapp_clicks`):**
   - Karena alur keluar ke aplikasi WhatsApp membuat sistem tidak otomatis tahu hasil negosiasi, setiap klik tombol **Hubungi WhatsApp** dicatat ke tabel kecil (`submission_id`, `collector_id`, `created_at`). Hanya butuh 1 *insert* sederhana (dengan verifikasi kepemilikan di server) dan menghasilkan metrik interaksi konkret untuk laporan/sidang.
8. **Pengelolaan Ekspektasi & Privasi Warga via Teks Singkat:**
   - Di form alamat dijelaskan bahwa alamat akan dikirim ke pengepul yang dihubungi, dan di halaman rekomendasi warga diarahkan menghubungi **2-3 pengepul terdekat dulu** (bukan semuanya sekaligus) demi keamanan alamat rumah.
   - Ditambahkan kalimat pengarah singkat: *"Belum dibalas dalam 1 hari? Hubungi pengepul berikutnya."* serta *"Barang kecil atau satuan disarankan diantar langsung ke toko."*
9. **Validasi Lapangan dengan Persetujuan Awal (Non-Kode):**
   - Melakukan *seeding* manual 8-10 pengepul nyata di satu area target (misal Surabaya) **dengan persetujuan mereka sebelumnya** agar mereka sudah mengenal nama "Kasitronik" dan tidak menganggap pesan pertama dari warga sebagai spam/penipuan, lalu menguji pengiriman pesan template ke 2-3 pengepul nyata.

### B. Opsional (Dikerjakan Jika Waktu Tersisa)
1. **Halaman Kelola Mandiri (`/pengepul/kelola/[token]`):**
   - Jika dikerjakan, token acak minimal 128-bit harus disimpan dalam bentuk **hash** (`manage_token_hash`), halaman diberi meta `noindex`, header `Referrer-Policy: no-referrer`, dan token tidak ditulis ke log. Jika waktu tidak cukup, jalur ubah/hapus lewat Admin WA sudah memadai.
2. **Login Google Satu Klik:**
   - Diterapkan hanya jika konfigurasi OAuth Google di proyek Supabase sudah siap, untuk mengurangi hambatan login warga sebelum submit laporan.

---

## 5. Keterbatasan & Pengembangan Lanjutan (Tidak Dikodekan di Tahap Ini)

Bagian ini dicatat secara eksplisit sebagai batasan versi awal dan rencana pengembangan berikutnya:
1. **Tabel `collector_reports` & Pelaporan Nomor Mati:** Mekanisme otomatis dari warga untuk menandai nomor pengepul yang tidak aktif atau menolak kategori tertentu.
2. **Verifikasi OTP WhatsApp & *Rate Limiting* Pendaftaran:** Pengganti verifikasi manual admin saat skala pendaftaran sudah besar.
3. **Kepatuhan UU PDP & *Opt-Out* Mandiri:** Alur otomatis persetujuan dan penghapusan data pribadi sesuai UU Perlindungan Data Pribadi.
4. **Filter Kategori Barang per Pengepul (`accepted_categories`):** Baru ditambahkan apabila hasil uji lapangan membuktikan banyak pengepul menolak jenis barang tertentu.
5. **Monetisasi Aktif (AdSense / Mitra Terverifikasi / B2B-EPR):** Pada tahap ini baru disiapkan komponen placeholder `AdBanner` agar tata letak terjaga tanpa bergantung pada pendapatan iklan.

---

## 6. Sangkalan & Risiko Empiris (Tidak Bisa Diselesaikan Lewat Desain atau Kode)

Selain batasan teknis di atas, terdapat tiga pertanyaan terbuka yang **hanya bisa dijawab lewat uji lapangan**, bukan dengan menambah fitur:
1. **Respons pengepul terhadap nomor asing:** Apakah pengepul tetap mau membalas pesan WhatsApp pertama dari nomor pribadi warga yang belum mereka kenal, bahkan setelah dilakukan *seeding* dan persetujuan awal.
2. **Toleransi friksi warga:** Apakah warga sungguhan bersedia melewati proses login, unggah foto, dan pengisian form demi mendapatkan daftar pengepul terdekat.
3. **Kapasitas operasional admin:** Apakah admin sanggup memverifikasi pendaftar pengepul baru secara rutin sebelum mengaktifkan statusnya (`active = false -> true`) apabila jumlah pendaftar mulai meningkat.
