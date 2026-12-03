# Kasitronik Documentation Index

Panduan navigasi dokumen untuk AI agent dan developer agar langsung mengetahui dokumen mana yang menjadi acuan aktif (*Source of Truth*) dan dokumen mana yang bersifat arsip diskusi.

## Dokumen Aktif (Source of Truth — Revisi 5)

Baca secara berurutan sesuai kebutuhan tugas:

| Urutan | File | Peran & Kegunaan | Status |
|---|---|---|---|
| 1 | `docs/superpowers/specs/2026-11-30-collector-whatsapp-design.md` | **System Design Spec (Revisi 5):** arsitektur alur pengepul via WhatsApp, aturan bisnis, formula Haversine `<= 25 km`, skema DB `collectors` + `whatsapp_clicks`, RLS, dan *signed URL* foto. | `ACTIVE` |
| 2 | `docs/superpowers/plans/2026-11-30-collector-whatsapp-plan.md` | **Implementation Plan:** rincian Task 1–6 (domain logic, migrasi `ALTER TABLE`, pendaftaran pengepul, halaman rekomendasi + `keepalive` tracking, dashboard warga, admin & validasi lapangan). | `ACTIVE` |
| 3 | `docs/collector-whatsapp-deploy-checklist.md` | **Implementation & Deploy Readiness Checklist:** checklist lengkap dari env, DB/RLS, error handling, edge case, aturan `AGENTS.md`, build/test, seeding lapangan, hingga CI/CD CloudPanel + PM2. | `ACTIVE` |
| 4 | `docs/collector-whatsapp-qa-checklist.md` | **End-to-End QA Checklist:** skenario uji manual seluruh rute, komponen UI, hak akses/keamanan, edge case, dan responsivitas `320px–1440px`. | `ACTIVE` |
| 5 | `docs/collector-whatsapp-product-analysis.md` | **Product & Stakeholder Analysis:** pemetaan masalah semua pihak, *value proposition*, *positioning*, prioritas lingkup mahasiswa, dan sangkalan risiko empiris. | `ACTIVE` |
| 6 | `docs/business-case.md` | **Kajian Bisnis:** masalah, alternatif & kelemahan, value, positioning, dan skenario implementasi ulasan & laporan pengepul. | `ACTIVE` |
| 7 | `docs/superpowers/specs/2026-12-03-collector-feedback-design.md` | **Desain Ulasan & Laporan Pengepul:** `collector_feedback`, aturan sembunyi otomatis, patokan harga. | `ACTIVE` |
| 8 | `docs/local-testing.md` | **Pengujian Lokal:** Supabase lokal via Docker, akun uji, data contoh `supabase/seed.sql`. | `ACTIVE` |
| 9 | `docs/superpowers/specs/2026-12-03-feedback-reminder-design.md` | **Desain Email Pengingat:** aturan sekali per laporan, jendela 24 jam - 7 hari, penjadwal GitHub Actions. | `ACTIVE` |

## Arsip Diskusi (`docs/archive/`)

Dokumen di bawah ini adalah catatan diskusi awal sebelum penyelarasan Revisi 5. **Jangan dijadikan acuan implementasi**; simpan hanya untuk konteks sejarah keputusan produk:

- `docs/archive/2026-11-30-rev4-critique-and-suggestions.md` — tinjauan awal terhadap Revisi 4.
- `docs/archive/2026-11-30-product-justification-notes.md` — catatan awal justifikasi produk dan keterbatasan AI estimasi harga.
