# Kula 9: Design system ringan

Isi: keputusan desain, prompt dasar, lalu 6 sesi untuk Claude Code (DS0 sampai DS5). Satu sesi = satu commit kelompok, lalu `/clear`. Jangan lompat sesi. Sesi bertanda **STOP** menunggu persetujuan gua sebelum lanjut.

## Kenapa

Fondasinya sudah ada (token di `src/index.css`, komponen di `src/components/common/`), tapi pola yang sama mulai ditulis ulang di tiap halaman. Contoh yang sudah ketahuan:
- Gaya kartu `bg-surface rounded-card border border-border p-5 shadow-[var(--shadow-card)]` disalin sebagai konstanta `kartu` di `RingkasanPage` dan `TurKeuangan`, dan ditulis inline di `TagihanMingguIni` dan `Lipat`.
- `KELAS_GELEMBUNG` di `src/modules/keuangan/utils/kategoriGaya.ts` sama isinya dengan `WARNA` di `UbinFitur.tsx`.
- Ikon dalam gelembung berwarna, bar progres anggaran, dan tautan "Lihat semua →" ditulis tangan di beberapa tempat.

Tujuannya **mengurangi salinan dan mencatat aturan yang sudah berlaku**, bukan bikin tampilan baru.

## Keputusan desain (sudah gua ambil, bisa lu ubah sebelum mulai)

| Hal | Keputusan | Alasan |
|---|---|---|
| Skala | Design system **ringan**: `DESIGN.md` + beberapa komponen inti + halaman katalog. Bukan library terpisah, bukan paket npm. | Satu produk, tim kecil. |
| Token | Tetap di `src/index.css` (CSS variable + Tailwind v4). Tidak pindah ke JSON/Style Dictionary. Token baru hanya kalau audit menemukan nilai mentah yang berulang. | Sudah jalan, mode gelap sudah benar. |
| Katalog | Halaman `/dev/komponen` buatan sendiri, hanya tampil di mode dev (`import.meta.env.DEV`), tidak masuk bundel produksi. **Tanpa Storybook.** | Dependency besar, tidak perlu. |
| Penamaan | Bahasa Indonesia, mengikuti yang ada (`Lipat`, `UbinFitur`, `PemanduKura`): `Kartu`, `Lencana`, `BarProgres`, `IkonKategori`, dst. | Konsisten dengan repo. |
| Migrasi | **Tampilan tidak berubah** saat migrasi. Dibuktikan dengan screenshot sebelum/sesudah di 430px dan 1280px, terang dan gelap. Perbedaan yang disengaja dicatat dan ditanyakan. | Refactor, bukan redesign. |
| Penjaga | Skrip cek ringan (tanpa dependency) yang menandai warna hex di `.tsx` dan string kelas kartu yang ditulis ulang, plus aturan di `CLAUDE.md`. | Supaya tidak bocor lagi. |

## Prompt dasar (tempel di awal tiap sesi)

> Konteks: Kula (PWA keluarga Indonesia: Bayi, Keuangan, Keluarga; React 19, Tailwind v4, token di `src/index.css`). Tugas rangkaian ini: design system ringan. **Repo adalah satu-satunya sumber kebenaran**: periksa dulu apa yang sudah ada di `src/components/common/`, `src/index.css`, `docs/ux/` (terutama `GLOSSARY.md`, `DEVIATIONS.md`, `CONTRAST-*.md`) sebelum mengusulkan apa pun.
>
> **Aturan:**
> - Kerjain **hanya sesi yang gua sebut**. Berhenti di akhir sesi dengan ringkasan maks 10 baris.
> - **Jangan implementasi sebelum gua setuju** di sesi yang bertanda STOP. Usulan dulu (API komponen, isi DESIGN.md, daftar migrasi), tunggu jawaban gua, baru tulis kode.
> - **Jangan install dependency** tanpa tanya (nama, lisensi, ukuran, alasan). Jangan deploy, jangan push, jangan merge, jangan ubah `firestore.rules`.
> - Jangan ubah tampilan saat migrasi. Kalau perlu beda, sebut di ringkasan dan tanya.
> - Jangan bikin komponen yang hampir sama dengan yang sudah ada. Perluas yang ada (props/varian) kalau bisa.
> - Aksesibilitas tetap: kontras teks ≥ 4.5:1 dan elemen grafis ≥ 3:1 di terang dan gelap, target sentuh ≥ 44px, status tidak hanya lewat warna, fokus terlihat, hormati `prefers-reduced-motion`.
> - Teks antarmuka Bahasa Indonesia sesuai `docs/ux/GLOSSARY.md`.
> - Di akhir sesi: `tsc --noEmit`, `vitest run`, build hijau. Satu commit per kelompok perubahan. Jangan baca `bun.lock`, `dev-dist`, `hashes.txt`.

## DS0: Audit (Sonnet 5.5, read-only)

> Kerjain **DS0**. Jangan ubah kode.
> 1. Inventaris token di `src/index.css`: warna (peran, mode gelap), radius, bayangan, font, ukuran teks yang dipakai. Tandai token yang tidak pernah dipakai.
> 2. Inventaris komponen di `src/components/common/` dan komponen per modul yang dipakai lintas halaman: nama, props, di mana dipakai.
> 3. Cari pola yang ditulis ulang: kartu, tombol (primer, sekunder, pil), chip/lencana, bar progres, gelembung ikon, baris daftar (ikon + judul + subjudul + angka), tautan "Lihat semua", banner info/peringatan, skeleton loading. Untuk tiap pola: jumlah salinan, berkas, dan variasinya.
> 4. Cari nilai mentah: warna hex/rgb di `.tsx`, ukuran teks `text-[..px]` (kelompokkan, ini calon skala tipografi), jarak dan radius yang tidak lewat token.
> 5. Tulis ke `docs/design-system/AUDIT.md` (tabel, urut dari yang paling banyak salinannya).
>
> Berhenti dan kasih 5 temuan teratas.

**STOP.** Baca AUDIT.md. Pilih pola mana yang mau dijadikan komponen.

## DS1: DESIGN.md (Opus 5.5)

> Kerjain **DS1**. Tulis **draf** `DESIGN.md` di root, lalu berhenti untuk gua review. Isinya mencatat yang sudah berlaku (dari kode dan `docs/ux/`), bukan aturan baru:
> - Prinsip (maks 5, dari karakter Kula yang sudah ada: tenang, hangat, jelas untuk orang tua yang sibuk).
> - Warna: peran (`primary`, `accent`, `info`, `warning`, `danger`), warna modul (`mod-bayi`, `mod-uang`) dan kapan dipakai, ubin, aturan kontras, mode gelap.
> - Tipografi: Fredoka untuk judul dan angka besar, DM Sans untuk isi; skala ukuran dari audit (usulkan dibulatkan ke 5 sampai 7 langkah).
> - Jarak, radius (`card`, `control`, `chip`), bayangan (kapan kartu boleh punya bayangan).
> - Ikon: lucide, ukuran dan stroke yang dipakai, ikon kategori keuangan.
> - Pola: kartu, kartu sorot, daftar, angka uang (+/−, tanpa tanda untuk nol), bar progres dan warnanya per status, keadaan kosong/loading/error.
> - Gerak: yang dipakai sekarang dan batasnya.
> - Tautan ke `GLOSSARY.md` untuk suara dan istilah.
>
> Tiap aturan menyebut sumbernya (berkas atau dokumen). Kalau ada yang bertentangan antar halaman, jangan pilih sendiri: daftar di bagian "Perlu diputuskan".

**STOP.** Review DESIGN.md, jawab bagian "Perlu diputuskan".

## DS2: Komponen inti (Opus 5.5 untuk API, Sonnet 5.5 untuk kode)

> Kerjain **DS2**.
> 1. **Usulan dulu, jangan langsung kode**: untuk tiap komponen yang gua pilih di DS0, tulis kontraknya (nama, props, varian, keadaan, aksesibilitas, contoh pemakaian) di `docs/design-system/KOMPONEN.md`. Calon: `Kartu` (biasa, sorot, peringatan, info; dengan judul dan aksi opsional), `Lencana`/`Chip` (perluas `Badges.tsx` kalau bisa), `BarProgres` (status ok/hampir/lewat, label wajib), `IkonKategori` (gabungkan `KELAS_GELEMBUNG` dan `WARNA` jadi satu sumber), `BarisDaftar`, `TautanAksi` ("Lihat semua →").
> 2. Berhenti dan tunggu persetujuan gua untuk kontraknya.
> 3. Setelah disetujui: buat komponennya, test (render tiap varian, peran ARIA, label), dan halaman katalog `/dev/komponen` (hanya dev) yang menampilkan semua varian di terang dan gelap.
> 4. Belum migrasi halaman mana pun di sesi ini.

**STOP** dua kali: setelah kontrak, dan setelah katalog jadi (cek katalog di browser).

## DS3: Migrasi modul Keuangan (Sonnet 5.5)

> Kerjain **DS3**. Ganti salinan pola di `src/modules/keuangan/` dengan komponen DS2, mulai dari `RingkasanPage`, lalu Transaksi, Anggaran, Tabungan, dan komponen pendukungnya.
> - Screenshot sebelum dan sesudah tiap halaman (430px dan 1280px, terang dan gelap) memakai data contoh. Simpan di `docs/design-system/migrasi/` atau scratchpad, sebut lokasinya. Harus identik; beda yang disengaja dicatat.
> - Hapus konstanta `kartu` lokal dan `KELAS_GELEMBUNG` setelah tidak dipakai.
> - Satu commit per halaman.

## DS4: Migrasi Bayi, Keluarga, dan shell (Sonnet 5.5)

> Kerjain **DS4**. Sama seperti DS3 untuk `src/modules/bayi/`, modul Keluarga, `src/shell/`, dan `src/modules/tur/`. Halaman yang polanya sangat khusus boleh dibiarkan, tulis alasannya di ringkasan.

## DS5: Penjaga (Sonnet 5.5)

> Kerjain **DS5**.
> 1. Skrip `scripts/cek-desain.mjs` (tanpa dependency): tandai warna hex/rgb di `.tsx` (kecuali daftar pengecualian bertulis alasan), dan string kelas kartu/tombol yang ditulis ulang di luar komponennya. Masukkan ke `npm run lint`.
> 2. Tambah ke `CLAUDE.md`: UI baru memakai komponen dari `DESIGN.md`/katalog; komponen baru hanya kalau polanya muncul di ≥ 2 tempat, dan didaftarkan di katalog serta `KOMPONEN.md`.
> 3. Perbarui `DESIGN.md` dengan komponen yang akhirnya ada.
