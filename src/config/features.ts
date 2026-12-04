/**
 * Feature flag fitur baru. Terpisah dari flag auth di `app.ts`.
 *
 * Semua flag mati secara default, termasuk di build produksi. Untuk menyalakannya
 * di mesin lokal, buat `.env.local` (sudah di-ignore git) berisi misalnya:
 *   VITE_FEATURE_TUMBUH_KEMBANG=true
 *   VITE_FEATURE_REVISI_BAYI=true
 *
 * - `tumbuhKembang`: Kunjungan, Tumbuh kembang, Jurnal momen, Ringkasan dokter.
 * - `revisiBayi`: navigasi 4 slot, Beranda baru, dan halaman Lainnya (SKEMA-REVISI.md, RV1).
 * - `animasiTumbuh`: ilustrasi gerakan 3D (R4a spike): halaman pratinjau /bayi/pratinjau-gerakan.
 * - `mpasi`: halaman MPASI (P1): tahap makan sesuai umur, catatan makan, makanan yang sudah dicoba.
 * - `resep`: katalog resep MPASI dari Buku KIA dengan penyaring (P2). Butuh flag mpasi untuk saran dari catatan makan.
 * - `asisten`: Asisten Tahap 1 tanpa LLM (P3b, docs/fitur/ASISTEN-AI.md): cari konten bersumber, masak dari bahan, untuk dokter.
 * - `drafTransaksi`: Keuangan v2, layar "Perlu dicek": draf transaksi dari luar yang baru jadi transaksi setelah dikonfirmasi
 *   (K2, docs/keuangan/USULAN-K2.md). Butuh rules `drafTransaksi` dan `aturanKategori` sudah di-deploy untuk mode pribadi dan keluarga.
 * - `tagihan`: Keuangan v2, tagihan jatuh tempo dari aturan berulang yang tidak dicatat otomatis (K5, docs/keuangan/USULAN-K5.md).
 *   Butuh rules `catatOtomatis` di aturan berulang sudah di-deploy untuk mode pribadi dan keluarga.
 * - `imporCsv`: Keuangan v2, impor mutasi CSV ke "Perlu dicek" (K3). Diproses di perangkat, tanpa unggahan. Butuh flag `drafTransaksi`
 *   dan rules `drafTransaksi` di-deploy.
 * - `tangkapTeks`: Keuangan v2, "Tempel teks" notifikasi dan "Bagikan ke Kula" (Web Share Target) ke "Perlu dicek" (K4a). Diproses di perangkat.
 *   Butuh flag `drafTransaksi` dan rules `drafTransaksi` di-deploy. Flag ini juga menambah `share_target` ke manifest PWA saat build.
 * - `pushNotif`: push notifikasi gratis untuk pengingat imunisasi, KPSP, dan tagihan (PN2, docs/fitur/PUSH-OPSI.md). Butuh Worker Cloudflare yang
 *   sudah di-deploy (docs/fitur/PUSH-DEPLOY.md) serta `VITE_PUSH_WORKER_URL` dan `VITE_VAPID_PUBLIC_KEY` saat build. Flag ini juga menambah handler push ke service worker.
 * - `laporanKeuangan`: Keuangan v2, layar Laporan: bulanan dan tahunan, tren per kategori, perbandingan anggaran, ekspor Excel (K6).
 * - `biayaAnak`: Keuangan v2, label anak pada transaksi dan laporan "Biaya per anak" (K7, docs/keuangan/USULAN-K7.md). Butuh rules `anakId` di-deploy
 *   untuk mode pribadi dan keluarga.
 * - `fotoStruk`: Keuangan v2, foto struk pada transaksi dan draf (L1, docs/keuangan/USULAN-L1.md). Butuh rules `strukFoto` dan `fotoStrukId` di-deploy,
 *   dan batas kuota database sudah dicek (database produksi memakai AI shared quota). JANGAN dinyalakan di produksi sebelum itu.
 * - `androidPendamping`: Keuangan v2, jalur app pendamping Android yang membaca notifikasi transaksi dari penyedia yang diizinkan (NA1/NA2,
 *   docs/keuangan/ANDROID-PENDAMPING.md). Hanya berpengaruh di app Capacitor Android; di web tidak melakukan apa pun. Butuh `drafTransaksi`.
 * - `bantuan`: pusat Bantuan (`/bantuan`): panduan memakai layar yang ada, dengan pencarian. Panduan untuk fitur yang flag-nya mati tidak ditampilkan.
 * - `tur`: tur pengguna baru di Beranda Bayi (kartu ajakan Kura dan tur 5 langkah). Hanya tampil bila `revisiBayi` menyala. Penanda selesai disimpan di perangkat.
 * - `catatanRilis`: lembar "Baru di Kula" sekali setelah pembaruan dan halaman Riwayat pembaruan (`/pembaruan`). Isinya dari `modules/rilis/catatan.ts`; butir untuk fitur yang flag-nya mati tidak tampil.
 * - `kabarFitur`: pilihan "Fitur baru" di Pengaturan notifikasi: satu push tanpa isi per versi rilis, bila pemilik mengumumkannya lewat Worker
 *   (`POST /kabar`, docs/fitur/PUSH-DEPLOY.md). Butuh `pushNotif`, migrasi D1 0002 dan Worker versi baru sudah ter-deploy, dan sebaiknya `catatanRilis` (tujuan ketukan).
 * - `fotoMomen`: foto di Momen (R3b, D4; docs/fitur/USULAN-R3B.md). Butuh rules dan indeks R3b sudah di-deploy.
 */
export const FEATURES = {
  tumbuhKembang: import.meta.env.VITE_FEATURE_TUMBUH_KEMBANG === "true",
  revisiBayi: import.meta.env.VITE_FEATURE_REVISI_BAYI === "true",
  fotoMomen: import.meta.env.VITE_FEATURE_FOTO_MOMEN === "true",
  animasiTumbuh: import.meta.env.VITE_FEATURE_ANIMASI_TUMBUH === "true",
  mpasi: import.meta.env.VITE_FEATURE_MPASI === "true",
  resep: import.meta.env.VITE_FEATURE_RESEP === "true",
  asisten: import.meta.env.VITE_FEATURE_ASISTEN === "true",
  drafTransaksi: import.meta.env.VITE_FEATURE_DRAF_TRANSAKSI === "true",
  tagihan: import.meta.env.VITE_FEATURE_TAGIHAN === "true",
  imporCsv: import.meta.env.VITE_FEATURE_IMPOR_CSV === "true",
  tangkapTeks: import.meta.env.VITE_FEATURE_TANGKAP_TEKS === "true",
  pushNotif: import.meta.env.VITE_FEATURE_PUSH_NOTIF === "true",
  laporanKeuangan: import.meta.env.VITE_FEATURE_LAPORAN_KEUANGAN === "true",
  biayaAnak: import.meta.env.VITE_FEATURE_BIAYA_ANAK === "true",
  fotoStruk: import.meta.env.VITE_FEATURE_FOTO_STRUK === "true",
  androidPendamping: import.meta.env.VITE_FEATURE_ANDROID_PENDAMPING === "true",
  bantuan: import.meta.env.VITE_FEATURE_BANTUAN === "true",
  tur: import.meta.env.VITE_FEATURE_TUR === "true",
  catatanRilis: import.meta.env.VITE_FEATURE_CATATAN_RILIS === "true",
  kabarFitur: import.meta.env.VITE_FEATURE_KABAR_FITUR === "true"
} as const;
