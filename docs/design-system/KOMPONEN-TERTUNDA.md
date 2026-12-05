# Komponen tertunda (DS9)

> **Disetujui** (semua rekomendasi bagian 3 dan mockup) dan dikerjakan. Kontrak di `KOMPONEN.md` bagian 9. Audit dan usulan untuk empat butir yang ditunda di `DESIGN.md` ("Dampak ke sesi berikutnya"): `BarProgres` + token `warning-bar`, `Banner`, gelembung ikon, dan penghapusan `GratisBadge`/`ScheduleStatusBadge`. Dibaca pada `main` setelah PR #58.

## 1. Fakta

| Butir | Temuan |
|---|---|
| Badge usang | `GratisBadge` dan `ScheduleStatusBadge` (`components/common/Badges.tsx`) tidak punya pemakai di `src/` (hanya definisinya, tes pun tidak). Aman dihapus. |
| Bar progres | 9 `role="progressbar"` ditulis manual (Anggaran, Ringkasan ×2, Tabungan, Laporan, Pengaturan Bayi, Dashboard Bayi, Beranda Bayi, KPSP). Tinggi `h-2` (5×), `h-2.5` (3×), `h-3` (2×). Alur `bg-track border-field` di 7; Ringkasan hero `bg-surface/70` (di atas kartu tint); Laporan `bg-surface-sunken border-border` (batas di bawah 3:1). Logika warna isi (`danger`/`warning`/`primary`) ditulis ulang di 4 tempat. |
| Celah kontras bar | Isi `warning` (`#C98F28`) terhadap `track` (`#D6EBF0`) di terang **2,28:1** (< 3:1). Usulan Keputusan 9: token `warning-bar` terang `#A86F0E` = **3,44:1** (dihitung ulang dengan alat kontras hari ini). Gelap: `--warning` `#E0A73E` terhadap `track` gelap `#1F4757` = 4,66:1, sudah lolos, jadi tidak berubah. |
| Banner | ±14 blok tint bernada (`bg-{info,warning,danger,primary}-tint` + `border-{nada}/N`): FamilyEmpty, JoinPage ×3, FamilyPage, AuthScreen (galat), PWABanner, Ringkasan ×2, ImporCsv, KeuanganTab ×2, VaccineDetailModal, PengaturanPage. Variasinya liar: radius `card`/`control`/`xl`, padding `p-3`/`3.5`/`4`/`5`, alfa latar `/60` `/70` penuh, alfa batas 20/25/30/40. |
| Gelembung ikon | `WARNA[...]` dari `UbinFitur` ditulis inline di 5 tempat (`RiwayatPage`, `PengingatRilis`, `ArtikelPage` ×2, `BantuanPage`) sebagai `w-9/10 h-9/10 rounded-full flex items-center justify-center shrink-0`. `UbinFitur` sendiri `w-14` + cincin. Avatar bulat `bg-mod-*` (7) adalah hal lain; bukan bagian ini. |
| Di luar daftar tapi lebih besar | **Panel konfirmasi hapus** `role="alertdialog"` `danger-tint` identik bentuknya di 6 tempat (Jurnal, Momen, Mpasi, Resep, Pertumbuhan, RiwayatKpsp). **Chip pilihan aktif** `bg-primary-tint text-primary-text border-primary/40` di 16 tempat. **Lencana status** inline ±15 selain `Badges.tsx`. Kandidat DS10; tidak dikerjakan di sini kecuali Anda minta. |

## 2. Usulan API

```
<BarProgres
  nilai maks={100}            // aria-valuenow / aria-valuemax
  label="Anggaran Makan terpakai"   // aria-label, wajib
  nada="primer" | "peringatan" | "bahaya"
  tinggi="sm" (h-2) | "md" (h-2.5) | "lg" (h-3)
  latar="track" | "kaca"      // "kaca" = bg-surface/70, hanya untuk di atas kartu sorot
/>
<Banner nada="info" | "peringatan" | "bahaya" | "primer"
  ikon={Ikon} aksi={<Tautan/>} peran="alert"?>teks</Banner>
<GelembungIkon warna="hijau"… ikon={Ikon} ukuran="9" | "10" />
```

- `BarProgres`: isi `peringatan` memakai `bg-warning-bar` (token baru). Helper `nadaAnggaran(ratio)` untuk logika danger/warning/primer yang kini diulang.
- `Banner`: satu bentuk `rounded-control p-3.5`, latar tint penuh, batas `border-{nada}/30`, teks `text-text` (bahaya: `text-danger-text`), ikon dan aksi opsional.
- `GelembungIkon`: persis kelas yang sekarang; `UbinFitur` tetap, memakai peta `WARNA` yang sama.

## 3. Keputusan yang saya butuhkan

1. **Cakupan.** (a) Empat butir asli saja (rekomendasi) dan panel hapus, chip, lencana jadi DS10; (b) tambah panel konfirmasi hapus (6 tempat); (c) semua.
2. **Warna isi peringatan.** Token `warning-bar` terang `#A86F0E` (rekomendasi; isi bar kuning sedikit lebih gelap di Anggaran, Ringkasan, Laporan), atau biarkan celah 2,28:1.
3. **Bar Laporan** disamakan ke `track` + `border-field` (rekomendasi; menutup batas di bawah 3:1 dan mengubah tampilan sedikit), atau pertahankan.
4. **Banner satu bentuk** `rounded-control p-3.5`, latar penuh (rekomendasi; mengubah ±8 blok sedikit: radius, padding, alfa latar), atau dua ukuran (`biasa` control, `lega` card) agar Ringkasan dan PWABanner tidak berubah.
5. **Hapus `GratisBadge` dan `ScheduleStatusBadge`** (rekomendasi: ya).
6. **Mockup** Banner, BarProgres (terang dan gelap, dengan `warning-bar`) sebelum kode (rekomendasi: ya, seperti DS6).
