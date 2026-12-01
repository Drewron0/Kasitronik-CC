# Panduan QA Alur Lengkap — Kasitronik (Revisi 5)

## Uji langsung di website produksi

| Langkah | Yang dilakukan | Hasil yang diperiksa |
| --- | --- | --- |
| 1. Pratinjau | Buka [Debug](https://kasitronik.ourprojects.my.id/debug). Pilih **Berjalan**, **Selesai**, lalu **Dibatalkan** di bagian Pratinjau status. | Indikator status berubah. Pilihan ini hanya berlaku di layar. |
| 2. Daftar toko | Di [Daftar pengepul](https://kasitronik.ourprojects.my.id/pengepul/daftar), gunakan nomor milikmu atau toko yang setuju diuji. Isi lokasi dan layanan jemput. | Muncul konfirmasi menunggu verifikasi. |
| 3. Kirim laporan | Masuk sebagai warga. Di [Kirim laporan](https://kasitronik.ourprojects.my.id/reports/new), unggah foto barang uji, lengkapi detail, lalu pilih titik dalam 25 km dari toko tadi. | Halaman rekomendasi terbuka. Toko yang baru didaftarkan masih tersembunyi. |
| 4. Aktifkan toko | Dengan akun admin di browser terpisah, buka [Kelola pengepul](https://kasitronik.ourprojects.my.id/admin/pengepul). Cocokkan toko dan pilih **Aktifkan toko**. Muat ulang rekomendasi warga. | Toko tampil dengan jarak dan layanan yang sesuai. |
| 5. Cek WhatsApp | Di ponsel, tekan **Hubungi WhatsApp**. Periksa nomor tujuan, detail barang, pin lokasi, dan tautan foto dalam draf. | Draf terbuka untuk toko yang dipilih. Kirim hanya jika pemilik nomor setuju. |
| 6. Selesaikan laporan | Di [Dashboard](https://kasitronik.ourprojects.my.id/dashboard), buka detail laporan lalu pilih **Tandai selesai**. | Laporan berpindah ke filter **Selesai**. Uji **Batalkan laporan** pada laporan kedua. |
| 7. Ulangi perubahan status | Masuk sebagai admin. Buat laporan baru dengan nama barang **QA Monitor**, lalu di [Debug](https://kasitronik.ourprojects.my.id/debug) pilih **Muat laporan uji**. Ubah status pada baris **QA Monitor**, lalu buka kembali dashboard. | Status tersimpan setelah halaman dimuat ulang. Daftar menampilkan sampai 50 laporan uji terbaru milik admin tersebut. |

Setelah pengujian, nonaktifkan toko uji di halaman admin agar warga mendapat rekomendasi toko yang benar-benar beroperasi.

Gunakan checklist ini secara berurutan untuk menguji seluruh fitur, komponen UI, hak akses, *edge case*, dan responsivitas website Kasitronik. Setiap skenario menyertakan langkah pengujian dan hasil yang diharapkan (*Expected Result*).

> **Catatan Status Fitur:** Bagian A, B, C, D, dan F menguji komponen yang sudah berjalan plus pembaruan Revisi 5 setelah Task 1–6 pada `docs/superpowers/plans/2026-11-30-collector-whatsapp-plan.md` selesai diimplementasikan.

> **QA 1 Desember 2026.** Chrome menguji halaman publik serta alur warga dan admin pada lima lebar layar. Halaman berlogin memakai sesi dan respons Supabase simulasi. Validasi ponsel fisik, akun nyata, OTP, OAuth, dan pengiriman pesan ke pengepul masih terbuka.

---

## Persiapan Data Uji (Sebelum Mulai QA)

- [ ] Siapkan **2 akun Warga** berbeda: **Warga A** (utama) dan **Warga B** (untuk menguji isolasi data/keamanan).
- [ ] Siapkan **1 akun Admin** (`app_metadata.role = "admin"` di Supabase Auth).
- [ ] Siapkan **3 foto uji**:
  1. Foto barang elektronik valid (`.jpg`/`.png`, ukuran `< 5 MB`, misal HP atau TV bekas).
  2. Foto berukuran `> 5 MB` (untuk uji batas ukuran).
  3. File bukan gambar (misal `.pdf` atau `.txt`, untuk uji penolakan format).
- [ ] Siapkan **minimal 2 data Pengepul uji** dengan koordinat berbeda di sekitar titik uji warga:
  - Pengepul 1: jarak `< 5 km`, `pickup_available = true`, `active = true`.
  - Pengepul 2: jarak `10–20 km`, `pickup_available = false` (`Antar ke toko`), `active = true`.
  - *(Opsional uji batas radius)* Pengepul 3: jarak `> 25 km` (misal 35 km), `active = true` -> harus **tidak** muncul.

---

## A. Halaman Beranda (`/`) & Navigasi Global

- [x] **Title & Favicon:** Buka `/` -> tab browser menampilkan logo SVG Kasitronik (bukan ikon default Next.js/Vercel) dan judul halaman sesuai.
- [ ] **Header & Navigasi (Tamu / Belum Login):**
  - [ ] Klik logo `Kasitronik` (`BrandLink`) -> kembali ke `/`.
  - [ ] Di desktop, klik `Cara kerja` -> menggulir halus ke `#alur`.
  - [ ] Di desktop, klik `Panduan` -> menggulir halus ke `#persiapan`.
  - [ ] Cek `AccountNav` menampilkan opsi masuk/daftar saat belum login.
- [ ] **Hero Section (`HeroSection`):**
  - [ ] Galeri foto latar belakang tampil mulus tanpa kotak kosong atau gambar pecah.
  - [ ] Klik tombol `Lihat cara kerja` -> mengarah ke `#alur`.
  - [x] Klik tombol utama (`HeroReportButton`) saat **belum login** -> diarahkan ke `/register?redirectTo=/reports/new`.
  - [ ] Klik tombol utama saat **sudah login** -> langsung masuk ke `/reports/new`.
- [ ] **Panduan Perangkat (`GuideSection`):**
  - [x] Tampil 3 kategori (`01 Ponsel & tablet`, `02 Komputer & laptop`, `03 Kabel & periferal`) dengan tata letak rapi.
- [ ] **Alur Proses (`WorkflowSection`):**
  - [x] Tampil 4 langkah (`01`–`04`) yang mencerminkan alur rekomendasi pengepul terdekat dan WhatsApp (bukan alur lama validasi admin sebelum diteruskan).
- [ ] **Accordion Persiapan (`PreparationSection`):**
  - [ ] Item pertama (`Foto kondisi perangkat`) terbuka secara default.
  - [ ] Klik setiap item (`Catat jumlah dan tipe`, `Tentukan titik temu`, `Amankan data pribadi`) -> terbuka dan tertutup dengan benar; atribut `aria-expanded` berubah sesuai status.
- [ ] **Footer (`Footer`):**
  - [ ] Logo, teks `© 2026 Kasitronik. Hak cipta dilindungi.`, dan tautan `Kembali ke atas` tampil sejajar dengan kontainer halaman; klik `Kembali ke atas` membawa layar ke `#top`.

---

## B. Autentikasi Warga (`/register`, `/verify`, `/login`)

### 1. Pendaftaran (`/register`)
- [ ] **Validasi Kata Sandi & Input:**
  - [ ] Kosongkan nama -> tampil pesan *"Nama lengkap wajib diisi."*
  - [ ] Masukkan kata sandi lemah (misal `123456`) -> tampil pesan *"Kata sandi belum memenuhi kriteria keamanan."* (butuh >= 8 karakter, huruf besar, angka, simbol).
  - [ ] Isi konfirmasi kata sandi berbeda -> tampil pesan *"Konfirmasi kata sandi tidak cocok."*
  - [ ] Klik ikon mata (`EyeIcon`/`EyeOffIcon`) -> teks kata sandi terlihat/tersembunyi dan `aria-pressed` berubah.
- [ ] **Pendaftaran Sukses:**
  - [ ] Daftar dengan **Email baru** -> muncul tampilan *"Periksa Email Anda"* lengkap dengan alamat email dan tombol `Lanjut ke Halaman Masuk` serta `Daftar dengan email lain`.
- [ ] **Edge Case Email Sudah Terdaftar:**
  - [ ] Daftar lagi memakai email yang sudah terdaftar -> muncul pesan jelas bahwa email sudah terdaftar tanpa membocorkan error mentah provider.

### 2. Verifikasi OTP (`/verify`)
- [ ] Buka `/verify` tanpa mengisi email/OTP -> tampil pesan validasi.
- [ ] Masukkan kode OTP salah atau kurang dari 6 digit -> tampil pesan error yang jelas.
- [ ] Klik `Kirim ulang kode` tanpa email -> tampil pesan minta isi email; dengan email valid -> kode dikirim ulang.
- [ ] Masukkan 6 digit OTP yang valid (atau klik link konfirmasi dengan `token_hash` di email) -> verifikasi berhasil dan diarahkan ke beranda `/`.

### 3. Login (`/login`) & Google OAuth
- [ ] Coba login dengan kata sandi salah -> tampil pesan error yang jelas.
- [ ] Login dengan kredensial valid -> berhasil masuk; jika ada parameter `?redirectTo=/reports/new`, langsung diarahkan ke `/reports/new`.
- [ ] Uji `?confirmation=success` dan `?confirmation=error` di URL `/login` -> banner status tampil sesuai.
- [ ] *(Jika Google OAuth aktif)* Klik `GoogleSignInButton` -> redirect ke Google, kembali lewat `/auth/callback`, dan sesi tersimpan.

---

## C. Pendaftaran Pengepul Mandiri (`/pengepul/daftar`)

- [ ] **Akses Tanpa Login:** Buka `/pengepul/daftar` tanpa login -> form dapat dibuka dan diisi oleh pengepul.
- [ ] **Validasi Input & Error Per Kolom:**
  - [x] Submit saat kosong -> error muncul tepat di bawah masing-masing kolom wajib (Nama Toko, Nomor WA, Lokasi/Alamat).
  - [ ] Masukkan nomor WA invalid (misal `12345`, `0215551234` telepon rumah, atau huruf) -> ditolak dengan pesan error di bawah kolom nomor WA.
  - [ ] Uji berbagai format nomor seluler Indonesia yang valid (`0812-3456-7890`, `+62 812 3456 7890`, `6281234567890`, `81234567890`) -> semuanya ternormalisasi menjadi `628...`.
- [ ] **Peta & Layanan Jemput:**
  - [ ] Pilih titik di `MapPicker` + isi alamat teks.
  - [ ] Centang/hapus centang `Bersedia menjemput barang ke lokasi warga` (`pickup_available`).
- [ ] **Submit Berhasil & Status Pending:**
  - [ ] Setelah submit sukses, tampil konfirmasi singkat bahwa pendaftaran diterima dan **sedang menunggu verifikasi admin** (status DB `active = false`).
  - [ ] Pastikan pengepul baru tersebut **BELUM muncul** di hasil rekomendasi warga sebelum diaktifkan admin.
- [ ] **Edge Case Duplikat Nomor:**
  - [ ] Daftar lagi menggunakan nomor WA yang sama -> muncul pesan ramah di bawah kolom nomor WA (*"Nomor WhatsApp ini sudah terdaftar."*), bukan halaman error 500.

---

## D. Pelaporan Warga (`/reports/new`) & Rekomendasi Pengepul (`/reports/[id]/rekomendasi`)

### 1. Pengajuan Laporan (`/reports/new`)
- [x] **Auth Guard:** Buka `/reports/new` saat belum login -> otomatis diarahkan ke `/login?redirectTo=/reports/new`.
- [ ] **Upload & Validasi Foto:**
  - [ ] Unggah file `.pdf`/`.txt` -> ditolak dengan pesan jelas.
  - [ ] Unggah gambar `> 5 MB` -> ditolak dengan pesan jelas.
  - [ ] Unggah foto JPEG/PNG `< 5 MB` -> preview foto tampil.
- [ ] **AI Autofill (`SuggestionPreview` & `ItemFields`):**
  - [ ] Centang persetujuan AI lalu unggah foto -> status *"AI sedang membaca foto..."* muncul, lalu kolom terisi otomatis dengan badge `Saran AI`.
  - [ ] Edit salah satu kolom yang disarankan AI -> badge `Saran AI` di kolom itu hilang.
  - [ ] Klik kosongkan detail -> seluruh kolom kembali kosong.
  - [ ] *(Edge Case)* Uji mode manual atau saat AI gagal -> pengguna tetap dapat mengisi seluruh kolom `ItemFields` (kategori, nama barang, merek opsional, jumlah `1–100`, kondisi radio button, berat `Belum tahu` / `Hasil timbangan` / `Perkiraan rentang`, catatan) dan submit.
  - [ ] Uji validasi berat `Perkiraan rentang`: isi Minimum > Maksimum -> harus ditolak dengan pesan error jelas.
- [ ] **Nomor HP & Lokasi (`OwnerPhoneField` & `LocationFields`):**
  - [ ] Nomor HP warga terisi otomatis jika sudah pernah mengirim laporan sebelumnya.
  - [ ] Ketik minimal 3 huruf di `Cari jalan atau tempat` -> daftar saran Geoapify muncul; tekan `Escape` -> hasil pencarian tertutup; tekan `Enter` -> form tidak ikut ter-submit.
  - [ ] Klik `Gunakan lokasi saya`:
    - Jika diizinkan -> pin peta bergeser ke koordinat perangkat dan tampil perkiraan akurasi.
    - Jika ditolak browser -> tampil pesan error ramah dan peta tetap bisa dipilih manual.
  - [ ] Klik `Tampilkan peta`, geser/klik pin di `MapPicker`, isi alamat lengkap & patokan, pastikan ada keterangan singkat bahwa alamat akan dikirim ke pengepul yang dihubungi, lalu centang *"Titik dan alamat sudah sesuai untuk penjemputan."*
- [ ] **Submit Laporan:**
  - [ ] Klik **Kirim laporan** -> berhasil tersimpan dan langsung redirect ke `/reports/[id]/rekomendasi`.

### 2. Halaman Rekomendasi Pengepul (`/reports/[id]/rekomendasi`)
- [ ] **Konten & Pengurutan:**
  - [ ] Ringkasan barang yang dilaporkan tampil jelas di bagian atas.
  - [ ] Daftar pengepul diurutkan dari jarak terdekat (km) ke terjauh, maksimal 10 pengepul, hanya yang `active = true` dan berjarak `<= 25 km`.
  - [ ] Setiap kartu menampilkan: nama toko, alamat singkat, jarak (`x,x km`), badge layanan (`Bisa jemput` atau `Antar ke toko`), dan satu tombol utama **Hubungi WhatsApp**.
  - [ ] Teks pengarah bersih tampil tanpa kotak alert statis: anjuran menghubungi **2–3 pengepul terdekat dulu**, *"Belum dibalas dalam 1 hari? Hubungi pengepul berikutnya."*, dan *"Barang kecil atau satuan disarankan diantar langsung ke toko."*
  - [ ] Slot `AdBanner` tampil rapi di bawah daftar tanpa menutupi tombol atau merusak lebar kontainer.
- [ ] **Tombol Hubungi WhatsApp & Tracking Klik:**
  - [ ] Klik **Hubungi WhatsApp** di desktop maupun **Safari iOS / Chrome Android** -> tab/aplikasi WhatsApp langsung terbuka tanpa diblokir popup blocker.
  - [ ] Periksa isi draf pesan WhatsApp:
    - Nama toko pengepul benar, seluruh detail barang sesuai input.
    - Field kosong (misal `brandModel`, `notes`, `instructions`, atau berat `Belum tahu`) **tidak** memunculkan baris kosong atau kata `undefined`.
    - Tidak ada emoji maupun simbol non-ASCII.
    - Link Google Maps (`https://maps.google.com/?q=lat,lng`) bisa diklik dan mengarah ke titik pin yang benar.
    - Tautan foto (*signed URL*) bisa dibuka di tab/browser dan menampilkan gambar barang.
  - [ ] Cek tabel `whatsapp_clicks` di database -> bertambah 1 baris sesuai `submission_id` dan `collector_id` yang diklik.
- [ ] **Edge Case Rekomendasi:**
  - [ ] **0 pengepul** dalam radius 25 km -> tampil *empty state* jujur bahwa belum ada pengepul terdaftar di sekitar + tautan ke `/pengepul/daftar`.
  - [ ] **1–3 pengepul** dalam radius 25 km -> tampil sesuai jumlah yang ada (tidak error dan tidak memaksa minimal 5).
  - [ ] **Foto terhapus di Storage** -> halaman rekomendasi tetap terbuka tanpa error 500.

---

## E. Dashboard Warga (`/dashboard`)

- [x] **Auth Guard:** Buka `/dashboard` tanpa login -> diarahkan ke `/login?redirectTo=/dashboard`.
- [ ] **Filter, Pencarian, & Refresh:**
  - [ ] Tab `Semua`, `Berjalan`, `Selesai`, `Dibatalkan` menyaring kartu dengan jumlah (*counter*) yang akurat.
  - [ ] Kolom pencarian menyaring laporan berdasarkan nama barang/detail.
  - [ ] Tombol Refresh memperbarui daftar tanpa reload penuh.
- [ ] **Modal Detail Laporan (`SubmissionDetailModal`):**
  - [ ] Klik salah satu laporan -> modal terbuka dengan latar belakang blur (`backdrop-blur`).
  - [ ] Tekan tombol `Escape` atau klik area luar backdrop -> modal tertutup.
  - [ ] `StatusStepper` tampil sesuai status laporan.
  - [ ] Tidak ada lagi form rating pengepul (`RatingForm`).
  - [ ] Klik tombol buka kembali **Rekomendasi Pengepul** (`/reports/[id]/rekomendasi`) -> halaman terbuka dengan *signed URL* foto yang baru dibuat (tetap bisa dibuka walau laporan dibuat > 7 hari lalu).
- [ ] **Perubahan Status:**
  - [ ] Tandai laporan berjalan sebagai **Selesai** (`completed`) -> status berpindah ke tab `Selesai`.
  - [ ] Klik **Batalkan Laporan** -> muncul `CancelConfirmModal`; konfirmasi pembatalan -> status berpindah ke tab `Dibatalkan`.

---

## F. Moderasi Admin (`/admin/pengepul`)

- [ ] **Otorisasi Admin:**
  - [ ] Login sebagai **Warga A** (bukan admin) lalu buka `/admin/pengepul` -> akses ditolak (tidak menampilkan daftar nomor pengepul).
  - [ ] Login sebagai **Admin** lalu buka `/admin/pengepul` -> daftar pengepul tampil.
- [ ] **Verifikasi & Aktivasi Pengepul:**
  - [ ] Pengepul yang baru mendaftar dari `/pengepul/daftar` terlihat dengan status nonaktif (`active = false`).
  - [ ] Admin mengklik aktifkan -> status berubah menjadi `active = true`, dan pengepul langsung muncul di `/reports/[id]/rekomendasi` untuk warga di sekitarnya.
  - [ ] Admin menonaktifkan pengepul -> pengepul langsung hilang dari rekomendasi warga.
- [ ] **Edit / Hapus Data Atas Permintaan Pengepul:**
  - [ ] Admin dapat memperbarui atau menghapus data pengepul setelah memverifikasi permintaan pemilik toko.

---

## G. Keamanan & Kontrol Akses (Security Checks)

- [ ] **Proteksi Nomor Pengepul (`collectors`):** Coba panggil REST API Supabase (`GET /rest/v1/collectors`) memakai `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`anon`) atau token user Warga A -> **harus ditolak / tidak mengembalikan nomor telepon pengepul**.
- [ ] **Isolasi Data Warga:**
  - [ ] Login sebagai **Warga B**, lalu buka langsung URL `/reports/<id_milik_Warga_A>/rekomendasi` -> **harus ditolak (`403` / `404`)**.
- [ ] **Otorisasi Endpoint Klik WhatsApp (`POST /api/reports/[id]/whatsapp-click`):**
  - [x] Panggil tanpa sesi login -> **harus `401`**.
  - [ ] Panggil dengan sesi **Warga B** untuk `submission_id` milik **Warga A** -> **harus `403` / `404`**.
  - [ ] Panggil dengan `collector_id` acak atau pengepul yang `active = false` -> **harus ditolak (`400` / `404`)** dan tidak masuk ke `whatsapp_clicks`.

---

## H. Responsivitas & Kepatuhan UI (`AGENTS.md`)

Uji seluruh halaman utama (`/`, `/login`, `/register`, `/pengepul/daftar`, `/reports/new`, `/reports/[id]/rekomendasi`, `/dashboard`, `/admin/pengepul`) pada 5 lebar layar berikut:
- [x] **320px** (ponsel kecil)
- [x] **390px** (ponsel standar)
- [x] **768px** (tablet)
- [x] **1024px** (laptop kecil)
- [x] **1440px** (desktop lebar)

Pastikan di kelima lebar layar tersebut:
- [x] Tidak ada *horizontal scroll* (scroll ke samping).
- [ ] Tidak ada teks atau tombol yang terpotong, tumpang tindih, atau tertutup header/footer.
- [ ] Pada layar ponsel (320px & 390px), tata letak menjadi 1 kolom dan tombol aksi utama lebar penuh (*full width*) dengan area sentuh minimal `44x44px`.
- [ ] Tidak ada emoji atau simbol aneh di seluruh antarmuka (kecuali `©` di footer).
