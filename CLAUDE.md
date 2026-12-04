# CLAUDE.md · Kula

Panduan singkat untuk agen yang mengubah kode di repo ini. Detail ada di berkas yang disebut; jangan menyalin isinya ke sini.

## Antarmuka

- **Pakai komponen yang sudah ada.** Kartu, tombol, dan isian formulir memakai `Kartu`, `Tombol`/`TautanTombol`, `Field` + `Isian`/`Pilihan`/`IsianPanjang`, `Halaman` (kerangka isi halaman: judul, lebar, tautan induk, memuat, galat), `BarProgres`, `Banner`, dan `GelembungIkon` dari `src/components/common/`. Daftar lengkap dan aturannya ada di `DESIGN.md` (bagian 6 dan "Komponen") dan katalog hidup `/dev/komponen` (`src/shell/pages/KatalogKomponen.tsx`, hanya di mode dev). Kontrak props: `docs/design-system/KOMPONEN.md`.
- **Jangan menulis ulang kelas kartu atau tombol** (`rounded-card bg-surface border …`, `rounded-full bg-primary text-primary-fg …`) di luar komponennya. Perluas komponen lewat props atau varian bila bentuknya kurang.
- **Komponen baru hanya bila polanya muncul di ≥ 2 tempat.** Bila lolos, daftarkan di katalog (`KatalogKomponen.tsx`), di `docs/design-system/KOMPONEN.md`, dan di bagian "Komponen" `DESIGN.md`, dengan tes di `src/test/design_system.test.tsx`. Satu pemakaian saja tetap ditulis di tempatnya.
- **Warna lewat token** (`bg-primary`, `text-danger-text`, `var(--…)`), tidak ada hex atau `rgb()` di `.tsx`. Pengecualian (logo merek, kanvas, SVG ilustrasi) ditulis di `scripts/cek-desain.mjs` dengan alasan.
- **Aksesibilitas tetap**: teks ≥ 4,5:1 dan elemen grafis ≥ 3:1 di terang dan gelap, target sentuh ≥ 44px, status tidak hanya lewat warna, fokus terlihat, hormati `prefers-reduced-motion`.
- **Teks antarmuka Bahasa Indonesia** sesuai `docs/ux/GLOSSARY.md`.

## Penjaga

`npm run lint` menjalankan `tsc` dan `node scripts/cek-desain.mjs`. Penjaga gagal bila ada warna literal di luar daftar pengecualian, atau bila jumlah kartu, tombol, atau pembungkus halaman yang ditulis manual di sebuah berkas naik melewati `scripts/cek-desain.baseline.json`. Setelah memigrasikan sisa lama ke komponen, jalankan `node scripts/cek-desain.mjs --perbarui` supaya angka baru terkunci. Jangan menaikkan baseline untuk meloloskan kode baru.

## Sebelum selesai

`npx tsc --noEmit`, `npx vitest run`, dan build hijau. Jangan ubah `firestore.rules`, skema Firestore, atau `**/repository/*` tanpa persetujuan. `docs/kula-admin-token.txt` tidak pernah di-commit.
