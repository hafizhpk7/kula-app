# Catatan keselamatan: sentuhan yang aman dan area pribadi (L2d)

Satu **catatan keselamatan** di kartu stimulasi untuk anak umur **36-72 bulan**. Ini bukan aktivitas: tidak masuk pilihan harian, tidak ada tombol "Sudah dicoba", ganti, atau sembunyikan, dan tidak menyimpan apa pun. Tampil hanya bila flag `tumbuhKembang` menyala. Kartu berupa lipatan tertutup di bawah kartu "Coba ini hari ini" (juga saat semua aktivitas disembunyikan), berjudul "Catatan keselamatan: sentuhan yang aman dan area pribadi".

Mengapa tidak aktivitas: skema aktivitas meminta 2-4 langkah, dan di sumber masing-masing butir hanya satu atau dua kalimat. Langkah tidak boleh dikarang, jadi isinya ditampilkan sebagai **kutipan utuh dengan sumber dan halaman**.

## Isi (6 kutipan, tidak diubah)

| # | Sumber | Halaman PDF |
|---|---|---|
| 1 | Pedoman SDIDTK 2022: "Ajari anak 4 bagian tubuh yang tidak boleh disentuh dan dipegang orang lain kecuali oleh orang tua dan dokter yaitu: mulut, dada, di sela-sela paha dan pantat." | 79 (stimulasi 36-47 bulan) |
| 2 | Pedoman: "Ajarkan kepada anak untuk tidak mau diajak orang lain tanpa diketahui oleh orang tua" | 79 |
| 3 | Pedoman: "Ajarkan anak mengenai 'sentuhan yang aman' dan 'area pribadi'. Tidak ada yang boleh menyentuhnya kecuali dokter atau perawat saat memeriksa atau orang tua saat sedang membersihkan bagian tubuhnya" | 87 (stimulasi 60-72 bulan) |
| 4 | Buku KIA 2024, "Perlindungan Anak": "Ajarkan anak: Tidak boleh ada orang yang menyentuh bagian pribadinya, seperti kelamin, paha, dada, pantat dan kaki." | 47 |
| 5 | Buku KIA 2024: "Awas! Banyak pelaku kekerasan fisik dan kejahatan seksual dilakukan oleh orang yang dikenal anak." | 47 |
| 6 | Buku KIA 2024: "Jika anak cerita sesuatu hal yang sekiranya membahayakan, tanya anak bagaimana mereka menghindari bahaya tersebut" | 47 |

Kata-kata disalin apa adanya; satu-satunya perubahan di teks adalah tanda minus khusus di "sela−sela" (PDF) menjadi tanda hubung biasa. Tanda baca akhir mengikuti sumber (kutipan 2, 3, dan 6 tidak berakhir titik di sumber). Dicocokkan otomatis dengan teks halaman (halaman 79 dan 87 Pedoman, 47 KIA) saat pengerjaan, lokal dan bukan di CI.

Tidak dipakai dari halaman KIA 47: daftar tanda-tanda kekerasan (memar, gangguan makan dan tidur, perubahan perilaku, infeksi menular seksual), "Ketahui selalu keberadaan anak Anda", dan "Pastikan pengasuh anak Anda dapat dipercaya". Isinya relevan tetapi bukan soal mengajari anak; bisa ditambah bila tenaga kesehatan menghendaki.

## Rentang umur dan metadata

36-72 bulan: gabungan stimulasi 36-47 bulan (halaman 79) dan 60-72 bulan (halaman 87). Sumber tidak menulis butir sejenis untuk 48-59 bulan, tetapi catatan tetap tampil di rentang itu karena sumber KIA berlaku umum dan catatan berbentuk kutipan, bukan aktivitas. `perluReview: true`, versi `S2-2022-08; KIA-2024`. Label "menunggu tinjauan tenaga kesehatan" di kartu stimulasi dan catatan ini dihapus atas keputusan pemilik; penanda `perluReview` di data tetap ada.

## Yang perlu ditinjau tenaga kesehatan

1. **Daftar bagian tubuh berbeda antar sumber** dan ditampilkan apa adanya, masing-masing dengan sumbernya: Pedoman halaman 79 menyebut mulut, dada, sela-sela paha, pantat; KIA halaman 47 menyebut kelamin, paha, dada, pantat, kaki; Pedoman halaman 87 tidak menyebut daftar. Apakah perlu satu rumusan?
2. **Kutipan 2** ("tidak mau diajak orang lain tanpa diketahui oleh orang tua") tanpa konteks tambahan.
3. **Rentang umur** (termasuk 48-59 bulan) dan apakah kutipan tambahan dari KIA halaman 47 (di atas) perlu ikut.
4. **Bahasa antarmuka** yang ditulis Kula, bukan sumber: judul "Sentuhan yang aman dan area pribadi" (mengikuti istilah halaman 87) dan kalimat pengantar "Ini catatan, bukan aktivitas dan bukan penilaian."

## Perubahan lain di PR ini

Pesan "Aktivitas untuk umur ini belum tersedia." di kartu stimulasi masih menulis "untuk bayi umur 0 sampai 11 bulan" (tertinggal sejak L2). Sekarang mengikuti konten: "untuk umur 0 sampai 72 bulan".

## Teknis

- Konten: `src/modules/bayi/tumbuhkembang/content/stimulasi/catatan-keselamatan.json`; tipe dan `catatanKeselamatanUntukUmur` di `stimulasiKonten.ts`; tampilan `components/CatatanKeselamatanKartu.tsx`, dipasang di `KartuStimulasi.tsx`.
- `scripts/validasi-konten.mjs` (bagian build) kini memeriksa catatan: id unik, rentang umur, sumber, versi, `perluReview`, dan tiap butir wajib bersumber dengan halaman.
- Tes: `src/test/tumbuhkembang/catatan_keselamatan.test.tsx` (konten, rentang umur, tampilan tertutup dan terbuka, bukan aktivitas, validasi build).
- Tanpa perubahan rules, skema Firestore, atau flag baru; tidak ada data yang disimpan. Tampilan belum dicek di peramban atau HP.
