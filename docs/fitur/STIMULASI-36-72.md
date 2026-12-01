# Stimulasi 36-72 bulan (L2c)

Lanjutan [STIMULASI-24-35.md](STIMULASI-24-35.md): **40 aktivitas** untuk 36-72 bulan, ditranskripsi dari **Pedoman SDIDTK 2022** (`docs/sumber/BUKU-PEDOMAN-SDIDTK-revisi-23082022.pdf`), Tabel 3.7, bagian STIMULASI: 36-47 bulan (23 butir), 48-59 bulan (7), dan 60-72 bulan (10). Total aktivitas sekarang 98 (0-72 bulan). Tampil hanya bila flag `tumbuhKembang` menyala. Umur 73 bulan ke atas menampilkan "belum tersedia".

Semua butir: `sumber`, `halamanPdf`, `versi` (`S2-2022-08`), `perluReview: true`, dan `keselamatan` terisi dari sumber. Tidak ada konten medis yang ditulis dari ingatan.

## Sumber

| Bagian di Pedoman | Halaman PDF (cetak) | Dipakai |
|---|---|---|
| Umur 36-47 bulan: stimulasi | 77-80 (64-67) | 23 aktivitas |
| Umur 48-59 bulan: stimulasi | 82-83 (69-70) | 7 aktivitas |
| Umur 60-72 bulan: stimulasi | 85-87 (72-74); aktivitas di 86-87 | 10 aktivitas |
| Keselamatan: ruang aman | 63 (50) | dikutip per butir |
| Keselamatan: pengawasan benda kecil dan gunting mainan | 183 (170) | dikutip per butir |
| Buku KIA 2024, keselamatan umum stimulasi | 33 | dikutip per butir |

Tahapan perkembangan dan red flags (halaman 76, 80-81, 84-85, 88) tidak dijadikan aktivitas; keduanya milik Milestone dan KPSP.

## Cara transkripsi

Sama dengan L2 dan L2b: judul dan langkah disalin dari teks halaman (dibaca dengan `scripts/pdfteks.swift`), satu kalimat sumber menjadi satu langkah, 2-4 langkah per aktivitas, tanpa perubahan kata (kutip lengkung menjadi lurus). **Diperiksa otomatis saat pengerjaan:** semua judul, langkah, dan kutipan keselamatan dicocokkan dengan teks halaman 76-88 (semua cocok). Pemeriksaan memakai PDFKit lokal dan tidak dijalankan di CI.

Keselamatan: 2 butir `"aktivitas"` (naik-turun tangga, melempar benda kecil), yang kalimat keselamatannya ditulis sumber untuk aktivitas itu; 38 butir `"umum"` dengan kutipan halaman 63, 183, atau Buku KIA 33. Halaman 77-87 tidak menulis keselamatan per aktivitas untuk selebihnya.

## Yang tidak dipakai

Butir yang hanya satu kalimat atau judul tidak dijadikan aktivitas (langkah tidak boleh dikarang): 36-47 bulan: "Ajari anak makan dengan sendok dan garpu", "Bekerjasamalah dengan anak dalam memecahkan masalah", bicarakan emosi anak; 48-59 bulan: menggambar-menggunting-memilih-menempel, "Kenalkan konsep warna, nama-nama hari, huruf dan simbol", buku dan cerita, tata bahasa, pertanyaan 'mengapa', TV dan gawai (isinya sama dengan butir 24-35 bulan), mainan imajinasi, kegiatan membantu pekerjaan rumah, bicara tentang perasaan; 60-72 bulan: berjalan-jalan dan berburu, kotak seni, memprediksi cerita, rambu lalu lintas, makan bersama keluarga, membantah dan kata makian, mengingat alamat dan nomor telepon, eksplor minat.

**Dua butir sengaja ditinggal karena menyangkut keselamatan anak dan perlu keputusan:**
1. **"Ajari anak 4 bagian tubuh yang tidak boleh disentuh..." (halaman 79) dan "sentuhan yang aman dan area pribadi" (halaman 87):** satu kalimat per butir, jadi tidak memenuhi 2-4 langkah. Isinya penting; usul: tampilkan sebagai catatan keselamatan tersendiri dengan kutipan utuh, bukan aktivitas.
2. **"Membentuk kemandirian anak" (halaman 83):** menyarankan anak mengunjungi tetangga atau saudara "tanpa ditemani Anda" tanpa kalimat keselamatan di butirnya (halaman 85 untuk 60-72 bulan menyebut "tetap diawasi orang tua"). Tidak dimasukkan sampai ada keputusan kutipan keselamatannya.

## Keputusan: butir 48-59 untuk umur 60-72 bulan

Halaman 85 menulis "Lanjutkan stimulasi pada kelompok umur 48-59 bulan" untuk 60-72 bulan. Rentang butir 48-59 dipertahankan 48-59 (seperti judul bagiannya); akibatnya anak 60-72 bulan hanya melihat 10 butir 60-72 bulan. Bila ingin mengikuti kalimat itu, ubah `umurMaxBulan` 7 butir tersebut menjadi 72 (tidak mengubah isi).

## Pemetaan animasi

Tidak ada gerakan atau ilustrasi baru. Ke-40 butir **tanpa animasi**: `di-luar-karakter` (10: karakter dibuat sebagai bayi, D6; gerak kasar, gunting, menjahit, kerajinan), `bahasa-konsep` (14), `emosi-sosial` (5), `kegiatan-harian` (4), `benda-kecil` (4), `menggambar` (3). `PETA-ANIMASI.md` dibuat ulang.

## Yang perlu ditinjau tenaga kesehatan

Semua 40 butir `perluReview: true`. Yang paling perlu dilihat:
1. **Butir tanpa kalimat keselamatan di sumber:** memasak (memotong kue, menimbang), menyusun piring dan gelas berisi air, memanjat dan melompat, mandi sendiri (cuci tangan dan kaki, halaman 79). Memakai kutipan umum; apakah cukup?
2. **Melempar kerikil ke kaleng** (halaman 77): sumber menulis "Gunakan benda-benda yang tidak berbahaya"; kerikil juga benda kecil.
3. **Butir yang berbicara tentang disiplin** ("Melatih anak mematuhi peraturan keluarga", "Berkomunikasi dengan anak"): disalin apa adanya, termasuk larangan kekerasan dan hukuman badan.
4. **Pembagian domain** (pengelompokan Kula, bukan label sumber); butir mengenal waktu, uang, ukuran, dan hitung dimasukkan ke gerak halus dan adaptif.
5. **Kalimat sumber yang tampak keliru ketik** disalin apa adanya: "menggelompokkan" (halaman 82), "kancing tarik" untuk risleting (halaman 79).
6. **Rentang 48-59 vs 60-72** (lihat di atas) dan dua butir yang ditinggal.

## Tes dan validasi

`scripts/validasi-konten.mjs` lolos. Tes yang berubah: jumlah dan sebaran umur (98 aktivitas, 13 keselamatan dari aktivitas, 85 umum, setiap umur 0-72 bulan punya aktivitas), tes baru untuk rentang, halaman, versi, kutipan, dan klaim berlebihan butir 36-72 bulan, tiga tes "belum ada konten" dipindah ke 74 bulan (tes batas 73), dan ringkasan `PETA-ANIMASI.md`.
