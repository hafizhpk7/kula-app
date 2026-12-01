# Kula · Tumbuh sekeluarga

Kula adalah aplikasi web (PWA) untuk keluarga: merawat anak yang bertumbuh dan mengatur keuangan rumah tangga di satu tempat yang tenang. Bahasa antarmuka Indonesia.

## Isi aplikasi saat ini

Modul didaftarkan di `src/modules/registry.ts` dan dibuka dari Beranda Kula (Launcher).

**Bayi** (`src/modules/bayi`)
- Jadwal dan catatan imunisasi 0–5 tahun menurut panduan IDAI dan Kemenkes, status (selesai, terjadwal, terlambat), biaya vaksin dengan tiga skenario (pribadi/asuransi, BPJS, campuran).
- Banyak profil anak. Mode pribadi (data di akun sendiri) dan mode keluarga (data dibagi dengan anggota keluarga).
- Di balik flag: Tumbuh kembang (KPSP, milestone, pertumbuhan), Jurnal momen dan foto, MPASI dan resep, Asisten Tahap 1 tanpa LLM, ilustrasi gerakan 3D.

**Keuangan Keluarga** (`src/modules/keuangan`)
- Catat pemasukan dan pengeluaran, anggaran per kategori, dompet, tujuan tabungan, transaksi berulang, ekspor Excel. Pribadi, keluarga, atau mode tamu.

Konten kesehatan bersumber dari dokumen di `docs/sumber/` dan ditandai "menunggu tinjauan tenaga kesehatan" selama `perluReview: true`. Aplikasi ini bukan pengganti tenaga kesehatan.

## Flag fitur

Semua fitur baru mati secara bawaan, termasuk di build produksi. Flag dibaca dari variabel `VITE_FEATURE_*` saat build (`src/config/features.ts`). Nilai harus persis `true`.

| Flag | Variabel | Isi |
|---|---|---|
| `revisiBayi` | `VITE_FEATURE_REVISI_BAYI` | Navigasi 4 slot, Beranda baru, halaman Lainnya |
| `tumbuhKembang` | `VITE_FEATURE_TUMBUH_KEMBANG` | Kunjungan, Tumbuh kembang, Jurnal momen, Ringkasan dokter |
| `mpasi` | `VITE_FEATURE_MPASI` | Tahap makan, catatan makan, makanan yang sudah dicoba |
| `resep` | `VITE_FEATURE_RESEP` | Katalog resep MPASI dari Buku KIA (saran dari catatan makan butuh `mpasi`) |
| `asisten` | `VITE_FEATURE_ASISTEN` | Asisten Tahap 1: cari konten bersumber, masak dari bahan, untuk dokter |
| `animasiTumbuh` | `VITE_FEATURE_ANIMASI_TUMBUH` | Ilustrasi gerakan 3D (halaman pratinjau) |
| `fotoMomen` | `VITE_FEATURE_FOTO_MOMEN` | Foto di Momen. Butuh rules dan indeks sudah di-deploy dan database yang kuota gratisnya jelas |

Menyalakan di mesin lokal: buat `.env.local` (diabaikan git), mis.

```bash
VITE_FEATURE_REVISI_BAYI=true
VITE_FEATURE_TUMBUH_KEMBANG=true
```

Lalu mulai ulang `npm run dev`. Contoh lengkap ada di `.env.example`. Urutan menyalakan di produksi dan cara build produksi menerima flag akan ditulis di `docs/rilis/` (sesi R0.4).

## Setup di macOS

Prasyarat: Node.js 22 atau lebih baru (dan `npm`), atau [Bun](https://bun.sh). Lockfile resmi repo adalah `bun.lock`.

```bash
git clone <url-repo> kula-app
cd kula-app
npm install        # atau: bun install
npm run dev        # http://localhost:3000
```

Catatan: Bun tidak wajib untuk menjalankan aplikasi, tes, atau build. `npm install` tidak membuat lockfile yang dicatat repo (`package-lock.json` tidak dipakai). Setelah mengubah dependency, perbarui `bun.lock` dengan `bun install`.

### Emulator Firebase (data lokal, tidak menyentuh produksi)

Emulator butuh **Java (JDK 21 atau lebih baru)**. Cek dengan `java -version`. Kalau belum ada, mis. lewat Homebrew:

```bash
brew install --cask temurin
```

Kalau Java dipasang manual di folder sendiri, atur `JAVA_HOME` dan `PATH` sebelum menjalankan emulator dan tes rules, mis.:

```bash
export JAVA_HOME=~/Tools/jdk/<nama-folder-jdk>/Contents/Home
export PATH="$JAVA_HOME/bin:$PATH"
```

Tiga terminal:

```bash
npm run emulators        # 1) Auth :9099 dan Firestore :8080 (proyek demo-growbang)
npm run seed:emulator    # 2) buat akun uji dan keluarganya (kata sandi acak di .env.emulator.local)
npm run dev:emulator     # 3) http://127.0.0.1:3100
```

Data emulator hilang tiap emulator dimatikan; jalankan `seed:emulator` lagi setelah menyalakannya. Detail ada di komentar `scripts/seed-emulator.mjs`.

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan di port 3000 |
| `npm run dev:emulator` | Server pengembangan terhubung ke emulator, port 3100 |
| `npm test` | Seluruh tes unit dan komponen (Vitest, jsdom) |
| `npm run test:rules` | Tes Firestore rules di emulator (butuh Java) |
| `npm run lint` | Pemeriksaan tipe (`tsc --noEmit`) |
| `npm run build` | Validasi konten lalu build produksi ke `dist/` |
| `npm run preview` | Menyajikan hasil build |
| `npm run validasi:konten` | Validasi berkas konten kesehatan (jalan otomatis sebelum build) |

Sebelum menyerahkan perubahan: `npm run lint`, `npm test`, `npm run build` harus hijau; kalau menyentuh `firestore.rules`, jalankan juga `npm run test:rules`.

## Firebase produksi

- Proyek dan konfigurasi klien: `firebase-applet-config.json`. Produksi memakai database **bernama** (lihat `firestoreDatabaseId`); emulator memakai `(default)`.
- Rules dan indeks: `firestore.rules`, `firestore.indexes.json`. Deploy ke produksi selalu dengan `--config firebase.produksi.json` (menunjuk database bernama). Langkah lengkap, pencadangan, dan cara mundur: [`docs/rilis/RILIS-0.md`](docs/rilis/RILIS-0.md).
- Jangan menaruh rahasia di variabel `VITE_*`: nilainya masuk ke bundel yang dikirim ke peramban.

## Peta dokumen

| Folder | Isi |
|---|---|
| `docs/rilis/` | Langkah rilis dan deploy (RILIS-0) |
| `docs/fitur/` | Skema, usulan, arsitektur, peta animasi, rancangan fitur |
| `docs/ux/` | Spesifikasi UX, audit, kontras, glosarium, penyimpangan dari spesifikasi |
| `docs/prompts/` | Prompt kerja per sesi dan roadmap |
| `docs/sumber/` | Dokumen sumber kesehatan (PDF besar tidak masuk git; lihat `MANIFEST.md`) |

Struktur UX: semua modul memakai satu kerangka (`AppShell`): bar atas, nav bawah di HP, sidebar di layar lebar, satu aksi utama per layar, lembar bawah (`BottomSheet`) untuk form. Spesifikasi di [`docs/ux/UX-REDESIGN.md`](docs/ux/UX-REDESIGN.md), penyimpangan di [`docs/ux/DEVIATIONS.md`](docs/ux/DEVIATIONS.md).

## Analitik

Hitungan kunjungan halaman memakai Vercel Web Analytics (`src/analytics.tsx`), tanpa data anak.
