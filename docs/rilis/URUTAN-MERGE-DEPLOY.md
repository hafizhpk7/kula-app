# Urutan merge dan deploy (roadmap opsi B)

Dibuat 2026-12-01 dari kondisi repo saat itu (`origin/main` = `1aeb079`, merge PR #24). Semua fitur baru di balik flag **default mati**, jadi merge ke `main` tidak mengubah perilaku app sampai flag dinyalakan di build.

## 1. Peta branch dan PR

| PR | Branch → base | Isi | Bergantung pada |
|---|---|---|---|
| **belum ada PR** | `feat/r0-2-beres-repo` | R0.2: dependency, tes maskot 3D, README, `dev-dist` dan `hashes.txt` keluar dari git | – |
| **belum ada PR** | `feat/r0-3-sisa-audit` | R0.3: A11Y form, `savePreferences` keluarga, "hari ini" WIB, tes rules `appData` | – |
| **belum ada PR** | `feat/r0-4-nyalakan-bertahap` | R0.4 + isi R0.1: `docs/rilis/RILIS-0.md`, `CEKLIS-HP.md`, label tinjauan MPASI | – |
| #25 | `feat/k4b-ajari-kula` → `main` | K1, K2, K3, K4a, K4b, K5 (audit, Perlu dicek, impor CSV, tempel teks, Ajari Kula, tagihan) | – |
| #26 | `feat/pn2-push` → `feat/k4b-ajari-kula` | PN1 + PN2 (rancangan dan Worker push gratis) | #25 |
| #27 | `feat/k7-biaya-anak` → `feat/k4b-ajari-kula` | K6 laporan + K7 biaya per anak | #25 |
| #28 | `feat/l1-foto-struk` → `feat/k7-biaya-anak` | L1 foto struk | #27 |
| #29 | `feat/l2-stimulasi-12-24` → `feat/l1-foto-struk` | L2 stimulasi 12-23 bulan | #28 |
| #30 | `feat/na1-android-plugin` → `feat/l2-stimulasi-12-24` | NA0 + NA1 (app pendamping Android) | #29 |
| #31 | `feat/na2-pendamping-ui` → `feat/na1-android-plugin` | NA2 (layar dan penyaluran) | #30 |
| #23 | `vercel/install-and-configure-vercel-w-w8u25e` → `main` | "Install and configure Vercel Web Analytics" | – |

PR #23 kemungkinan **sudah digantikan #24** (sudah di `main`); cek, lalu tutup bila isinya sama.

## 2. Urutan merge

**Dua ketentuan yang berlaku untuk semua langkah:** merge **dari bawah ke atas**, dan nyalakan "hapus branch setelah merge" supaya GitHub memindahkan base PR di atasnya ke `main` sendiri. Tiap PR gue tulis "ganti base ke `main` setelah yang di bawahnya masuk".

1. **R0.2, R0.3, R0.4** (buka PR dulu; ketiganya tidak saling konflik dan tidak konflik dengan rantai K, hasil uji `git merge-tree`). R0.4 membawa `RILIS-0.md` dan `CEKLIS-HP.md` yang dirujuk langkah deploy di bawah. R0.2 mengubah `package.json`; ia konflik dengan #30 dan #31 (lihat langkah 6).
2. **#25** (K1–K5).
3. **#26** (PN). Bersih terhadap `main` setelah #25.
4. **#27** (K6 + K7). **Konflik** dengan #26 di `src/config/features.ts` dan `src/modules/keuangan/state/FinanceProvider.tsx`: dua-duanya penambahan bersebelahan (flag baru, efek baru), jadi gabungkan kedua sisi. Caranya: di branch `feat/k7-biaya-anak`, `git merge origin/main`, selesaikan dua berkas itu, jalankan `npx tsc --noEmit` dan `npx vitest run`, push. Hasil penyelesaian ikut ke #28, #29, #30, #31 karena mereka bertumpuk di atasnya.
5. **#28** (L1), **#29** (L2). Tanpa konflik baru.
6. **#30** (NA0 + NA1). Konflik tambahan di `.gitignore` dan `package.json` (aturan ignore baru dan dependency `wrangler` lawan Capacitor): gabungkan kedua sisi, lalu `bun install` (lihat bagian 4).
7. **#31** (NA2). Bersih setelah #30.

Pada tiap langkah: `npx tsc --noEmit`, `npx vitest run`, `npm run build`, dan `npm run test:rules` (butuh Java; lihat memori `JDK lokal`).

## 3. Urutan deploy

Hosting produksi belum terkonfirmasi di repo (dugaan Vercel). Semua variabel `VITE_*` diisi di pengaturan build host, bukan di repo.

**A. Deploy app dengan semua flag mati** (setelah merge). Tidak ada perubahan perilaku; ini memastikan build produksi sehat.

**B. Deploy rules dan indeks Firestore** (sekali, dari `main` yang sudah memuat semuanya), setelah `diff` dengan produksi sesuai `RILIS-0.md` bagian 3:

```bash
npx firebase-tools deploy --only firestore:rules,firestore:indexes --project enhanced-airline-rghtt --config firebase.produksi.json
```

- Sudah di produksi (dari deploy sebelumnya): `drafTransaksi`, `aturanKategori`, `catatOtomatis`, `templatPenyedia`.
- **Belum di produksi:** `anakId` (K7), `strukFoto` + `fotoStrukId` + izin `fotoStrukId` pada draf + pengecualian indeks (L1). Semuanya aditif.
- Indeks: bila Console pernah punya indeks manual, `firestore:indexes` menawarkan menghapusnya; jawab **No**.
- **Sebelum flag `fotoStruk` menyala:** cek batas AI shared quota database (klik badge "AI SHARED QUOTA" di Console, atau tab Account & budgets).

**C. Worker push (hanya bila ingin push)**, independen dari Firestore: ikuti `docs/fitur/PUSH-DEPLOY.md` langkah 1–8 (akun Cloudflare gratis, D1, secret VAPID dan HMAC, `ALLOWED_ORIGINS` diisi alamat produksi). Tanpa rules Firestore baru.

**D. Nyalakan flag bertahap** (satu per satu, tes di HP sebelum lanjut; ubah env build lalu deploy ulang). Urutan karena ketergantungan:

| # | Flag (`VITE_FEATURE_...`) | Syarat sebelum dinyalakan | Tes cepat di HP |
|---|---|---|---|
| 1 | `DRAF_TRANSAKSI` | Rules K2 (sudah di produksi) | Perlu dicek terbuka; konfirmasi satu draf |
| 2 | `TAGIHAN` | Rules `catatOtomatis` (sudah) | Buat aturan berulang tanpa catat otomatis; tandai dibayar |
| 3 | `IMPOR_CSV` | #1 | Impor satu CSV asli; cek pratinjau; impor ulang = 0 baru |
| 4 | `TANGKAP_TEKS` | #1; rules `templatPenyedia` (sudah) | Tempel satu notifikasi asli; coba Ajari Kula; (Android) Bagikan ke Kula |
| 5 | `LAPORAN_KEUANGAN` | – | Laporan bulanan dan tahunan terbuka; ekspor Excel |
| 6 | `BIAYA_ANAK` | **Rules `anakId` (langkah B)** | Label anak di form; laporan Biaya per anak |
| 7 | `PUSH_NOTIF` + `PUSH_WORKER_URL` + `VAPID_PUBLIC_KEY` | **Langkah C selesai** | Android: aktifkan, terima notifikasi uji; iPhone: tambah ke Layar Utama dulu |
| 8 | `FOTO_STRUK` | **Rules dan indeks langkah B + cek kuota** | Foto struk di form; lihat kembali; hapus |
| 9 | `ANDROID_PENDAMPING` | Hanya untuk build APK (flag web tidak berpengaruh di luar app Capacitor) | Lihat bagian 5 |

Flag bagian Bayi (`TUMBUH_KEMBANG`, `REVISI_BAYI`, `MPASI`, `RESEP`, `ASISTEN`, `ANIMASI_TUMBUH`, `FOTO_MOMEN`) mengikuti `docs/rilis/CEKLIS-HP.md` (dari R0.4). **`TUMBUH_KEMBANG` untuk anak 12-23 bulan menunggu tinjauan tenaga kesehatan atas konten L2.**

## 4. Sebelum merge: pekerjaan kecil di sisi lu

- `bun install` (atau pasang ulang dependency) setelah merge: `bun.lock` belum diperbarui untuk `wrangler`, `@cloudflare/workers-types`, dan Capacitor.
- Pastikan `.env.local` lokal tidak ikut ke repo; rahasia (VAPID privat, HMAC, keystore) tidak ada di repo.
- Buka PR untuk R0.2, R0.3, R0.4 (gue bisa membukanya), dan putuskan nasib #23.

## 5. App pendamping Android (terpisah dari deploy web)

Tidak di-deploy ke host. Bangun APK di Android Studio dengan JDK 21 (`docs/keuangan/ANDROID-BUILD.md`), pasang manual di HP. **Semua kode Java dan Gradle belum pernah dikompilasi**; kirim galat build ke gue untuk diperbaiki sebelum mengandalkannya.

## 6. Yang belum pernah diuji dengan data atau perangkat asli

CSV asli (K3), notifikasi asli (K4), push ke layanan push sungguhan dan iPhone (PN2), kamera HP untuk foto struk (L1), build Android (NA1/NA2). Semuanya diuji hanya terhadap fixture sintetis atau tiruan; hasil nyata menentukan apakah flag-nya aman dinyalakan untuk semua pengguna.
