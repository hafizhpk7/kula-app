# Audit design system (DS0)

Tanggal: 2026-12-04. Hanya membaca kode; tidak ada kode yang diubah.

**Cara menghitung**: pencarian pola di `src/**/*.tsx` dan `.ts` dengan skrip sekali pakai, tanpa berkas uji (`src/test/`). Angka adalah jumlah string kelas yang cocok dengan pola, bukan jumlah elemen. Pola "kartu" dan "tombol" dicari lewat kombinasi kelas (mis. `rounded-card` + `bg-surface` + `border`), jadi variasi yang ditulis lain tidak ikut terhitung. Anggap angkanya batas bawah.

## 1. Lima temuan teratas

| # | Temuan | Bukti |
|---|---|---|
| 1 | **Kartu ditulis ulang di mana-mana.** Tidak ada komponen `Kartu`. 28 berkas mendefinisikan konstanta `kartu` sendiri, dan ada ±60 string kartu inline lagi. | 88 string kartu di 61 berkas; `shadow-[var(--shadow-card)]` 76× di 56 berkas. Isi konstanta hampir seragam, bedanya hanya padding (`p-5`, `p-4`, tanpa padding), `space-y-3`, `overflow-hidden`, dan satu varian cetak. |
| 2 | **Tombol tidak punya komponen.** Primer, sekunder, dan bahaya ditulis tangan. Tombol bahaya memakai `text-white` karena tidak ada token `danger-fg` (primer punya `primary-fg`). | 346 `<button>` di 90 berkas. Primer 53× dalam 19 kombinasi ukuran/radius/teks. Sekunder 71×. `text-white` 15×, hampir semuanya tombol `bg-danger`. Tinggi minimum campur: 44px (278×) dan 48px (77×). |
| 3 | **Field formulir tidak punya komponen.** Kelas input disalin sebagai konstanta per berkas, dengan variasi kecil. | 102 `<input>` di 43 berkas, 37 `<select>`, 7 `<textarea>`. Sembilan konstanta kelas (`kelasInput`, `inputCls`, `field`) di sembilan berkas; variasinya `border-border` vs `border-border-strong` dan `px-3` vs `px-3.5`. |
| 4 | **Skala tipografi tidak ada.** Ukuran ditulis `text-[Npx]`, hampir tidak ada yang memakai skala Tailwind. Judul bagian disalin 79 kali. | 1.366 pemakaian `text-[Npx]` dengan 21 nilai berbeda. Terbanyak: 13px (429), 14px (356), 12px (269), 15px (140), 16px (104). Skala Tailwind (`text-base`, dst.) hanya 5×. `font-display text-[16px]` 79× di 33 berkas. |
| 5 | **Gelembung ikon dan radius di luar skala.** Pola ikon dalam lingkaran berwarna ditulis ulang, dan saya sendiri menambah duplikat (`KELAS_GELEMBUNG` isinya sama dengan `WARNA` di `UbinFitur.tsx`). Radius di luar skala Laut Kura masih ada. | Gelembung ikon 40× di 25 berkas. Radius di luar `card/control/chip/full`: ±52 pemakaian (`rounded-[6px]` 18×, `rounded-xl` 9×, `rounded` 9×, dst.). |

## 2. Token di `src/index.css`

**Yang ada**: warna (permukaan, teks 3 tingkat, border 2 tingkat, `primary/accent/info/warning/danger` masing-masing dengan `tint` dan `text`), warna modul (`mod-bayi`, `mod-uang` + `fg` dan `tint`), 6 pasang `ubin-*`, `sky/sea/foam` (Laut Kura), `track`, `focus`, `field`. Radius `card` 24 / `control` 16 / `chip` 12. Bayangan `card`, `card-hover`, `popover`, `float`. Font Fredoka (judul) dan DM Sans (isi). Mode gelap lengkap untuk semuanya.

**Tidak dipakai atau hampir tidak dipakai** (di luar `index.css`):

| Token | Temuan |
|---|---|
| `accent-hover` | Tidak dipakai sama sekali. |
| `chart-insurance` | Terdefinisi, tidak ada pemakai di `.ts/.tsx`. |
| `sea-2` | Tidak ada utilitas Tailwind; hanya 1× lewat `var()`. |
| `accent` (utilitas `bg-accent` dst.) | 0 utilitas, hanya 4× lewat `var()` (mis. grafik). |
| `mod-uang-tint`, `mod-bayi-tint` | Masing-masing 1× dan 3×. |
| `focus` | 1×. |
| `figur-*` | Dipakai lewat JS di `modelBayi.ts` dan SVG poster; bukan tidak terpakai. |

**Token yang hilang**: `danger-fg` (lihat temuan 2). Tidak ada token untuk skala tipografi, tinggi kontrol (44/48), maupun jarak.

**Paling banyak dipakai** (utilitas): `text` 742, `text-2` 577, `border` 321, `surface-sunken` 242, `surface` 238, `border-strong` 177, `primary` 149.

## 3. Komponen bersama

`src/components/common/` dan `src/shell/components/`; "dipakai di" = jumlah berkas lain yang menyebut namanya.

| Komponen | Dipakai di | Props utama | Catatan |
|---|---|---|---|
| `BottomSheet` | 38 | `isOpen, onClose, title, titleId, footer, closeLabel` | Pola modal tunggal. Sehat. |
| `PageHeader` | 36 | `title, subtitle, action` | Sehat. |
| `FieldError` | 14 | n/a | |
| `KuraBerenang` (`LautKura`) | 11 | n/a | |
| `AppShell` | 11 | `title, accent, tabs, primaryAction, contextSlot, settings, back` | |
| `EmptyState` | 10 | `title, description, action` | |
| `IconButton` | 9 | n/a | Satu-satunya komponen tombol; hanya ikon. |
| `Lipat` | 8 | `title, summary, defaultOpen, forceOpen` | Menulis ulang gaya kartu sendiri. |
| `PemanduKura` | 7 | n/a | |
| `UbinFitur`, `WARNA` | 6 | `label, to, ikon, warna, lencana` | `WARNA` diduplikasi di `kategoriGaya.ts`. |
| `StatusIndicator`, `CategoryTag` | 5 | n/a | Dari `Badges.tsx`. |
| `ZonaBahaya`, `KulaLogo`, `Toast` | 3 sampai 4 | n/a | |
| `StatusBadge` | 2 | n/a | |
| `GratisBadge`, `ScheduleStatusBadge` | 0 | n/a | Dicek dengan pencarian nama di seluruh `src/`: tidak ada pemakai di luar `Badges.tsx`. Kandidat dihapus. |

**Tidak ada** di `common/`: `Kartu`, `Tombol`/`Button`, `Input`/`Select`/`Textarea`, `Lencana` yang dipakai luas, `BarProgres`, gelembung ikon, baris daftar, banner.

## 4. Pola yang ditulis ulang

Urut dari yang paling banyak salinannya.

| Pola | Salinan | Berkas | Variasi yang terlihat |
|---|---|---|---|
| Ukuran teks `text-[Npx]` | 1.366 | n/a | 21 nilai berbeda |
| `<button>` tulis tangan | 346 | 90 | primer 53 / sekunder 71 / bahaya ±15 |
| `<input>` | 102 | 43 | 9 konstanta kelas, 2 gaya border |
| Kartu (`rounded-card` + `bg-surface` + `border`) | 88 | 61 | 28 konstanta `kartu` lokal; padding `p-5`/`p-4`/tanpa |
| Judul bagian `font-display text-[16px]` | 79 | 33 | |
| Tombol sekunder pil | 71 | 52 | |
| Tombol primer pil | 53 | 40 | 19 kombinasi ukuran/radius/teks |
| Gelembung ikon | 40 | 25 | |
| `<select>` | 37 | 19 | |
| Daftar berbaris `divide-y divide-border` | 37 | 32 | |
| Banner tint (`bg-*-tint` + `border` + radius) | 19 | 17 | info, peringatan, bahaya |
| Bar progres (`role="progressbar"`) | 9 | 8 | tinggi 10 sampai 12px; warna status ditulis tangan di tiap tempat |
| Tautan aksi (`text-primary-text hover:underline`) | 8 | 7 | |
| Skeleton `animate-pulse` | 6 | 5 | bentuk berbeda-beda |
| Label kecil kapital `uppercase tracking-wider` | 6 | 6 | |
| Tautan "Lihat semua" | 4 (tanpa tes) | 3 | teks dan panah ditulis tangan |

Format uang sudah terpusat: `formatRupiah` dipanggil 90× di 18 berkas. Aturan tanda +/− untuk nol belum terpusat (saya tambahkan manual di `RingkasanPage`).

## 5. Nilai mentah

| Hal | Temuan |
|---|---|
| Warna hex/rgb di `.ts/.tsx` | 34 di 9 berkas. 24 di antaranya seni maskot 3D/poster (`KulaMascotPoster`, `modelBayi`, `KulaMascot`, `PosterGerakan`): wajar. Sisanya sudah dicek satu per satu: `AuthScreen.tsx` (4) adalah warna merek logo Google (wajar), `ThemeContext.tsx` (2) warna bilah status browser, `kompres.ts` (1) latar kanvas putih untuk kompres foto (wajar). Yang layak jadi token: `Tur.tsx` (scrim `rgba(13,59,74,0.6)`, nilainya sama dengan `--scrim` terang, tapi tidak mengikuti mode gelap) dan `KulaLogo.tsx` (`dark:bg-[#FAF7F2]`). |
| Warna Tailwind bawaan | `text-white` 15×, `bg-white` 2×, `bg-sky` 2×; tidak ada `slate/gray/red-500` dan sejenisnya. Bersih selain `text-white`. |
| Gaya warna inline (`style={{ color/background/border }}`) | 9. Sebagian memang dinamis (mis. lebar bar atau warna bar kategori). |
| Radius | `full` 301, `control` 192, `card` 106, `chip` 30; di luar skala ±52 (lihat temuan 5). |
| Bayangan | `shadow-card` 76; `shadow` polos 9× (bayangan bawaan Tailwind, di luar token); `float` 3, `popover` 2, `card-hover` 1. |
| Berat font | `medium` 415, `semibold` 271, `bold` 25, `normal` 4. |
| Target sentuh | `min-h-[44px]` 278, `[48px]` 77, `[52px]` 13, `[56px]` 11, `[64px]` 5, `[72px]` 4. Tidak ada aturan tertulis kapan 44 dan kapan 48. |

## 6. Usulan pola untuk dijadikan komponen

**Keputusan (2026-12-04): DS2 mencakup `Kartu`, `Tombol`, dan `Field` (nomor 1 sampai 3).** Nomor 4 sampai 7 ditunda.

Urutan saya berdasarkan jumlah salinan dan risiko:

1. **`Kartu`** (varian: biasa, tanpa padding, sorot, peringatan). Salinan terbanyak, risiko rendah.
2. **`Tombol`** (primer, sekunder, bahaya; ukuran 44 dan 48) plus token `danger-fg`. Dampak terbesar, tapi 346 tombol berarti migrasi paling lebar: sebaiknya bertahap, mulai dari yang bentuknya pil.
3. **`Field`** (Input, Select, Textarea dengan label dan galat). Menyatukan 9 konstanta.
4. **`IkonKategori`/gelembung ikon**, termasuk menyatukan `KELAS_GELEMBUNG` dengan `WARNA`.
5. **Skala tipografi**: bukan komponen; token ukuran teks (12/13/14/15/16/18 sebagai enam langkah utama) dan judul bagian (`JudulBagian`).
6. **`BarProgres`** (status ok/hampir/lewat dengan label) dan **`Banner`** (info/peringatan/bahaya).
7. Hapus `GratisBadge` dan `ScheduleStatusBadge` (tidak ada pemakai di kode).

## 7. Yang tidak saya periksa

- Tampilan visual tiap halaman (audit ini hanya dari kode).
- Berkas uji (`src/test/`) tidak ikut dihitung.
- Ketidakkonsistenan jarak (`p-*`, `gap-*`, `space-y-*`): belum dihitung; bisa ditambahkan di DS1 kalau perlu.
- Kontras warna: sudah ada di `docs/ux/CONTRAST-SESI2.md` dan `CONTRAST-SESI6.md`; tidak diulang di sini.
