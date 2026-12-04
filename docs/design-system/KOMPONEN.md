# Kontrak komponen (DS2)

> **Status: USULAN, menunggu persetujuan.** Belum ada kode yang ditulis. Setelah disetujui: token, komponen, tes, dan halaman katalog `/dev/komponen`. Migrasi halaman **tidak** di DS2 (DS3 dan DS4).
>
> Dasar: `DESIGN.md` (Keputusan 1 sampai 8, 11), `docs/design-system/AUDIT.md`, dan hitungan pola di kode (2026-12-04, tanpa berkas uji).

## 0. Fakta yang membentuk kontrak

| Hal | Hitungan | Akibat ke kontrak |
|---|---|---|
| Padding/jarak kartu (`rounded-card` + `bg-surface` + `border`) | `p-5` 23×, `p-5 space-y-3` 19×, tanpa padding 16×, `p-5 space-y-4` 6×, `p-4 space-y-3` 5×, `p-4` 4×, `p-6 space-y-4` 2×, `p-1` 2× | Varian padding `biasa`/`rapat`/`tanpaPadding`; jarak isi jadi prop terpisah. `p-6` dan `p-1` (4×) tidak masuk varian: dibiarkan sampai migrasi dan ditanyakan. |
| Jarak akar halaman | `space-y-4` 15×, `space-y-5` 2×, `space-y-2` 1× | Bukan urusan `Kartu`; cocok dengan Keputusan 7. |
| Label isian | `text-[13px] font-medium text-text` 82 dari 121 | Gaya label `Field`. |
| Kelas isian | 6 dari 9 konstanta: `w-full px-3 py-2 text-[15px] rounded-control border border-border-strong bg-surface text-text min-h-[44px]` | Gaya `Isian`. Warna batas tetap ditimpa aturan global `--field-border`, jadi beda `border-border` dan `border-border-strong` tidak terlihat. |
| Isian berlatar cekung (`bg-surface-sunken`) | 2 berkas (CreateFamilySheet, ConfirmSheet) | Prop `latar="cekung"`. |
| Tombol nonaktif | `disabled:opacity-50` 42×, `-40` 4×, `-60` 2× | Satu nilai: 50%. |
| `Link` bergaya tombol pil | 18× | Komponen kedua `TautanTombol` dengan gaya yang sama. |
| Label "sedang memproses" | "Menyimpan…" 1× | Prop `sibuk` dan `labelSibuk`. |

**Kontras token baru**, dicek dengan alat kontras (WCAG 2.1):

| Pasangan | Rasio | Hasil |
|---|---|---|
| `danger-fg` terang `#FFFFFF` di atas `--danger` `#BA3826` | 5,70:1 | lulus teks biasa |
| `danger-fg` gelap `#2A0F0A` di atas `--danger` gelap `#E87261` | 5,99:1 | lulus teks biasa |
| (sekarang) `#FFFFFF` di atas `#E87261` | 3,00:1 | **gagal**, alasan token baru |

## 1. Token baru di `src/index.css`

| Token | Terang | Gelap | Utilitas | Catatan |
|---|---|---|---|---|
| `--danger-fg` | `#FFFFFF` | `#2A0F0A` | `text-danger-fg` | Keputusan 1 |
| `--radius-badge` | 6px | sama | `rounded-badge` | Keputusan 4. Belum dipakai di DS2 (lencana bukan bagian DS2); dibuat supaya migrasi `Badges.tsx` tinggal ganti kelas. |
| `--text-12` sampai `--text-18`, `--text-20`, `--text-26`, `--text-34` | px sesuai nama | sama | `text-12` … `text-34` | Keputusan 2. Hanya `font-size`; tinggi baris tetap diwarisi seperti `text-[13px]` sekarang. **Risiko yang harus dicek saat implementasi**: utilitas tema Tailwind v4 menulis `line-height: var(--tw-leading, var(--text-13--line-height))`. Kalau ini mengubah tinggi baris dibanding `text-[13px]`, tokennya diberi `--text-N--line-height: inherit` atau namanya diubah. Dicek lewat gaya terhitung di katalog sebelum lanjut. |

Dihapus (Keputusan 5 dan 11): `.card-elevated`, `.card-elevated-hover`, `--accent-hover` (+ `--color-accent-hover`), `--chart-insurance`. Semuanya nol pemakai; dicek ulang dengan pencarian sebelum dihapus.

## 2. `Kartu`

Berkas: `src/components/common/Kartu.tsx`.

```ts
type VarianKartu = "biasa" | "rapat" | "tanpaPadding" | "sorot";
type JarakIsi = "2" | "3" | "4";

interface KartuProps extends React.HTMLAttributes<HTMLElement> {
  /** Elemen pembungkus. Default "section". "li" untuk kartu di dalam daftar. */
  as?: "section" | "div" | "article" | "li";
  /** Default "biasa". */
  varian?: VarianKartu;
  /** Hanya untuk varian "sorot": warna modul latar. Wajib bila varian "sorot". */
  modul?: "uang" | "bayi";
  /** Jarak vertikal antar anak (space-y-N). Default tanpa jarak. */
  jarakIsi?: JarakIsi;
  /** Judul kartu (h2, font-display 16px). Bila ada, kartu otomatis aria-labelledby ke judul ini. */
  judul?: React.ReactNode;
  /** Elemen di kanan judul, mis. tautan "Lihat semua". Hanya tampil bila ada judul. */
  aksiJudul?: React.ReactNode;
  /** Tingkat judul bila bukan h2 (mis. kartu di dalam bagian yang sudah ber-h2). Default 2. */
  tingkatJudul?: 2 | 3;
}
```

| Varian | Kelas | Pemakaian sekarang |
|---|---|---|
| `biasa` | `bg-surface rounded-card border border-border shadow-[var(--shadow-card)] p-5` | 48× |
| `rapat` | sama, `p-4` | 9× |
| `tanpaPadding` | sama, tanpa padding, `overflow-hidden` | 16× (daftar berbaris, `Lipat`, menu) |
| `sorot` | `rounded-card border border-border shadow-[var(--shadow-card)] p-5` + `bg-mod-uang-tint` / `bg-mod-bayi-tint` + `relative overflow-hidden` | Ringkasan Keuangan (1×) |

**Perilaku**
- Judul: `<h2 id={useId()} className="font-display text-16 text-text">`; bila `aksiJudul` ada, judul dan aksi sebaris (`flex items-center justify-between gap-3`). Tanpa `judul`, tidak ada `aria-labelledby` otomatis; pemakai bisa memberi `aria-labelledby`/`aria-label` sendiri lewat props.
- `className` digabung **di belakang** kelas bawaan. Tanpa `tailwind-merge` (tidak ada dependency baru), jadi **jangan** kirim kelas yang bertentangan dengan varian (padding lain, warna latar lain). Untuk padding di luar varian (`p-6`, `p-8`), pakai `tanpaPadding` dan beri padding di anak. Ditulis di JSDoc komponen.
- Hiasan sorot (lingkaran koin di Ringkasan) **tidak** masuk komponen; tetap di halaman sebagai anak `aria-hidden`.
- Kartu tidak bisa diklik. Kartu yang seluruhnya tautan (kartu modul di launcher) di luar cakupan; isinya tetap `Link` di dalam `Kartu`.
- Mode cetak (`RingkasanDokterView`): lewat `className="print:border-0 print:p-0 print:shadow-none"` (tidak bertentangan dengan layar).

**Aksesibilitas**: elemen semantik (`section` dengan judul = landmark wilayah bernama); tidak ada peran tambahan.

**Contoh**
```tsx
<Kartu judul="Terbaru" aksiJudul={<Link to="/keuangan-keluarga/transaksi">Lihat semua</Link>} jarakIsi="2">
  <ul className="divide-y divide-border -mx-2">…</ul>
</Kartu>

<Kartu varian="sorot" modul="uang" jarakIsi="4" aria-labelledby="blok-sisa">…</Kartu>
```

## 3. `Tombol` dan `TautanTombol`

Berkas: `src/components/common/Tombol.tsx`. `IconButton` tetap untuk tombol yang isinya hanya ikon (tidak diganti).

```ts
type NadaTombol = "primer" | "sekunder" | "bahaya" | "modul";
type UkuranTombol = "biasa" | "besar";

interface GayaTombol {
  /** Default "primer". "modul" memakai warna modul (aksi utama modul). */
  nada?: NadaTombol;
  /** Wajib bila nada "modul". */
  modul?: "uang" | "bayi";
  /** "biasa" = 44px, "besar" = 48px (Keputusan 3: tombol primer/aksi utama dan tombol penuh di lembar/dialog). Default "biasa". */
  ukuran?: UkuranTombol;
  /** Lebar penuh (w-full). */
  penuh?: boolean;
  /** Ikon lucide di kiri label (16px, aria-hidden). */
  ikon?: React.ElementType;
}

interface TombolProps extends GayaTombol, React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Sedang memproses: tombol nonaktif, aria-busy, label diganti labelSibuk. */
  sibuk?: boolean;
  /** Default: label biasa. Contoh "Menyimpan…". */
  labelSibuk?: string;
}

interface TautanTombolProps extends GayaTombol, LinkProps {} // react-router Link, gaya sama

/** Untuk kasus yang tidak bisa memakai keduanya (mis. <label> unggah berkas). */
export function kelasTombol(g: GayaTombol): string;
```

| Nada | Kelas warna | Berat |
|---|---|---|
| `primer` | `bg-primary text-primary-fg hover:bg-primary-hover` | `font-semibold` |
| `sekunder` | `border border-border-strong bg-surface text-text hover:bg-surface-sunken` | `font-medium` |
| `bahaya` | `bg-danger text-danger-fg hover:bg-danger/90` | `font-semibold` |
| `modul` | `bg-mod-uang text-mod-uang-fg` / `bg-mod-bayi text-mod-bayi-fg`, `hover:brightness-95` | `font-semibold` |

| Ukuran | Kelas |
|---|---|
| `biasa` | `min-h-[44px] px-5 text-14` |
| `besar` | `min-h-[48px] px-5 text-15` |

Bersama: `inline-flex items-center justify-center gap-2 rounded-full transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed`. Fokus memakai cincin global (`--focus`). Tekan di layar sentuh memakai aturan global `brightness(.94)`.

**Perilaku**
- `type` default `"button"` (mencegah kirim formulir tak sengaja); tombol kirim harus menulis `type="submit"`.
- `sibuk`: `disabled` + `aria-busy="true"`, label jadi `labelSibuk` bila ada. Tanpa spinner (tidak ada pola spinner di kode sekarang).
- Label mengikuti glosarium: tombol bahaya **kata kerja + objek**, tombol batal di dialog "Batal". Bukan tugas komponen, tapi ditulis di JSDoc.
- Satu tombol `primer`/`modul` per layar atau lembar (DESIGN.md, Tombol).

**Perbedaan tampilan yang akan muncul saat migrasi (dicatat, bukan di DS2)**: 53 tombol primer punya 19 kombinasi ukuran. Menyatukan ke dua ukuran berarti sebagian tombol berubah `px` (±4px) atau ukuran teks (13 ke 14px). Tiap perbedaan dicatat dan ditanyakan di DS3/DS4. Tombol bahaya di mode gelap berubah warna teks (putih ke `#2A0F0A`): perubahan sengaja, Keputusan 1.

**Contoh**
```tsx
<Tombol nada="sekunder" ukuran="besar" onClick={tutup}>Batal</Tombol>
<Tombol nada="bahaya" ukuran="besar" penuh sibuk={menghapus} labelSibuk="Menghapus…">Hapus keluarga</Tombol>
<TautanTombol to="/keuangan-keluarga/laporan" nada="sekunder" ikon={FileBarChart}>Laporan</TautanTombol>
```

## 4. `Field`, `Isian`, `Pilihan`, `IsianPanjang`

Berkas: `src/components/common/Field.tsx`. Memakai `FieldError`, `errId`, dan `ariaField` yang sudah ada (tidak diduplikasi).

```ts
interface FieldProps {
  /** Id kontrol; dipakai untuk htmlFor, galat (errId), dan teks bantuan. */
  id: string;
  label: React.ReactNode;
  /** Teks bantuan di bawah label (12px, text-text-2), dihubungkan lewat aria-describedby. */
  bantuan?: React.ReactNode;
  /** Pesan galat (GLOSSARY "Pesan galat"); bila ada: aria-invalid dan FieldError. */
  galat?: string;
  /** Sembunyikan label secara visual (tetap dibaca pembaca layar). Untuk kolom cari, dsb. */
  labelTersembunyi?: boolean;
  children: React.ReactNode; // satu Isian / Pilihan / IsianPanjang
  className?: string;
}

type LatarIsian = "biasa" | "cekung";

interface IsianProps extends React.InputHTMLAttributes<HTMLInputElement> { latar?: LatarIsian }
interface PilihanProps extends React.SelectHTMLAttributes<HTMLSelectElement> { latar?: LatarIsian }
interface IsianPanjangProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> { latar?: LatarIsian }
```

**Tata letak `Field`**: `space-y-1.5`; label `text-13 font-medium text-text` (82 dari 121 label sekarang); bantuan `text-12 text-text-2`; galat lewat `FieldError` di bawah kontrol.

**Gaya kontrol**: `w-full px-3 py-2 text-15 rounded-control border bg-surface text-text min-h-[44px]`; `latar="cekung"` mengganti `bg-surface` dengan `bg-surface-sunken`. `IsianPanjang` tanpa `min-h-[44px]` (pakai `rows`). Warna batas normal diatur aturan global `index.css` (`--field-border`, ≥ 3:1). **Koreksi saat implementasi**: aturan global untuk `aria-invalid` kalah spesifisitas dari aturan `--field-border`, jadi kolom bergalat diberi kelas `border-danger` oleh komponen (pola yang sama dengan halaman lain). Ukuran 16px di layar sentuh juga sudah diurus aturan global.

**Perilaku**
- `Field` membagikan `id`, `aria-invalid`, dan `aria-describedby` (galat + bantuan) ke kontrol lewat konteks React. Kontrol yang dipakai tanpa `Field` tetap jalan, tapi wajib diberi `aria-label` atau `<label>` sendiri.
- Atribut yang dikirim langsung ke kontrol menang atas nilai dari konteks (mis. `aria-describedby` tambahan digabung, bukan ditimpa).
- `required` tidak menambah tanda bintang; kolom opsional, bila perlu, ditulis di label "(opsional)" oleh pemakai.

**Di luar cakupan**: kotak centang, radio, saklar, kolom nominal besar 28px di `TransactionModal` (gaya khusus; tetap seperti sekarang), pemilih tanggal khusus.

**Contoh**
```tsx
<Field id="tx-note" label="Catatan" bantuan="Maksimal 500 karakter" galat={errors.note}>
  <Isian value={note} onChange={(e) => setNote(e.target.value)} />
</Field>

<Field id="cari-transaksi" label="Cari transaksi" labelTersembunyi>
  <Isian type="search" latar="cekung" />
</Field>
```

## 5. Tes (setelah disetujui)

- `Kartu`: tiap varian merender kelasnya; `judul` membuat `h2` dan `aria-labelledby` yang cocok; `aksiJudul` hanya bila ada judul; `as="li"`.
- `Tombol`: default `type="button"`; `sibuk` = `disabled` + `aria-busy` + label sibuk; nada `bahaya` memakai `text-danger-fg`; `TautanTombol` merender `<a>` dengan `href` benar; nada `modul` tanpa `modul` = galat tipe (cek `tsc`).
- `Field`: `label[for]` = id kontrol; `galat` = `aria-invalid` + `aria-describedby` berisi `errId(id)` + `role="alert"`; bantuan ikut di `aria-describedby`; `labelTersembunyi` memakai `sr-only`.
- Token: tes statis bahwa `--danger-fg` dan `--radius-badge` ada di blok terang dan gelap, dan `.card-elevated`, `--accent-hover`, `--chart-insurance` sudah tidak ada.

## 6. Katalog `/dev/komponen` (setelah disetujui)

- Halaman `src/shell/pages/KatalogKomponen.tsx` (di samping halaman shell lain; `src/pages/` tidak ada), rute didaftarkan **hanya** bila `import.meta.env.DEV`, dimuat dengan `React.lazy` supaya tidak masuk bundel produksi (dicek dari hasil `vite build`: nama berkas katalog tidak ada di `dist/`).
- Isi: semua varian `Kartu`, `Tombol` (setiap nada × ukuran × normal/nonaktif/sibuk), `TautanTombol`, `Field` (normal, bantuan, galat, cekung, label tersembunyi), dan tabel skala teks 12 sampai 34. Tombol "Terang/Gelap" di halaman itu sendiri untuk melihat kedua mode.
- Pemeriksaan di browser: 430px dan 1280px, terang dan gelap, plus gaya terhitung tinggi baris `text-13` vs `text-[13px]` (risiko di bagian 1).

## 7. Yang perlu Anda setujui

1. Nama dan props ketiga komponen (Bahasa Indonesia, mengikuti `Lipat`/`UbinFitur`/`IconButton` yang sudah pakai `nada`).
2. Dua ukuran tombol saja (44 dan 48) dan `px-5` untuk keduanya, dengan konsekuensi perbedaan kecil yang dicatat saat migrasi.
3. `Field` memakai konteks React (bukan render-prop) dan kontrol terpisah `Isian`/`Pilihan`/`IsianPanjang`.
4. Nama token teks `text-12` … `text-34`.
5. Lokasi katalog `/dev/komponen`, hanya mode dev.

## 8. `Halaman` (DS6)

Kerangka isi halaman; usulan dan keputusan di `KERANGKA-HALAMAN.md`. Berkas: `src/components/common/Halaman.tsx`. Mengisi pembungkus `space-y-N animate-fadeIn w-full` + lebar, memakai `PageHeader`, dan menambah tautan induk serta keadaan memuat dan galat. `AppShell` tetap memegang bar atas, navigasi, dan padding.

| Prop | Nilai | Catatan |
|---|---|---|
| `judul` | string | Wajib; selalu tampil (juga saat memuat dan galat). `subjudul`, `aksi` diteruskan ke `PageHeader`; `aksi` disembunyikan saat memuat dan galat |
| `lebar` | `penuh` (bawaan), `baca`, `duaKolom`, `sempit` | `READING_MAX`, `LEBAR_DUA_KOLOM`, `max-w-xl` dari `src/config/layout.ts` |
| `jarak` | `"4"` (bawaan), `"5"` | `space-y-4` baku (Keputusan 7); `"5"` hanya untuk migrasi yang harus mempertahankan tampilan |
| `induk` | `{ to, label }` | `TautanTombol` sekunder 44px + `ArrowLeft`, `aria-label` "Kembali ke {label}", kelas `no-print` |
| `status` | `siap` (bawaan), `memuat`, `galat` | `memuat`: `aria-busy`, subjudul "Memuat…", `kerangka` atau 3 blok `KerangkaMemuat` (hanya blok berdenyut, `motion-reduce:animate-none`). `galat`: wajib `galat={{ pesan, bantuan?, ulangi? }}`; tipe memaksanya |
| `className` | string | Ditempel di belakang, tanpa penggabung kelas |

Galat: kartu `role="alert"`, ikon, `pesan` (apa yang belum terjadi), `bantuan` (bawaan "Data Anda tetap aman. Periksa koneksi, lalu coba lagi."), tombol "Coba lagi" bila `ulangi` ada. Jangan memasukkan `err.message` mentah.

Tes: `src/test/design_system.test.tsx` ("Halaman (DS6)", 7 tes). Katalog: bagian "Halaman". Migrasi (DS7): 34 halaman memakai `Halaman`; baseline `pembungkus-halaman` mencatat 5 sisa yang sengaja (lihat `DESIGN.md`, Status migrasi).

## 9. `BarProgres`, `Banner`, `GelembungIkon` (DS9)

Usulan dan keputusan: `KOMPONEN-TERTUNDA.md`. Tes: `src/test/design_system.test.tsx` (DS9). Katalog: bagian Banner, BarProgres, GelembungIkon.

- **`BarProgres`** (`BarProgres.tsx`): `nilai`, `maks=100`, `label` (wajib), `nada` primer/peringatan/bahaya, `tinggi` sm (h-2)/md (h-2.5)/lg (h-3), `latar` track/kaca. Hanya `<span>`, sah di dalam tombol. `nilai` dipotong ke 0..`maks` (juga di `aria-valuenow`). Isi peringatan `bg-warning-bar`. Selalu `transition-all duration-300` (mati lewat aturan reduced-motion global).
- **`Banner`** (`Banner.tsx`): `nada` info/peringatan/bahaya/primer, `ikon` (dekoratif), `aksi`, `peran` alert/status. Satu bentuk `rounded-control p-3.5 text-13`.
- **`GelembungIkon`** (`GelembungIkon.tsx`): `warna` (kunci `WARNA` di `UbinFitur`), `ikon`, `ukuran` 9/10.
- **Token** `--warning-bar` terang `#A86F0E`, gelap `#E0A73E`; utilitas `bg-warning-bar`.
- **Penghapusan:** `GratisBadge` dan `ScheduleStatusBadge` (tanpa pemakai).
- **Penjaga:** aturan `bar-manual` (baseline 0) dan `banner-manual` (baseline 17: panel hapus 6, ubin data, banner berbentuk tautan atau kompleks).
