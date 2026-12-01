# Stimulasi 24-35 bulan (L2b)

Lanjutan [STIMULASI-12-24.md](STIMULASI-12-24.md): **19 aktivitas** untuk 24-35 bulan, ditranskripsi dari **Pedoman SDIDTK 2022** (`docs/sumber/BUKU-PEDOMAN-SDIDTK-revisi-23082022.pdf`), bagian "Umur 24-35 bulan", Tabel 3.7, bagian STIMULASI. Total aktivitas sekarang 58 (0-35 bulan). Tampil hanya bila flag `tumbuhKembang` menyala. 36-72 bulan dikerjakan terpisah, lihat `STIMULASI-36-72.md`.

Semua butir: `sumber`, `halamanPdf`, `versi` (`S2-2022-08`), `perluReview: true`, dan `keselamatan` terisi dari kutipan sumber. Tidak ada konten medis yang ditulis dari ingatan.

## Sumber

| Bagian di Pedoman | Halaman PDF (cetak) | Dipakai |
|---|---|---|
| Umur 24-35 bulan: stimulasi | 72-75 (59-62) | 19 aktivitas |
| Keselamatan: ruang aman | 63 (50) | dikutip per butir |
| Keselamatan: pengawasan benda kecil dan gunting mainan | 183 (170) | dikutip per butir |
| Buku KIA 2024, keselamatan umum stimulasi | 33 | dikutip per butir |

Tahapan perkembangan (halaman 72) dan red flags 24 bulan (halaman 75) **tidak** dijadikan aktivitas; keduanya milik fitur Milestone dan KPSP.

## Cara transkripsi

Sama dengan L2: judul dan langkah disalin dari teks halaman (dibaca dengan `scripts/pdfteks.swift`), satu kalimat sumber menjadi satu langkah, 2-4 langkah per aktivitas. Tanda kutip lengkung menjadi lurus; tidak ada perubahan kata. Kalimat "Beli atau buat 1 set balok mainan anak." disalin apa adanya (tanpa merek dan tanpa tautan).

**Diperiksa otomatis saat pengerjaan:** setiap judul dan langkah dicocokkan dengan teks halaman 72-75 (semua cocok, termasuk kalimat yang melintasi pergantian halaman 73-74), dan setiap kutipan keselamatan dicocokkan dengan teks halamannya (semua cocok). Pemeriksaan ini memakai PDFKit lokal dan tidak dijalankan di CI.

Semua 19 butir `keselamatanDariSumber: "umum"`: halaman 72-75 tidak menulis keselamatan per aktivitas. Pemilihan kutipan: ruang aman (halaman 63) untuk lompat dan lempar-tangkap; pengawasan benda kecil (halaman 183) untuk puzzle, mengelompokkan benda, konsep jumlah, dan balok; pengawasan gunting mainan (halaman 183) untuk gambar tempelan; kalimat Buku KIA untuk selebihnya.

## Yang tidak dipakai

Butir yang hanya berupa judul atau satu kalimat tidak dijadikan aktivitas (skema meminta 2-4 langkah dan langkah tidak boleh dikarang): "Dorong agar anak mau memanjat, berlari, melompat..." (satu kalimat dengan contoh), "Jangan mengoreksi anak...", "Berikan perhatian kepada anak dan puji...", "Melatih anak menemukan benda" (daftar bercampur), "Melatih anak menyebut nama lengkap", "Ajari anak mengidentifikasi bagian tubuh, hewan...", "Bujuk dan tenangkan ketika anak kecewa", "Sering-sering ajak anak pergi ke luar", "Dorong agar anak mau bercerita", "Ajari anak makan dengan sendok dan garpu", "Pada umur ini, anak akan bermain bersama temannya...", dan "Ajak anak berbicara dengan menggunakan 2 kata...".

## Pemetaan animasi

Tidak ada gerakan baru dan tidak ada ilustrasi baru. Ke-19 butir **tanpa animasi** dengan alasan yang sudah ada di `PETA-ANIMASI.md`: `belum-dibuat` (melompat, lempar-tangkap, balok), `benda-kecil` (puzzle, mengelompokkan, konsep jumlah), `menggambar` (gambar tempelan, proyek seni), `bahasa-konsep` (7), `wajah-suara` (1), `kegiatan-harian` (4). Catatan: karakter animasi dibuat sebagai bayi (D6); untuk 30-35 bulan itu juga alasan `di-luar-karakter`, tetapi satu butir mencakup seluruh 24-35 bulan sehingga alasan spesifik yang dipakai.

## Yang perlu ditinjau tenaga kesehatan

Semua 19 butir `perluReview: true`. Yang paling perlu dilihat:
1. **Pembagian domain** (pengelompokan Kula, bukan label sumber): puzzle, mengelompokkan benda, mencocokkan gambar, dan konsep jumlah dimasukkan ke gerak halus dan adaptif.
2. **Pemilihan kutipan keselamatan** untuk butir yang di sumbernya tidak menulis keselamatan sendiri.
3. **"Memberikan pendampingan saat menonton TV atau bermain gadget":** memuat batas "maksimal 1 jam per hari", disalin apa adanya dari sumber. Mohon dicek apakah selaras dengan rekomendasi terbaru.
4. **"Mengajak anak membuat gambar tempelan":** memakai "gunting untuk anak"; sumber hanya menyebut pengawasan di halaman 183.
5. **Satu rentang 24-35 bulan:** sumber tidak membagi stimulasi di dalam rentang ini, jadi butir tampil untuk semua umur 24-35 bulan.

## Tes dan validasi

`scripts/validasi-konten.mjs` lolos. Tes yang berubah: jumlah dan sebaran umur di `stimulasi.test.ts` (58 aktivitas, 47 keselamatan umum, setiap umur 0-35 bulan punya aktivitas), tes baru untuk rentang, halaman, versi, dan kutipan butir 24-35 bulan, empat tes yang mengandaikan "24 bulan ke atas belum ada konten" (umur uji dipindah ke 36 dan 38 bulan), dan ringkasan `PETA-ANIMASI.md`.
