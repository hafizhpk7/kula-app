# DESIGN.md · Kula

> **Status: berlaku (DS5).** Dokumen ini mencatat yang berlaku di kode dan di `docs/ux/`. Komponen `Kartu`, `Tombol`, `Field` sudah ada dan dipakai; bagian "Komponen" di bawah memuat daftar dan status migrasinya. Keputusan di bagian "Keputusan" dijawab Claude atas delegasi pemilik produk (2026-12-04) dan **bisa diubah** saat review. Penjaga `scripts/cek-desain.mjs` (di `npm run lint`) menjaga warna dan kartu/tombol agar tidak kembali ditulis manual.
>
> Sumber utama: `src/index.css` (token), `src/components/common/` dan `src/shell/components/` (komponen), `docs/ux/UX-REDESIGN.md`, `docs/ux/GLOSSARY.md`, `docs/ux/CONTRAST-SESI2.md`, `docs/ux/CONTRAST-SESI6.md`, `docs/ux/DEVIATIONS.md`, `docs/design-system/AUDIT.md`.

## 1. Prinsip

Lima prinsip, ditarik dari apa yang sudah dikerjakan; bukan slogan baru.

1. **Tenang dan hangat, bukan ramai.** Tema "Laut Kura": langit pucat, maskot kura-kura, judul bulat. Perayaan hanya di momen senang; galat dan hapus tidak hangat. *(GLOSSARY "Gaya"; komentar `index.css`; `Perayaan`)*
2. **Untuk dua orang tua yang sibuk, di HP dulu.** Aksi tersering (catat transaksi, tandai imunisasi) harus dekat jempol, layar 320 sampai 430px. *(UX-REDESIGN, asumsi dan keputusan 8)*
3. **Konten dulu; yang padat dilipat.** Filter dan rincian dilipat ke `Lipat` atau lembar; tidak ada fitur yang hilang diam-diam. *(UX-REDESIGN keputusan 10 sampai 11, bagian 0)*
4. **Status tidak hanya lewat warna.** Selalu ikon dan teks; angka uang memakai angka tabular. *(UX-REDESIGN bagian 0; GLOSSARY "Status waktu"; CONTRAST-SESI6)*
5. **Satu kata untuk satu hal.** Istilah dan nada mengikuti glosarium; sentence case; sapaan "Anda". *(GLOSSARY)*

## 2. Warna

Semua warna lewat token CSS (`var(--…)`) dan utilitas Tailwind yang dipetakan di blok `@theme` `src/index.css`. Tidak ada hex di komponen. Di modul Keuangan ini dijaga tes (`src/test/keuangan/static.test.ts`, T-ARCH-3: tanpa hex dan tanpa palet Tailwind `red-500` dst.).

### Peran

| Peran | Token | Dipakai untuk |
|---|---|---|
| Permukaan | `bg`, `bg-sidebar`, `surface`, `surface-sunken` | Latar halaman, sidebar, kartu, area cekung (isian, baris tersorot) |
| Teks | `text` (utama), `text-2` (penunjang), `text-3` (petunjuk/placeholder) | Tiga tingkat; `text-3` jarang (13×) |
| Batas | `border` (halus), `border-strong`, `field` (batas isian dan bar) | `field` khusus komponen yang perlu ≥ 3:1 |
| Primer | `primary`, `primary-hover`, `primary-fg`, `primary-tint`, `primary-text` | Aksi utama, status selesai/aman |
| Aksen | `accent`, `accent-tint`, `accent-text` | Penanda hangat/keluar (coral); `accent-hover` belum dipakai |
| Info | `info`, `info-tint` | Banner dan lencana informasi |
| Peringatan | `warning`, `warning-text`, `warning-tint` | Hampir habis, segera |
| Bahaya | `danger`, `danger-text`, `danger-tint`, `danger-fg` (baru, Keputusan 1) | Lewat batas, terlambat, hapus |
| Bar | `track` | Alur bar progres |
| Fokus | `focus` | Cincin fokus |

Aturan pasangan: teks di atas warna isian memakai pasangan `-fg` atau `-text` dari ramp yang sama (`primary-fg` di atas `primary`; `primary-text` di atas `primary-tint`). Bahaya belum punya `-fg`; token `danger-fg` diputuskan (Keputusan 1) dan dibuat di DS2.

### Warna modul

Tiap modul punya satu warna identitas, dipakai di bar atas, tab aktif, dan tombol aksi utama modul itu. Dipetakan di `ACCENT` `src/shell/components/AppShell.tsx` (`accent` = `laut` | `bayi` | `uang`).

| Modul | Token | Kontras teks/isian | Dipakai |
|---|---|---|---|
| Bayi (coral) | `mod-bayi`, `mod-bayi-fg`, `mod-bayi-tint` | 6,54:1 (hitung ulang saya, terang) | Tab aktif, garis bar atas, pil aksi |
| Keuangan (kuning) | `mod-uang`, `mod-uang-fg`, `mod-uang-tint` | 7,61:1 (hitung ulang saya, terang) | idem; kartu sorot Ringkasan memakai `mod-uang-tint` |
| Laut (launcher, pengaturan, keluarga) | `sky`, `sea-1`, `sea-2`, `foam` | n/a | Latar Laut Kura, maskot |

Aturan: warna modul **bukan** warna status. Jangan memakai `mod-uang` untuk "peringatan" atau `mod-bayi` untuk "bahaya".

### Ubin (kategori dan fitur)

Enam pasang `ubin-{hijau,coral,langit,kuning,ungu,toska}` + `-fg`: gelembung ikon berwarna di launcher (`UbinFitur`) dan kategori keuangan. Pasangan `bg-ubin-X text-ubin-X-fg` sudah dipetakan untuk terang dan gelap. Dipakai sebagai penanda jenis, bukan status.

### Kontras

- Teks biasa ≥ 4,5:1; komponen non-teks (batas isian, ikon, bar) ≥ 3:1 di terang dan gelap. *(CONTRAST-SESI2, CONTRAST-SESI6; WCAG 1.4.3 dan 1.4.11)*
- Batas isian memakai `--field-border` otomatis lewat aturan global di `index.css` (kecuali `border-danger` dan `border-transparent`).
- **Celah yang diketahui**: isi bar warna `warning` terhadap `track` di mode terang 2,28:1 (di bawah 3:1). Diterima sementara karena bar selalu disertai ikon dan teks "hampir habis". *(CONTRAST-SESI6, "Sisa gagal")*

### Mode gelap

Semua token punya nilai gelap di blok `[data-theme="dark"]` `index.css`; `ThemeContext` memasang atribut itu di `<html>` (dan kelas `.dark`). Tema bawaan: terang; ada pilihan Terang/Gelap/Sistem di menu akun. *(UX-REDESIGN bagian 2, menu akun; PR "tema terang bawaan")* Komponen baru harus dilihat di kedua mode.

## 3. Tipografi

- **Fredoka** (`font-display`, juga `h1`–`h3`) untuk judul, angka besar, nama modul; **DM Sans** (`font-sans`) untuk isi. *(`@theme` di `index.css`)* Nama token lama `font-serif` isinya Fredoka; tetap ada, jangan dipakai untuk kode baru.
- Dasar `body`: 15px, tinggi baris 1,55. Berat judul: `h1`–`h3` 500; `.font-display` 600 (aturan sengaja di `index.css` supaya menang atas `h1/h2`).
- Angka uang, persen, dan hitungan memakai `font-tabular` (`tabular-nums lining-nums`).
- Isian di layar sentuh dipaksa 16px supaya Safari iOS tidak memperbesar halaman (`@media (pointer: coarse)`), kecuali isian yang sengaja ≥ 18px (mis. nominal 28px).
- **Skala yang terpakai sekarang** *(AUDIT.md bagian 5, bukan keputusan)*: ukuran ditulis `text-[Npx]`. Lima langkah menutup 1.300 dari 1.366 pemakaian: 12, 13, 14, 15, 16px; sisanya 12,5 / 17 / 18 / 20 / 26 / 28 / 34px untuk judul dan angka besar. Berat: `font-medium` 415×, `font-semibold` 271×, `font-bold` 25×.
- Judul bagian di kartu: `font-display text-[16px]` (79×). Judul keadaan kosong: `font-display text-[17px]`. Angka sorot: `font-display` 32 sampai 34px.
- Label kecil kapital: `text-[12px] uppercase tracking-wider font-semibold text-text-3` (dipakai 6×, mis. "KELUAR BULAN INI"). Satu-satunya tempat kapital di UI.
- Sentence case di semua judul dan tombol. *(GLOSSARY "Gaya")*

## 4. Jarak, radius, bayangan

### Radius (skala "Laut Kura")

| Token / kelas | Nilai | Untuk | Catatan |
|---|---|---|---|
| `rounded-card` | 24px | Kartu, lembar, panel | Instruksi di `index.css`: "jangan `rounded-[Npx]`" |
| `rounded-control` | 16px | Isian, tombol non-pil, sel | |
| `rounded-chip` | 12px | Chip, baris daftar tersorot | |
| `rounded-full` | pil | Tombol pil, lencana bulat, avatar, gelembung ikon | Paling banyak (301×) |
| `rounded-[6px]` | 6px | Lencana status (`StatusIndicator`, `CategoryTag`) | Di luar skala; lihat Keputusan 4 |

### Bayangan

- `--shadow-card` (`shadow-[var(--shadow-card)]`): hanya kartu di atas latar halaman. Dipakai 76×.
- `--shadow-popover`: menu mengambang. `--shadow-float`: pil aksi mengambang. `--shadow-card-hover`: kartu yang bisa diklik (khusus penunjuk halus; tidak nyangkut di sentuh).
- Kartu di dalam kartu tidak diberi bayangan lagi (praktik yang terlihat, belum tertulis).

### Jarak

Belum ada skala jarak tertulis; praktiknya `p-5` untuk kartu, `space-y-3` di dalam kartu, `space-y-4` antar blok halaman, `gap-3` antar kolom kecil. Diresmikan di Keputusan 7.

### Target sentuh

Minimum 44px untuk semua yang bisa diketuk. *(UX-REDESIGN; prinsip target ≥ 44px di prompt DS)* Praktik: `min-h-[44px]` 278×, `min-h-[48px]` 77× (tombol penuh di lembar dan dialog), 52 sampai 72px untuk baris besar. Aturan kapan 44 dan kapan 48: Keputusan 3.

## 5. Ikon

- **lucide-react** satu-satunya pustaka ikon. Ukuran umum: 14 sampai 16px (`w-3.5 h-3.5`/`w-4 h-4`) di dalam teks dan tombol; 18 sampai 24px di gelembung dan ubin. Garis bawaan lucide (2); ikon status kecil memakai `strokeWidth` 2,5 sampai 3 supaya terbaca.
- Ikon dekoratif diberi `aria-hidden="true"`; ikon tunggal di tombol butuh `aria-label` (`IconButton` mewajibkan label).
- Ikon status selalu berpasangan dengan teks (`StatusIndicator`: Selesai = centang, Segera = jam, Terlambat = segitiga peringatan, Terjadwal = lingkaran).
- **Ikon kategori keuangan**: `src/modules/keuangan/utils/kategoriGaya.ts` memetakan tiap kategori sistem ke ikon lucide dan satu pasang `ubin-*`. Kategori buatan sendiri: ikon `Tag` dengan warna tetap dari hash id.

## 6. Pola

### Kartu

**Pakai `<Kartu>`** (`src/components/common/Kartu.tsx`); jangan menulis ulang kelasnya. Isinya: `bg-surface rounded-card border border-border` + `shadow-[var(--shadow-card)]` + padding `p-5`. Varian: `biasa`, `rapat`, `tanpaPadding`, `sorot` (lihat "Komponen"). Bentuk yang dulu terlihat: tanpa padding (kartu yang berisi daftar baris, `overflow-hidden`), `space-y-3` (isi bertumpuk), kompak `p-4` (1 berkas), versi cetak tanpa border (`print:border-0`). Kartu sorot Ringkasan Keuangan: `bg-mod-uang-tint` + `border-border`, lingkaran hiasan `bg-mod-uang/40`. *(praktik di 28 berkas, AUDIT.md temuan 1; `RingkasanPage`)*

### Daftar

Baris dalam kartu dipisah `divide-y divide-border`. Baris yang bisa diketuk: seluruh baris jadi `button` penuh lebar dengan `min-h-[44px]` dan `hover:bg-surface-sunken/60`. Baris punya urutan: gelembung ikon, judul + subjudul (`text-text-2 text-[12px]`), nilai di kanan (`font-tabular`).

### Angka uang

- Format lewat `formatRupiah` (`src/utils/calc.ts`): `Rp 1.250.000`; negatif `−Rp 350.000` dengan tanda minus U+2212 di depan "Rp".
- Pemasukan `+Rp …` berwarna `primary-text`; pengeluaran `−Rp …` warna `text`; selisih negatif `danger-text`.
- Tanda `+`/`−` tidak dipakai pada angka nol (aturan di `RingkasanPage`; belum di `formatRupiah` sendiri).
- Selalu `font-tabular`.

### Bar progres

**Pakai `<BarProgres>`** (`src/components/common/BarProgres.tsx`); jangan menulis ulang `role="progressbar"`. Isi `peringatan` memakai token `warning-bar` (terang `#A86F0E`, 3,44:1 terhadap `track`; gelap sama dengan `warning`, 4,66:1), menutup celah kontras 2,28:1 (Keputusan 9). Nilai di atas `maks` dipotong ke `maks`. `role="progressbar"` dengan `aria-valuenow/min/max` dan label. Tepi bar `border-field` (≥ 3:1), alur `track`, isi: `primary` normal, `warning` ≥ 80%, `danger` > 100%. Persen dan status ditulis sebagai teks ("93% · hampir habis", "117% · lewat batas") dan ikon peringatan untuk dua keadaan terakhir. *(RingkasanPage; CONTRAST-SESI6)*

### Lencana dan status

`StatusIndicator` (Selesai/Segera/Terlambat/Terjadwal): `px-2.5 py-0.5 rounded-[6px] text-[12px] font-medium border` dengan ikon 12px. Tag kategori dan chip kecil `rounded-full px-2 py-0.5 text-[12px]`. Teks status waktu mengikuti glosarium (mis. "Sudah lewat jadwal N hari", bukan "Terlambat" untuk fitur Kunjungan). *(Badges.tsx; GLOSSARY)*

### Banner

**Pakai `<Banner>`** (`src/components/common/Banner.tsx`): satu bentuk `rounded-control p-3.5`, latar tint penuh, batas `{nada}/30`; bahaya boleh `peran="alert"`. Bentuk yang dulu terlihat: `bg-{info|warning|danger|primary|accent}-tint` + `border` berwarna ramp yang sama (alfa 20 sampai 30%) + `rounded-card`/`rounded-control`; ikon di kiri dan satu tautan aksi di kanan. Contoh: banner klaim asuransi dan "Perlu dicek" di Ringkasan Keuangan.

### Keadaan kosong, loading, galat

- **Kosong**: `EmptyState`: Kura berenang, judul `font-display` 17px, satu kalimat, opsional satu tombol. Isinya mengajak ("Catat transaksi pertama"), bukan meminta maaf. *(EmptyState.tsx)*
- **Loading**: kerangka `animate-pulse` berbentuk blok `bg-surface-sunken` (6 pemakaian, bentuknya berbeda tiap halaman).
- **Galat**: tiga bagian: apa yang belum terjadi, status data, apa yang bisa dilakukan ("Transaksi belum terhapus. Coba lagi; kalau tetap gagal, cek koneksi."). Tidak menampilkan `err.message` mentah. Isian yang salah: `aria-invalid="true"` (batas `danger-text`) + `FieldError`. *(GLOSSARY "Pesan galat"; `index.css`)*

### Tombol

**Pakai `<Tombol>`/`<TautanTombol>`** (`src/components/common/Tombol.tsx`); jangan menulis ulang kelasnya. Bentuk pil (`rounded-full`) untuk tombol; `min-h-[44px]`/`48px`; `font-semibold`. Primer `bg-primary text-primary-fg hover:bg-primary-hover`; aksi utama modul memakai `bg-mod-*` + `text-mod-*-fg`; sekunder `border border-border-strong bg-surface text-text hover:bg-surface-sunken`; bahaya `bg-danger text-danger-fg` (bukan `text-white`; Keputusan 1). Tombol bahaya berlabel **kata kerja + objek**, tombol sekunder dialog **"Batal"**. *(praktik di 346 `<button>`, AUDIT.md; GLOSSARY "Tombol dan konfirmasi")* Satu aksi utama per layar; di HP berupa pil mengambang kanan-bawah di atas nav bawah. *(UX-REDESIGN keputusan 8)*

### Formulir

**Pakai `<Field>` + `<Isian>`/`<Pilihan>`/`<IsianPanjang>`** (`src/components/common/Field.tsx`): label, bantuan, galat, `aria-invalid` dan `aria-describedby` terpasang otomatis. Isinya `w-full px-3 py-2 text-[15px] rounded-control border bg-surface text-text min-h-[44px]`; batas diatur global (`--field-border`). Label di atas isian; galat di bawah isian lewat `FieldError`. Modal di HP selalu `BottomSheet`; jadi dialog tengah di ≥ sm. *(UX-REDESIGN keputusan 12; praktik; `index.css`)*

### Navigasi dan shell

Satu shell (`AppShell`): bar atas (kembali berlabel "Beranda Kula", judul, avatar akun), nav bawah maksimal 4 tab (HP) atau sidebar (≥ md), pil aksi utama. Zona bahaya selalu blok terakhir, terlipat (`ZonaBahaya`). *(UX-REDESIGN keputusan 1 sampai 9)*

## 7. Gerak

- Gerak halus dan singkat: transisi 150 sampai 180ms (`animate-fadeIn` 180ms ease-out untuk modal), tekan di layar sentuh meredupkan 6% (`filter: brightness(.94)`), tanpa menggeser tata letak.
- Ilustrasi pemandu dan aktivitas bergerak 2 sampai 3 putaran lalu berhenti (WCAG 2.2.2). Maskot dan ombak di latar boleh berulang (`kura-bob`, `ombak-*`).
- **Wajib**: semua animasi dan transisi mati pada `prefers-reduced-motion: reduce` atau saat "Kurangi animasi" menyala di Pengaturan (`[data-motion="reduce"]`). Komponen baru tidak perlu menangani sendiri selama memakai animasi CSS biasa. *(`index.css`)*
- Perayaan (`Perayaan`): hanya momen senang (imunisasi selesai, target tercapai). Tidak untuk galat atau hapus. *(GLOSSARY)*

## 8. Suara dan istilah

Ikuti `docs/ux/GLOSSARY.md` apa adanya: kata kerja (Catat/Tambah/Buat/Ubah/Hapus/Arsipkan), konfirmasi, pesan galat, status waktu, dan gaya. Ringkasnya: sentence case, "Anda", tanpa tanda seru di galat dan hapus, tanpa menjanjikan "data pasti aman".

## 9. Batas yang tidak boleh dilanggar

- Jangan ubah `firestore.rules`, skema Firestore, `**/repository/*`, flag auth, key localStorage `imunisasi_*`. *(UX-REDESIGN bagian 0)*
- Mode tamu, baca-saja (`isReadOnly`), terang/gelap, `prefers-reduced-motion`, lebar 320 sampai 430px tetap jalan.
- Tes yang mengunci teks/label diperbarui dan dilaporkan saat label berubah; tidak dihapus atau di-skip. *(UX-REDESIGN bagian 0)*

## Komponen

Katalog hidup: `/dev/komponen` (hanya mode dev, `src/shell/pages/KatalogKomponen.tsx`). Kontrak props: `docs/design-system/KOMPONEN.md`. Tes: `src/test/design_system.test.tsx`.

| Komponen | Berkas | Pakai untuk | Varian utama |
|---|---|---|---|
| `Kartu` (+ `kelasKartu`) | `components/common/Kartu.tsx` | Semua kartu di atas latar halaman | `biasa`, `rapat`, `tanpaPadding`, `sorot` (+ `modul`); `as` section/div/article/li; `judul`, `aksiJudul`, `jarakIsi` |
| `Tombol`, `TautanTombol` (+ `kelasTombol`) | `components/common/Tombol.tsx` | Tombol dan tautan berbentuk tombol | nada `primer`/`sekunder`/`bahaya`/`modul`; ukuran 44 atau 48; `penuh`, `ikon`, `sibuk` |
| `Field`, `Isian`, `Pilihan`, `IsianPanjang` | `components/common/Field.tsx` | Isian formulir berlabel | `bantuan`, `galat`, `labelTersembunyi`; latar `biasa`/`cekung` |
| `Halaman` (+ `KerangkaMemuat`) | `components/common/Halaman.tsx` | Kerangka isi halaman: pembungkus berjarak dan berlebar baku, judul, tautan induk, keadaan memuat dan galat | `lebar` penuh/baca/duaKolom/sempit; `jarak` 4/5; `status` siap/memuat/galat |
| `BarProgres` | `components/common/BarProgres.tsx` | Semua bar progres (nilai, maks, label wajib) | nada primer/peringatan/bahaya; tinggi sm/md/lg; latar track/kaca |
| `Banner` | `components/common/Banner.tsx` | Pemberitahuan satu blok di dalam halaman | nada info/peringatan/bahaya/primer; `ikon`, `aksi`, `peran` |
| `GelembungIkon` | `components/common/GelembungIkon.tsx` | Lingkaran berwarna ubin dengan ikon di baris daftar | `warna` (ubin), `ukuran` 9/10 |
| `FieldError`, `ariaField` | `components/common/FieldError.tsx` | Galat isian yang dirangkai manual | |
| `IconButton` | `components/common/IconButton.tsx` | Tombol ikon tunggal (label wajib) | |
| `UbinFitur` | `components/common/UbinFitur.tsx` | Gelembung ikon berwarna (peta `WARNA`) | |
| `Lipat`, `BottomSheet`, `EmptyState` | `components/common/` | Bagian terlipat, lembar bawah, keadaan kosong | |

### Aturan komponen baru

1. Buat komponen baru hanya bila polanya muncul di **≥ 2 tempat** dan komponen yang ada tidak bisa diperluas lewat props atau varian.
2. Daftarkan di katalog, di `docs/design-system/KOMPONEN.md`, dan di tabel ini; tambahkan tes.
3. Satu pemakaian tetap ditulis di tempatnya; jangan membuat komponen "untuk jaga-jaga".

### Penjaga (`scripts/cek-desain.mjs`)

- **Warna**: hex atau `rgb()`/`rgba()` di `.tsx` gagal, kecuali butir di `DAFTAR_PENGECUALIAN_WARNA` (logo Google, kanvas maskot, SVG ilustrasi, `theme-color`, sorot tur), tiap butir beralasan.
- **Kartu, tombol, dan pembungkus halaman manual**: kelas kartu, tombol, atau pembungkus `space-y-N animate-fadeIn w-full` yang ditulis ulang di luar komponennya dihitung per berkas dan dibandingkan dengan `scripts/cek-desain.baseline.json`. Hitungan tidak boleh naik. Sisa lama sengaja dibiarkan (kartu tanpa bayangan atau padding, kartu tint, kartu berupa tautan, tombol bahaya garis tepi, pil dan segmen); kurangi sedikit demi sedikit lalu kunci dengan `node scripts/cek-desain.mjs --perbarui`.

### Status migrasi

`Halaman` (DS7) dipakai 34 halaman. Sisa 5 pembungkus manual sengaja: `BerandaView` dan `DashboardTab` (kepala beranda sendiri), `ScheduleTab` (jarak 6, perlu keputusan), `ArtikelPage` (`article` dengan judul sendiri), `OnboardingModal` (modal, bukan halaman). Keuangan, shell, Bayi, dan tur sudah memakai `Kartu`, `Tombol`, dan `Field` untuk kasus baku. DS8 memigrasikan 36 tombol berwarna (primer, modul, bahaya) ke `kelasTombol` (tombol yang tampil sebagai `<label>`, `<Link>`, atau string kelas bersama) dan 6 kartu ke `Kartu`/`kelasKartu`. Sisa di baseline: 8 tombol (3 di Launcher dengan ukuran teks dan tinggi sendiri, 3 tombol bahaya/segmen 13px, 2 chip segmen) dan 37 kartu (kartu tanpa bayangan atau padding sendiri, kartu tint, kartu tautan, lembar dan menu mengambang, dan 4 konstanta `kartu` bersama); semuanya butuh varian baru atau keputusan tampilan, bukan sekadar penggantian kelas. `<button>` biasa tanpa warna isian (tombol garis tepi, ikon, teks) tidak dihitung penjaga.

## Keputusan

Dijawab oleh Claude atas delegasi pemilik produk (2026-12-04). Prinsip pemilihan: **ikuti praktik yang sudah dominan**, ubah tampilan sesedikit mungkin, dan perbaiki hanya yang melanggar aksesibilitas. Nilai kontras di bawah dihitung dengan rumus luminance WCAG 2.1 dan **dicek ulang dengan alat kontras sebelum token dibuat**.

| # | Keputusan | Alasan | Kapan berlaku |
|---|---|---|---|
| 1 | **Buat token `danger-fg`**: terang `#FFFFFF` (5,70:1 di atas `--danger`), gelap `#2A0F0A` (5,99:1 di atas `--danger` gelap `#E87261`). Semua `bg-danger text-white` (15×) diganti `text-danger-fg`. | Putih di atas `#E87261` hanya 3,00:1. Polanya sama dengan `primary-fg` (teks gelap di atas isian terang di mode gelap). Mode terang tidak berubah. | DS2 (bersama `Tombol`) |
| 2 | **Skala tipografi berupa token** di `@theme`: `12, 13, 14, 15, 16, 18` untuk teks, `20, 26, 34` untuk tampilan. `12,5px` menjadi 13, `17px` menjadi 18. | Lima langkah pertama sudah menutup ±1.300 dari 1.366 pemakaian; dua ukuran sisa selisihnya ≤ 1px. Satu-satunya perubahan tampilan di seluruh keputusan ini, selalu ≤ 1px, dan akan disebut di ringkasan migrasi. | Token di DS2; `text-[Npx]` diganti saat migrasi |
| 3 | **Target sentuh**: default `min-h-[44px]`; **48px** untuk tombol primer/aksi utama dan tombol penuh lebar di lembar atau dialog; baris daftar besar boleh 56px ke atas. | Persis praktik sekarang (44: 278×; 48: 77×, hampir semuanya tombol penuh). | `Tombol` DS2 |
| 4 | **Token `radius-badge` = 6px** untuk lencana status dan tag kategori. Radius lain di luar skala dipetakan ke token terdekat saat migrasi (`rounded-xl`/`rounded` ke `control`, `rounded-[28px]`/`rounded-2xl` ke `card`); kasus yang mengubah tampilan lebih dari 2px dicatat dan ditanyakan. | 10 dari 18 `rounded-[6px]` ada di `Badges.tsx` yang memang menuliskan "radius 6"; memindahkannya ke 12px mengubah tampilan. | Token di DS2 |
| 5 | **Hapus `.card-elevated` dan `.card-elevated-hover`** dari `index.css`. | Nol pemakai (dicari di seluruh `src/`), dan radiusnya 12px bentrok dengan `rounded-card`. | DS2 (pembersihan) |
| 6 | **Biarkan dua sistem judul**: `h1`–`h3` berat 500 dan `.font-display` berat 600 adalah aturan sengaja di `index.css`. Tandai `font-serif` **usang** (jangan dipakai di kode baru); jangan ganti nama sekarang. | Mengganti nama token menyentuh banyak berkas tanpa manfaat bagi pengguna; risiko lebih besar dari untungnya. | Dicatat; skrip DS5 menandai pemakaian baru |
| 7 | **Skala jarak**: kartu `p-5` (rapat `p-4`), isi kartu `space-y-3`, antar blok halaman `space-y-4`, antar kolom kecil `gap-3`. | Praktik yang sudah terlihat di Ringkasan dan halaman lain. Belum dihitung di audit; dihitung di DS2 sebelum jadi kontrak `Kartu`. | `Kartu` DS2 |
| 8 | **Varian `Kartu`**: `biasa` (`p-5`), `rapat` (`p-4`), `tanpaPadding` (berisi daftar, `overflow-hidden`), `sorot` (`mod-*-tint`). `Banner` (info/peringatan/bahaya) **bukan** varian `Kartu`; ditunda karena bukan bagian DS2. | `Kartu` yang sederhana lebih mudah dipakai; banner punya ikon dan aksi sendiri. | DS2 |
| 9 | **Token `warning-bar`** untuk isi bar progres saat hampir habis: terang `#A86F0E` (3,44:1 terhadap `track`; sekarang 2,28:1), gelap sama dengan `--warning` (4,66:1). | Menutup satu-satunya celah kontras yang tercatat di CONTRAST-SESI6. Hanya mengubah warna isi bar kuning menjadi sedikit lebih gelap. | Saat `BarProgres` dibuat (tindak lanjut di luar DS2) |
| 10 | **Biarkan 12 kategori berbagi 6 warna ubin.** Warna hanya penanda; nama kategori selalu tertulis. | Peta tetap tanpa benturan tidak mungkin dengan 6 warna dan tidak menambah informasi. | Tidak ada perubahan |
| 11 | **Hapus token `accent-hover` dan `chart-insurance`** (tidak ada pemakai). **Pertahankan** `sea-2` (dipakai lewat `var()`), `figur-*` (dipakai lewat JS), dan `accent` (dipakai lewat `var()` di grafik). | Hanya yang benar-benar nol pemakai yang dibuang. | DS2 (pembersihan) |
| 12 | Catatan domain `growbang.app` di UX-REDESIGN **bukan aturan desain**; diabaikan di dokumen ini. | Tidak terkait desain. | n/a |

### Dampak ke sesi berikutnya

DS2 sampai DS5 selesai; DS6 menambah komponen `Halaman`; DS7 memigrasikan 34 halaman; DS9 menambah `BarProgres`, `Banner`, `GelembungIkon` dan token `warning-bar`. Belum dikerjakan (DS10): `warning-bar` (menunggu `BarProgres`), `Banner`, gelembung ikon sebagai komponen sendiri, penghapusan `GratisBadge`/`ScheduleStatusBadge`, dan migrasi sisa baseline.
