# Kasitronik - Kajian Bisnis: Masalah, Alternatif, Value, Positioning, dan Implementasi

Tanggal: 2026-12-03
Melengkapi: `docs/collector-whatsapp-product-analysis.md` (analisis pihak) dan
`docs/superpowers/specs/2026-12-03-collector-feedback-design.md` (desain ulasan & laporan pengepul).

---

## 1. Masalah (perspektif bisnis)

E-waste rumah tangga di Indonesia sebagian besar tidak masuk ke daur ulang resmi; yang mengalir ke
pengepul (lapak rongsok) pun terjadi lewat jaringan informal: kenal tetangga, rongsok keliling, atau
nomor di Google Maps. Pasar ini punya **gesekan transaksi** yang tinggi di kedua sisi.

| Sisi | Masalah inti | Biaya yang ditanggung |
|---|---|---|
| **Warga (penjual)** | Tidak tahu pengepul mana yang aktif, mau menerima barang elektronik, dan mau menjemput. Tidak tahu harga wajar. | Waktu mencari dan menghubungi satu per satu; barang menumpuk atau dibuang ke sampah biasa. |
| **Pengepul** | Pasokan bergantung keliling fisik; chat yang masuk tidak jelas (tanpa foto, kondisi, lokasi). | Ongkos jalan sia-sia, waktu tawar-menawar, peluang hilang. |
| **Ekosistem** | Tidak ada **sinyal kepercayaan**: direktori nomor cepat basi (nomor mati, toko tutup, tidak membalas) dan tidak ada yang mencatatnya. | Warga yang sekali kecewa tidak kembali - masalah ayam-telur makin parah. |

Inti masalah bisnisnya bukan "tidak ada pengepul", melainkan **informasi yang asimetris dan basi**:
warga tidak bisa membedakan pengepul yang aktif dan jujur dari yang tidak, dan tidak punya patokan harga.

## 2. Solusi alternatif yang ada dan kelemahannya

| Alternatif | Cara kerja | Kelemahan |
|---|---|---|
| Google Maps ("rongsok terdekat") + WA manual | Warga mencari lapak lalu chat satu per satu | Data jam/nomor sering basi; ulasan umum, bukan tentang transaksi e-waste; warga mengetik ulang detail barang ke setiap kontak. |
| Rongsok keliling | Menunggu lewat di depan rumah | Jadwal tidak menentu; harga sepenuhnya ditentukan pengepul. |
| FB Marketplace / OLX / grup warga | Posting iklan barang | Sepi untuk barang mati total; banyak penawar tidak serius; alamat terbuka ke publik. |
| Bank sampah / drop box e-waste resmi | Antar ke titik tertentu | Lokasi sedikit, sering tanpa imbalan uang, jam layanan terbatas. |
| Aplikasi jemput sampah (marketplace penuh) | Order lewat aplikasi, mitra kurir | Pengepul tradisional harus memasang & belajar aplikasi - hambatan literasi digital; biaya akuisisi mitra tinggi. |

Pola kelemahannya: alternatif yang **mudah bagi pengepul** (WA manual) tidak punya **sinyal kepercayaan**,
sedangkan yang punya struktur (aplikasi marketplace) **membebani pengepul**.

## 3. Value Kasitronik

**Untuk warga**
- Sekali foto + isi kondisi + titik lokasi -> pesan WhatsApp terstruktur ke pengepul aktif terdekat (radius 25 km).
- Melihat **nilai, persentase membalas, dan ulasan dari transaksi warga lain** sebelum menghubungi.
- **Patokan harga** dari transaksi nyata barang sejenis (kategori + kondisi sama, 90 hari terakhir).
- Privasi: nomor pengepul tidak bisa di-scrape, foto memakai link berkedaluwarsa.

**Untuk pengepul**
- Tetap nol aplikasi: tawaran masuk ke WhatsApp yang sudah dipakai sehari-hari, lengkap dengan foto, kondisi, dan pin Maps.
- Pengepul yang responsif dan jujur **naik peringkatnya** (rating terlihat, pesaing yang tidak aktif turun/tersembunyi).

**Untuk ekosistem / pengelola**
- Direktori yang **membersihkan diri sendiri**: laporan "tidak membalas" / "nomor tidak aktif" dari 3 warga berbeda
  dalam 30 hari menyembunyikan pengepul otomatis sampai admin memeriksa.
- Data hasil transaksi (rasio balas, rasio deal, harga) - aset data untuk mitra/CSR/EPR di tahap lanjut.

## 4. Positioning

> **Bagi warga yang ingin melepas barang elektronik bekas, Kasitronik adalah penghubung ke pengepul lokal
> yang sudah terbukti membalas dan bertransaksi - lewat WhatsApp, tanpa aplikasi baru bagi pengepul.
> Berbeda dengan Google Maps atau grup jual-beli, setiap ulasan di Kasitronik berasal dari warga yang
> benar-benar menghubungi pengepul tersebut untuk barang elektronik.**

| Dimensi | Google Maps | Marketplace / grup | Aplikasi jemput | **Kasitronik** |
|---|---|---|---|---|
| Beban pengepul | Rendah | Sedang | Tinggi | **Rendah (WA saja)** |
| Format tawaran terstruktur | Tidak | Sebagian | Ya | **Ya** |
| Ulasan terverifikasi interaksi | Tidak | Tidak | Ya | **Ya (terikat klik WA)** |
| Deteksi nomor mati / tidak aktif | Tidak | Tidak | Ya | **Ya (otomatis + admin)** |
| Patokan harga e-waste lokal | Tidak | Tidak | Kadang | **Ya (dari transaksi warga)** |

## 5. Skenario implementasi di Kasitronik (sudah terimplementasi)

### 5.1 Alur warga
1. Warga membuat laporan (`/reports/new`): foto, AI mengisi nama/kategori, kondisi, titik lokasi.
2. Halaman rekomendasi (`/reports/[id]/rekomendasi`) menampilkan:
   - **Patokan harga** "Harga deal barang sejenis" bila sudah ada >= 3 transaksi
     (`priceReference` di `lib/collector/feedback.ts`, komponen `PriceReferenceNote.tsx`).
   - Kartu pengepul terdekat dengan **nilai rata-rata, jumlah transaksi, persentase membalas, dan 2 ulasan terbaru**.
3. Warga menekan **Hubungi WhatsApp** -> klik tercatat di `whatsapp_clicks`.
4. Tombol **Laporkan hasil** muncul pada pengepul yang sudah dihubungi. Pilihan:
   - *Deal / barang diambil* -> nilai 1-5 (wajib), harga (opsional), ulasan (opsional), opsi "Tandai laporan ini selesai".
   - *Dibalas, tetapi menolak*.
   - *Tidak membalas* -> hanya bisa setelah 24 jam sejak klik pertama.
   - *Nomor tidak aktif / salah*.
5. Hasil bisa diubah kapan saja (satu hasil per laporan per pengepul).
6. Bila 24 jam setelah klik WhatsApp warga belum mengisi hasil, sistem mengirim **satu email pengingat** per laporan
   berisi nama pengepul yang belum diisi dan link ke halaman rekomendasi (`/api/cron/feedback-reminders`,
   dijalankan tiap jam oleh `.github/workflows/feedback-reminders.yml`).

### 5.2 Aturan yang menjaga keadilan
- Hanya pemilik laporan yang **pernah mengklik WhatsApp pengepul itu** yang boleh melapor (`lib/collector/services/feedback.ts`).
- Ulasan publik hanya dari hasil *deal* - mengurangi fitnah dari orang yang tidak bertransaksi.
- Satu warga yang melapor berkali-kali dihitung **satu** dalam aturan sembunyi otomatis.
- Pengepul **tidak pernah dinonaktifkan otomatis**: sistem hanya menyembunyikan; keputusan akhir di admin.

### 5.3 Peringkat dan sembunyi otomatis
- Urutan dasar tetap berdasarkan jarak.
- *Jarang membalas* (>= 2 laporan, < 50% membalas) -> pindah ke bawah daftar.
- *Disembunyikan* (>= 3 warga berbeda melapor tidak membalas / nomor tidak aktif dalam 30 hari, tanpa satu pun deal) ->
  hilang dari rekomendasi dan diberi label **Disembunyikan otomatis** di daftar `/admin/pengepul`.
- Admin memilih **Tampilkan lagi** (laporan sebelum saat itu tidak dihitung lagi, kolom `collectors.feedback_reset_at`)
  atau **Nonaktifkan**.

### 5.4 Data dan keamanan
- Tabel `collector_feedback` (migrasi `supabase/migrations/202612030001_collector_feedback.sql`) hanya dapat diakses
  `service_role`; warga menulis lewat `POST /api/reports/[id]/feedback` yang memeriksa sesi dan kepemilikan.
- Bila tabel belum ada atau gagal dibaca, rekomendasi tetap tampil tanpa statistik.

### 5.5 Metrik keberhasilan (untuk evaluasi lapangan / sidang)
| Metrik | Sumber | Target uji awal |
|---|---|---|
| Rasio laporan -> klik WA | `item_submissions`, `whatsapp_clicks` | >= 60% |
| Rasio klik -> hasil dilaporkan | `whatsapp_clicks`, `collector_feedback` | >= 40% |
| Rasio membalas pengepul | `collector_feedback.outcome in (deal, refused)` | >= 70% |
| Rasio deal | `outcome = deal` | >= 30% |
| Pengepul tersembunyi otomatis | daftar perhatian admin | dipantau mingguan |

## 6. Kelemahan yang masih ada (jujur)

1. **Cold start tetap butuh seeding lapangan.** Ulasan hanya bernilai bila ada transaksi; area tanpa pengepul tetap kosong.
2. **Ketergantungan pada kemauan warga melapor.** Email pengingat membantu, tetapi tanpa insentif sebagian warga tetap tidak mengisi hasil.
3. **Pengepul tidak bisa membalas ulasan** secara mandiri; keberatan diproses lewat admin.
4. **Patokan harga kasar**: dikelompokkan per kategori + kondisi, belum per berat/merek; butuh >= 3 data.
5. **Barang kecil** masih bergantung pada kesediaan warga mengantar ke toko (label "Antar ke toko").

## 7. Pengembangan lanjutan
- Balasan pengepul atas ulasan melalui link kelola ber-token.
- Patokan harga per kilogram setelah data berat cukup.
- Daftar tunggu area kosong + notifikasi saat pengepul baru aktif di dekat warga.
