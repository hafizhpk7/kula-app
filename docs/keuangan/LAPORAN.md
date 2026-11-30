# Laporan dan tren (K6)

Layar `#/keuangan-keluarga/laporan`, di balik flag `VITE_FEATURE_LAPORAN_KEUANGAN` (default mati). Tanpa skema baru, tanpa rules baru, tanpa pencatatan data: hanya membaca transaksi dan biaya vaksin yang sudah ada.

## Isi

- **Bulanan:** total masuk, keluar, selisih; perubahan dibanding bulan lalu; kategori dengan **kenaikan terbesar** (rupiah); tabel kategori (total, bagian, dibanding bulan lalu, anggaran dengan status teks); **tren 12 bulan** masuk dan keluar; **tren 12 bulan per kategori** (5 terbesar + "Lainnya").
- **Tahunan:** total tahun, rata-rata per bulan, bulan paling boros, per bulan, per kategori terhadap anggaran, tren per kategori.
- **Anggaran:** anggaran di aplikasi adalah nilai bulanan per kategori. Laporan tahunan memakai anggaran bulanan × jumlah bulan berjalan (12 untuk tahun lalu, sampai bulan ini untuk tahun ini). Kategori beranggaran tetap tampil walau belum ada pengeluaran.
- **Ekspor Excel** (`utils/export.ts`): lembar Ringkasan, Kategori (dengan anggaran, sisa, status), tren bulanan atau per bulan, tren kategori. Nominal berupa angka.

## Data

Laporan membaca rentang sendiri (12 bulan berakhir di bulan terpilih, atau satu tahun kalender) lewat langganan transaksi yang sama dengan Ringkasan, hanya saat layar terbuka. Biaya vaksin ikut bila "Sertakan biaya vaksin" menyala di Pengaturan. Logika murni di `utils/laporan.ts`.

## Aksesibilitas

- Grafik punya `role="img"` dengan label yang memuat angka tiap bulan, keterangan di bawah grafik, dan **tabel** ("Lihat sebagai tabel").
- Seri **tidak dibedakan hanya lewat warna**: batang pengeluaran bergaris miring vs pemasukan polos; garis kategori punya pola putus-putus dan bentuk penanda berbeda (lingkaran, kotak, segitiga, belah ketupat, silang, bintang) yang disebut di keterangan.
- Perubahan ditulis dengan teks dan ikon ("Naik 38%", "Turun 27%"); status anggaran ditulis ("Melewati anggaran (lebih Rp...)") dengan `progressbar` berlabel.

## Terverifikasi

Logika (15 tes), layar (6 tes + tes flag mati), dan di browser (emulator, data 14 bulan, desktop dan lebar HP, tanpa gulir mendatar). Dicek dengan data sintetis; tampilan di HP sungguhan belum.
