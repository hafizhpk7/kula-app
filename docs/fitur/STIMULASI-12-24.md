# Stimulasi 12-24 bulan (L2)

Konten baru: **27 aktivitas** untuk 12-17 bulan (16) dan 18-23 bulan (11), ditranskripsi dari **Pedoman SDIDTK 2022** (`docs/sumber/BUKU-PEDOMAN-SDIDTK-revisi-23082022.pdf`), Tabel 3.7 "Tahapan perkembangan, stimulasi, dan red flags perkembangan anak umur 0-72 bulan". Total aktivitas sekarang 39 (0-23 bulan). Tampil hanya bila flag `tumbuhKembang` menyala.

Semua butir: `sumber`, `halamanPdf`, `versi` (`S2-2022-08`), `perluReview: true`, dan `keselamatan` terisi. Tidak ada konten medis yang ditulis dari ingatan.

## Sumber

| Bagian di Pedoman | Halaman PDF (cetak) | Dipakai |
|---|---|---|
| Umur 12-17 bulan: stimulasi | 63-66 (50-53) | 16 aktivitas |
| Umur 18-23 bulan: stimulasi | 68-71 (55-58); bagian aktivitas di 69-71 | 11 aktivitas |
| Kalimat keselamatan umum: ruang aman, produk pembersih | 63 (50) | dikutip per butir |
| Kalimat keselamatan umum: pengawasan benda kecil | 183 (170), bagian intervensi dini | dikutip per butir |
| Buku KIA 2024, "12 - 24 bulan" dan keselamatan umum stimulasi | 33-34 | dikutip per butir |

Nomor halaman mengikuti nomor **halaman PDF** (indeks berkas), seperti di `MANIFEST.md`. Permintaan awal menyebut "hlm 62": halaman PDF 62 masih milik bagian 9 bulan; umur 12 bulan mulai di halaman PDF 63.

## Cara transkripsi

- Judul dan langkah **disalin dari teks halaman** (dibaca dengan `scripts/pdfteks.swift`), satu kalimat sumber menjadi satu langkah, 2-4 langkah per aktivitas. Perubahan hanya: tanda kutip lengkung menjadi lurus, dan satu salah baca huruf di lapisan teks PDF ("la mungkin" menjadi "Ia mungkin"). Kalimat "Beli atau buat balok-balok kecil..." disalin apa adanya (tanpa merek dan tanpa tautan).
- **Diperiksa otomatis saat pengerjaan:** setiap kalimat langkah dicocokkan dengan teks halaman yang dikutip (semua cocok), dan setiap kutipan keselamatan dicocokkan dengan halaman dokumennya (semua cocok). Pemeriksaan ini memakai PDFKit lokal dan tidak dijalankan di CI.
- `keselamatanDariSumber: "aktivitas"` (3 butir) bila sumber menulis keselamatan untuk aktivitas itu (tangga, mangkok, keseimbangan); selain itu `"umum"` dengan `keselamatanSumber` yang memuat dokumen, halaman, dan kutipan.
- `domain` dan pengelompokan umur mengikuti judul bagian di sumber ("Motorik kasar", "Motorik halus dan adaptif", "Bicara dan bahasa", "Sosialisasi dan kemandirian"); pembagian ke domain adalah pengelompokan Kula, bukan label sumber, dan ikut ditinjau.

## Yang tidak dipakai

Butir stimulasi di sumber yang **hanya berupa judul** atau **satu kalimat** tidak dijadikan aktivitas, karena skema meminta 2-4 langkah dan langkah tidak boleh dikarang: "Latih anak membungkuk memungut mainan", "Ajak anak bermain menyusun puzzle dan merangkai manik besar", "Melatih anak menemukan benda", "Ajak anak bernyanyi lagu yang membutuhkan gerakan tubuh", "Ajak anak bermain petak umpet", "Melatih anak mendorong mainan dengan kaki", "Mengajak anak bermain puzzle", dan butir-butir umum pengasuhan (rutinitas, pujian, respons terhadap perilaku). Itu bisa jadi tambahan setelah ada keputusan cara mengisi langkahnya. **24-35 bulan belum dikerjakan** (aplikasi sekarang berhenti di 23 bulan; umur 24 bulan ke atas menampilkan "belum tersedia").

## Pemetaan animasi (PETA-ANIMASI.md)

Dari 27 aktivitas baru, **1** punya gerakan: `stim-12-17-masuk-keluar` memakai `masukkan-wadah` (gerakan yang sama dengan `stim-6-8-wadah`). 26 lainnya tanpa animasi dengan alasan yang sudah ada: `belum-dibuat` (berjalan mundur, tangga, berjinjit, bola, menyusun balok, mangkok bersarang, suara dari benda, keseimbangan: gerakan berjalan atau berdiri belum dibuat), `bahasa-konsep`, `kegiatan-harian`, `menggambar`, `butuh-perabot`, `emosi-sosial`. Tidak ada gerakan baru dan tidak ada ilustrasi baru; daftar ilustrasi aktivitas (C1) tetap 6.

## Yang perlu ditinjau tenaga kesehatan

Semua 27 butir `perluReview: true`. Yang paling perlu dilihat: (1) pengelompokan domain, (2) pemilihan kutipan keselamatan umum untuk butir yang di sumbernya tidak menulis keselamatan sendiri (mis. balok kecil, kancing, bola kecil memakai kalimat pengawasan benda kecil di halaman 183), (3) butir "Mengenal jenis kelamin" (isinya disalin apa adanya).

## Tes dan validasi

`scripts/validasi-konten.mjs` (bagian build) lolos: keselamatan dan sumber wajib, 2-4 langkah, tanpa kata klaim berlebihan, tanpa tautan atau ajakan beli. Tes yang berubah: jumlah dan sebaran umur di `stimulasi.test.ts`, empat tes yang mengandaikan "12 bulan ke atas belum ada konten" (umur uji dipindah ke 24 dan 26 bulan), dan ringkasan `PETA-ANIMASI.md`. Tes baru: rentang dan halaman butir 12-23 bulan, kutipan keselamatan lengkap, tanpa label diagnosis.
