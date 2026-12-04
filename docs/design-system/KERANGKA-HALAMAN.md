# Kerangka halaman (DS6)

> **Disetujui** (semua rekomendasi bagian 4, dan mockup memuat/galat/induk). Komponen `Halaman` sudah ada dan terdaftar di katalog; kontrak di `KOMPONEN.md` bagian 8. **Migrasi (DS7) selesai untuk 34 halaman**; 5 pembungkus sengaja tertinggal. Sumber: pembacaan `src/modules/*/pages`, `src/modules/bayi/**/*Halaman|*View`, `src/shell/**`, `src/config/layout.ts` pada `main` setelah PR #56.

## 1. Yang sudah seragam

`AppShell` (`src/shell/components/AppShell.tsx`) sudah menjadi kerangka seluruh aplikasi: bar atas, tombol kembali ke Beranda Kula, nav bawah atau sidebar, pil aksi utama, dan `PAGE_CONTAINER` dengan padding bawah. **Yang kurang bukan kerangka aplikasi, tapi kerangka di dalam isi halaman.** `Bayi/pages/*Page.tsx` hanya pembungkus rute tipis; kerangka sebenarnya ada di `*Halaman`/`*View`.

## 2. Yang ditulis ulang di tiap halaman (ukuran nyata)

| Bagian | Fakta | Masalah |
|---|---|---|
| Pembungkus isi | ≈40 pembungkus `space-y-N animate-fadeIn w-full` dalam **12 varian** | Jarak 4 (28×), 5 (9×), 6 (2×); lebar: tanpa batas (20×), `READING_MAX` 880px (12×), `max-w-[720px] mx-auto` (3×), `max-w-xl` (2×), dua kolom `lg:max-w-5xl`, `lg:max-w-[1200px]` |
| Judul | `PageHeader` di 42 tempat | Sudah seragam. `BerandaView` dan `Launcher` memakai `h1` sendiri (sengaja: beranda) |
| Kembali ke induk | 3 halaman, **3 bentuk berbeda**: tombol di bar alat (`RingkasanDokterView`, `ArrowLeft` + "Kembali ke Tumbuh kembang"), `LaporanPage` (chevron di pemilih bulan), `AndroidPendampingPage` | `AppShell` hanya bisa kembali ke Beranda Kula; halaman anak tidak punya jalan kembali yang baku |
| Memuat | 4 skeleton buatan sendiri (Ringkasan, Perlu dicek, Tagihan, Keluarga); `animate-pulse` dipasang di pembungkus | Bentuk berbeda; `animate-pulse` di akar ikut menggerakkan isi bila ada |
| Kosong | `EmptyState` dipakai 7 halaman | Sudah komponen; hanya perlu ditempatkan di kerangka |
| Galat memuat | `role="alert"` di 17 berkas, tiap halaman menulis sendiri | Tidak ada tampilan baku "gagal memuat + coba lagi" |

## 3. Usulan

Satu komponen `Halaman` (`src/components/common/Halaman.tsx`) yang membungkus pembungkus + `PageHeader` + keadaan. Bukan template per jenis halaman: halaman kita berbeda **isinya**, bukan strukturnya, dan tiap template hanya akan punya 1 sampai 3 pemakai (melanggar aturan ≥ 2 tempat).

```
<Halaman
  judul="Tagihan" subjudul=… aksi=…        // → PageHeader (tetap ada, dipakai di dalam)
  lebar="baca" | "penuh" | "duaKolom" | "sempit"
  jarak="4" | "5"                           // default 4
  induk={{ to, label }}                     // tautan kembali ke halaman induk (opsional)
  status="siap" | "memuat" | "galat"
  kerangka={<…blok…/>}                      // isi saat memuat (opsional; ada bawaan)
  galat={{ pesan, ulangi }}                 // tampilan galat baku
>
```

- `lebar`: `penuh` (tanpa batas), `baca` (`READING_MAX`), `duaKolom` (`READING_MAX` + `LEBAR_DUA_KOLOM`), `sempit` (`max-w-xl`). Nilai lain (`720px`, `1200px`) dipetakan ke yang terdekat atau tetap lewat `className`.
- `memuat`: `aria-busy`, animasi pulse hanya di blok (bukan akar), mati pada `prefers-reduced-motion`.
- `galat`: ikon + kalimat apa yang belum terjadi + tombol "Coba lagi" (`Tombol`); teks mengikuti GLOSSARY, tidak menampilkan `err.message` mentah.
- `induk`: satu bentuk: tautan `TautanTombol` sekunder 44px dengan panah di atas judul, tersembunyi saat cetak.
- Penjaga `cek-desain` diperluas: pembungkus `space-y-N animate-fadeIn w-full` ditulis manual dihitung dalam baseline (tidak boleh naik).
- Migrasi: sesi terpisah (DS7), per modul, dengan tes snapshot DOM seperti DS3.

## 4. Keputusan yang saya butuhkan

1. **Cakupan.** (a) Hanya pembungkus + `PageHeader` + `induk`; (b) **a + status memuat/galat (rekomendasi)**; (c) b + template per jenis halaman (daftar, formulir, dasbor). Rekomendasi (b): memuat dan galat ada di 17 dan 4 tempat, template belum punya pemakai ganda.
2. **Jarak antar blok.** Seragamkan ke 4 (rekomendasi; cocok Keputusan 7 `DESIGN.md`, 28 dari 39 pemakaian) atau pertahankan prop `jarak` 4/5. Menyeragamkan mengubah 9 halaman sebesar 4px antar blok (Bantuan, Ajari Kula, Impor CSV, Tempel teks, Beranda Bayi, Lainnya, dan lain-lain), satu-satunya perubahan tampilan di sini selain butir 3.
3. **Tombol kembali ke induk.** Satu bentuk baku di atas judul (rekomendasi) mengubah tampilan 3 halaman; atau biarkan apa adanya dan tunda.
4. **Lebar.** Setuju empat nilai di atas, dan `max-w-[720px] mx-auto` (Bantuan, 3 halaman) menjadi `baca` 880px (rekomendasi: lebih konsisten; teks sedikit lebih lebar) atau tetap `sempit`.
5. **Mockup visual** keadaan memuat/galat/induk sebelum kode? Ya (rekomendasi, seperti katalog DS2) atau langsung kode.
