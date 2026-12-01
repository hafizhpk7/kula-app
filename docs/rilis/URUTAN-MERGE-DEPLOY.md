# Urutan merge dan deploy (roadmap opsi B)

Dibuat 2026-12-01 dari `origin/main` = `1aeb079` (merge PR #24); **diperbarui 2026-12-01** setelah sebagian besar PR di-merge (bagian 1 dan 2 menggambarkan kondisi terbaru, `origin/main` = merge PR #32). Semua fitur baru di balik flag **default mati**, jadi merge ke `main` tidak mengubah perilaku app sampai flag dinyalakan di build.

## 1. Status PR

**Sudah di-merge ke `main` (2026-12-01, dengan merge commit):**

| PR | Isi |
|---|---|
| #33 | R0.2: dependency, tes maskot 3D, README, `dev-dist` dan `hashes.txt` keluar dari git |
| #34 | R0.3: A11Y form, `savePreferences` keluarga, "hari ini" WIB, tes rules `appData` |
| #35 | R0.4 + isi R0.1: `RILIS-0.md`, `CEKLIS-HP.md`, label tinjauan MPASI |
| #25 | K1-K5: audit, Perlu dicek, impor CSV, tempel teks, Ajari Kula, tagihan |
| #27 | K6 laporan + K7 biaya per anak |
| #28 | L1 foto struk |
| #26 | PN1 + PN2: rancangan dan Worker push gratis (konflik dengan `main` digabung: `.gitignore`, `package.json`, `features.ts`, `FinanceProvider.tsx`) |
| #39 | Tes keuangan: tanggal uji tidak bergantung pada hari berjalan (tes lama gagal pada tanggal 1-9) |
| #40 | Hapus symlink `node_modules` yang tidak sengaja ter-commit lewat merge #26 |
| #41 | NA0-NA2: app pendamping Android, dipindah ke atas `main` tanpa rantai L2 (menggantikan #30 dan #31) |
| #32 | Dokumen ini |

**Ditutup:** #30 dan #31 (digantikan #41).

**Masih terbuka:**

| PR | Branch → base | Isi | Catatan |
|---|---|---|---|
| #29 | `feat/l2-stimulasi-12-24` → `feat/l1-foto-struk` | L2 stimulasi 12-23 bulan | **Ditahan.** Base sudah ter-merge: ganti base ke `main` |
| #36 | `feat/l2b-stimulasi-24-35` → `feat/l2-stimulasi-12-24` | L2b stimulasi 24-35 bulan | Ditahan, bertumpuk di #29 |
| #37 | `feat/l2c-stimulasi-36-72` → `feat/l2b-stimulasi-24-35` | L2c stimulasi 36-72 bulan | Ditahan, bertumpuk di #36 |
| #38 | `feat/l2d-catatan-sentuhan-aman` → `feat/l2c-stimulasi-36-72` | L2d catatan keselamatan sentuhan aman | Ditahan, bertumpuk di #37 |
| #23 | `vercel/install-and-configure-vercel-w-w8u25e` → `main` | "Install and configure Vercel Web Analytics" | Kemungkinan **sudah digantikan #24** (sudah di `main`); cek, lalu tutup bila isinya sama |

**Mengapa #29 dan #36-#38 ditahan:** flag `VITE_FEATURE_TUMBUH_KEMBANG` di production **menyala**. Begitu konten stimulasi 12-72 bulan masuk `main` dan di-deploy, anak umur itu langsung melihatnya, padahal semua butirnya `perluReview: true` dan belum ditinjau tenaga kesehatan. Merge hanya setelah tinjauan selesai (atau flag dimatikan lebih dulu).

## 2. Urutan merge yang tersisa

Hasil `git merge-tree` terhadap `main` saat ini: keempat branch (#29, #36, #37, #38) **tanpa konflik**.

1. **#29** (L2): ganti base ke `main`, merge. Commit tes tanggal di dalamnya sama dengan #39; git menganggapnya sudah diterapkan.
2. **#36**, lalu **#37**, lalu **#38**: tiap kali ganti base ke `main` setelah yang di bawahnya masuk (atau nyalakan "hapus branch setelah merge" agar GitHub memindahkan base sendiri).
3. Pada tiap langkah: `npx tsc --noEmit`, `npx vitest run`, `npm run build`. **Satu-satunya check di GitHub adalah "Vercel Preview Comments"; tes tidak berjalan di CI**, jadi jalankan tes sendiri.

Catatan dari merge hari ini:
- Gunakan `git add <berkas>`, bukan `git add -A`, di worktree yang memakai symlink `node_modules` (kesalahan itu yang menyebabkan #40).
- Pola `.gitignore` `node_modules/` hanya cocok dengan folder; kini ada juga `node_modules`.

## 3. Urutan deploy

Hosting produksi belum terkonfirmasi di repo (dugaan Vercel). Semua variabel `VITE_*` diisi di pengaturan build host, bukan di repo.

**A. Deploy app dengan semua flag baru mati** (setelah merge). Tidak ada perubahan perilaku; ini memastikan build produksi sehat. Merge ke `main` kemungkinan memicu deploy otomatis (dugaan Vercel); cek build di dashboard host.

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

Flag bagian Bayi (`TUMBUH_KEMBANG`, `REVISI_BAYI`, `MPASI`, `RESEP`, `ASISTEN`, `ANIMASI_TUMBUH`, `FOTO_MOMEN`) mengikuti `docs/rilis/CEKLIS-HP.md` (dari R0.4). **`TUMBUH_KEMBANG` sudah menyala di production.** Konten L2-L2d (12-72 bulan) dan catatan keselamatan sentuhan aman (36-72 bulan) menunggu tinjauan tenaga kesehatan; jangan di-merge sebelum itu (bagian 1).

## 4. Yang masih di sisi lu

- `bun install` (atau pasang ulang dependency): `bun.lock` belum diperbarui untuk `wrangler`, `@cloudflare/workers-types`, dan Capacitor.
- Cek build production di dashboard host setelah merge hari ini.
- Deploy rules dan indeks (bagian 3B), lalu Worker push (3C) bila ingin push.
- Pastikan `.env.local` lokal tidak ikut ke repo; rahasia (VAPID privat, HMAC, keystore) tidak ada di repo.
- Tinjauan tenaga kesehatan atas konten L2-L2d (`docs/fitur/STIMULASI-12-24.md`, `STIMULASI-24-35.md`, `STIMULASI-36-72.md`, `CATATAN-SENTUHAN-AMAN.md`), lalu putuskan dua butir keselamatan yang ditinggal di `STIMULASI-36-72.md` dan nasib #23.

## 5. App pendamping Android (terpisah dari deploy web)

Kode sudah di `main` (#41), di balik flag `androidPendamping`. Tidak di-deploy ke host. Bangun APK di Android Studio dengan JDK 21 (`docs/keuangan/ANDROID-BUILD.md`), pasang manual di HP. **Semua kode Java dan Gradle belum pernah dikompilasi**; kirim galat build ke gue untuk diperbaiki sebelum mengandalkannya.

## 6. Yang belum pernah diuji dengan data atau perangkat asli

CSV asli (K3), notifikasi asli (K4), push ke layanan push sungguhan dan iPhone (PN2), kamera HP untuk foto struk (L1), build Android (NA1/NA2). Semuanya diuji hanya terhadap fixture sintetis atau tiruan; hasil nyata menentukan apakah flag-nya aman dinyalakan untuk semua pengguna.
