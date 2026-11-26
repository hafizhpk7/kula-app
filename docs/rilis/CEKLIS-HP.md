# Ceklis tes di HP asli

Satu daftar untuk semua butir "perlu dites di HP asli" dari dokumen lama, dikelompokkan per flag. Sumbernya: `docs/ux/AUDIT.md` (5c), `docs/ux/AUDIT-RECHECK.md`, `docs/fitur/SKEMA-REVISI.md`, `docs/fitur/BACKLOG.md`, `SKEMA-FASE6.md`, `USULAN-R3B.md`, dan `ASISTEN-AI.md`. Butir bertanda **baru** ditambahkan di R0.4 dari alur fitur yang belum punya butir tes sendiri.

Cara memakai:
- Tes di build yang flag-nya sudah menyala (lihat urutan di [`RILIS-0.md`](RILIS-0.md), bagian "Urutan menyalakan"), idealnya di deployment Preview dulu, belum di Production.
- Minimal dua HP: satu iPhone (Safari dan PWA terpasang) dan satu Android (Chrome, tab biasa dan terpasang). Catat model dan versi OS di kolom Catatan.
- **Wajib** (✔) = harus lulus sebelum flag itu dinyalakan di Production. Butir lain dicatat tapi tidak menahan.
- Kolom **Hasil**: isi `Lulus`, `Gagal` (jelaskan di Catatan), atau `N/A`. Jangan dihapus butirnya.
- Jangan memakai data anak sungguhan untuk tes kamera atau foto. Pakai akun uji.

## U. Umum (tanpa flag, berlaku di semua layar)

| ID | Wajib | Butir | Sumber | Hasil | Catatan |
|---|---|---|---|---|---|
| U-1 | ✔ | iPhone Safari dan PWA standalone: nav bawah dan pil aksi tidak tertutup home indicator; notch tidak menutupi bar atas | AUDIT 5c-1, RECHECK-2 (MOB-1/2) | | |
| U-2 | ✔ | iOS: fokus ke Nominal di Catat transaksi: halaman tidak zoom sendiri, tombol Simpan tidak tertutup keyboard. Coba juga input paling bawah di "Tandai sudah diberikan" | AUDIT 5c-2 (MOB-3/6) | | |
| U-3 | ✔ | iOS: sheet terbuka lalu seret/overscroll: halaman di belakang tidak ikut bergeser; sheet bertumpuk (konfirmasi di atas sheet lain) tetap benar | AUDIT 5c-3 (MOB-7) | | |
| U-4 |  | Android Chrome (tab biasa dan terpasang): tarik dari atas tidak me-reload saat menggulir; tinggi Launcher dan Login benar saat URL bar mengecil | AUDIT 5c-4, RECHECK-5 (MOB-4/8) | | |
| U-5 |  | Tidak ada kilatan tap abu/biru pada tombol dan nav; kartu tidak "nyangkut" hover; tekan lama tidak menyeleksi teks tombol | AUDIT 5c-5 (MOB-5/9/10) | | |
| U-6 |  | Mode gelap OS: warna status bar/URL bar dan splash iOS mengikuti tema | AUDIT 5c-6, RECHECK-4 (MOB-11) | | |
| U-7 |  | iOS: swipe-back dari tepi saat sheet terbuka tidak mendorong history | AUDIT 5c-7 | | |
| U-8 | ✔ | Layar 360px / iPhone SE: nav 4 tab dan pil tidak menutupi baris terakhir; label "Beranda Kula" terbaca | AUDIT 5c-8 (UI-4) | | |
| U-9 |  | Pembaruan PWA (autoUpdate) saat form terbuka: halaman tidak reload mendadak dan menghapus isian | AUDIT 5c-9 | | |
| U-10 |  | Pembaca layar (VoiceOver, TalkBack): sheet terbaca dan fokus benar; **pesan galat form** (Bayi, Keluarga, Gabung, Keuangan, Masuk) diumumkan dan terhubung ke kolomnya (A11Y-3); grafik punya alternatif teks | AUDIT 5c-10, RECHECK-9 | | |
| U-11 |  | Papan ketik fisik/Bluetooth: Tab di dalam sheet tidak keluar dari sheet (A11Y-1) | AUDIT 5c-10 | | |
| U-12 | ✔ | Akun asli: "Tandai" di Jadwal dan "Urungkan" berfungsi dan tersimpan setelah muat ulang | RECHECK-6 | | |
| U-13 | ✔ | Akun asli: pesan validasi Masuk dan Gabung, serta "Batalkan undangan" | RECHECK-7 | | |
| U-14 |  | Mode gelap pada layar baru: panel Transaksi di desktop, saklar "Kurangi animasi" | RECHECK-8 | | |
| U-15 | ✔ | Keluarga dengan akun nyata (dua akun, dua HP): buat keluarga, undang lewat kode, gabung, daftar anggota, keluar, hapus. Alur ini belum pernah dites di perangkat | AUDIT bagian 6 | | |
| U-16 |  | Keyboard numerik untuk kolom angka (nominal, berat, panjang): koma atau titik desimal bisa diketik di iOS dan Android berbahasa Indonesia | **baru** | | |

## RB. `revisiBayi` (navigasi 4 slot, Beranda baru, Lainnya)

| ID | Wajib | Butir | Sumber | Hasil | Catatan |
|---|---|---|---|---|---|
| RB-1 | ✔ | Nav bawah 4 slot dan pil aksi di iPhone dan Android: tidak tertutup, bisa dijangkau satu tangan | SKEMA-REVISI (hutang R1) | | |
| RB-2 | ✔ | Beranda baru di 375px dan 360px: tidak ada scroll horizontal, kartu terbaca, "Tandai {vaksin}" bisa diketuk | **baru** (AUDIT-RECHECK, 7 ketukan) | | |
| RB-3 | ✔ | Halaman Lainnya terbuka dari nav, semua ubin menuju rute yang ada | **baru** | | |
| RB-4 | ✔ | Rute lama tetap terbuka (`/bayi`, `/bayi/keuangan`, `/bayi/asuransi`) dan PWA terpasang tetap membuka `/` | AUDIT-RECHECK (rute lama) | | |

## TK. `tumbuhKembang` (Kunjungan, KPSP, Milestone, Pertumbuhan, Jurnal, Stimulasi, Ringkasan dokter)

| ID | Wajib | Butir | Sumber | Hasil | Catatan |
|---|---|---|---|---|---|
| TK-1 | ✔ | Kunjungan: unduh `.ics` masuk ke kalender HP (iPhone dan Android), tanggal dan judul benar | BACKLOG Fase 1 | | |
| TK-2 | ✔ | KPSP: isi 10 butir di HP, hasil tersimpan, teks "panduan, bukan hasil resmi" dan "belum ditinjau tenaga kesehatan" terlihat | BACKLOG Fase 2, **baru** | | |
| TK-3 |  | Milestone: tandai butir "sudah" memunculkan perayaan satu kali per butir; dengan "Kurangi animasi" perayaan tidak bergerak | SKEMA-FASE6 | | |
| TK-4 | ✔ | Pertumbuhan: catat ukuran, grafik terbaca di 320px | BACKLOG Fase 3 | | |
| TK-5 | ✔ | Ringkasan dokter: cetak/simpan PDF dari HP dan dari desktop, isi tidak terpotong | BACKLOG Fase 3 | | |
| TK-6 |  | Jurnal momen: tambah, ubah, hapus di HP; tag "pertama kali" dan milestone terkait | **baru** | | |
| TK-7 |  | Stimulasi "Coba ini hari ini": kartu stabil setelah dibuka ulang, "Ganti aktivitas" per perangkat | SKEMA-FASE5 | | |
| TK-8 | ✔ | Mode keluarga: anggota biasa **tidak** bisa menulis KPSP, Milestone, atau Pengukuran (pesan jelas), tetapi bisa menambah Jurnal dan Stimulasi. Ini membuktikan rules produksi sudah ter-deploy | RILIS-0, **baru** | | |
| TK-9 |  | Maskot 3D: di HP lemah (memori atau inti ≤ 2), Data Saver menyala, atau "Kurangi animasi" aktif, tampil poster tanpa mengunduh chunk 3D; di HP biasa tidak patah-patah | SKEMA-FASE6, SKEMA-REVISI | | |

## MP. `mpasi`

| ID | Wajib | Butir | Sumber | Hasil | Catatan |
|---|---|---|---|---|---|
| MP-1 | ✔ | Kartu Tahap sekarang sesuai umur; "Sumber dan anjuran umum" terbuka dan memuat label menunggu tinjauan | **baru** | | |
| MP-2 | ✔ | Catat makan di HP (sheet, keyboard tidak menutup tombol Simpan); riwayat bahan; ubah dan hapus dengan konfirmasi | **baru** | | |
| MP-3 | ✔ | Tandai "ada reaksi tidak biasa": panduan tampil, tombol telepon 119 membuka dialer HP | **baru** | | |
| MP-4 | ✔ | Mode keluarga: anggota biasa bisa menambah catatan makan atas nama sendiri, tidak bisa mengubah catatan orang lain (rules `makan`) | RILIS-0, **baru** | | |

## RS. `resep`

| ID | Wajib | Butir | Sumber | Hasil | Catatan |
|---|---|---|---|---|---|
| RS-1 | ✔ | Katalog resep: penyaring umur dan bahan; detail dan langkah terbaca di HP; label menunggu tinjauan tampil | **baru** | | |
| RS-2 | ✔ | "Resep saya": tambah, ubah, hapus; formulir tidak tertutup keyboard | **baru** | | |
| RS-3 |  | Pilihan "Sembunyikan resep yang memuat bahan yang pernah ada reaksi" tersimpan per perangkat dan bisa dimatikan | USULAN-P2 | | |
| RS-4 | ✔ | Mode keluarga: aturan `resepSaya` (anggota menambah atas nama sendiri; hanya penulis mengubah) | RILIS-0, **baru** | | |

## AS. `asisten` (Tahap 1, tanpa LLM)

| ID | Wajib | Butir | Sumber | Hasil | Catatan |
|---|---|---|---|---|---|
| AS-1 | ✔ | Cari konten: hasil bersumber (halaman PDF) dan label menunggu tinjauan tampil; pertanyaan bahaya/dosis diarahkan ke tenaga kesehatan | ASISTEN-AI, **baru** | | |
| AS-2 |  | "Masak dari bahan" dan "Pertanyaan untuk dokter" (tersimpan di perangkat, ikut tercetak, bisa dihapus) | ASISTEN-AI | | |
| AS-3 |  | Pembaca layar nyata pada halaman Asisten | ASISTEN-AI (tidak dites) | | |

## AN. `animasiTumbuh` (pratinjau gerakan 3D)

| ID | Wajib | Butir | Sumber | Hasil | Catatan |
|---|---|---|---|---|---|
| AN-1 | ✔ | `/bayi/pratinjau-gerakan`: pose tampil, dialog menyebut menunggu tinjauan tenaga kesehatan, tidak ada pose tidur | SKEMA-REVISI, **baru** | | |
| AN-2 | ✔ | HP lemah / Data Saver / tanpa WebGL: poster SVG, tanpa mengunduh three | SKEMA-REVISI (belum diukur di HP asli) | | |
| AN-3 |  | "Kurangi animasi": pose diam | SKEMA-REVISI | | |
| AN-4 |  | FPS 3D di HP dengan GPU lemah | SKEMA-REVISI | | |

## FM. `fotoMomen` (terakhir, hanya bila database terbukti gratis)

| ID | Wajib | Butir | Sumber | Hasil | Catatan |
|---|---|---|---|---|---|
| FM-1 | ✔ | Kamera: tombol "Tambah foto" membuka kamera (`capture`) di iPhone dan Android; galeri juga bisa | SKEMA-REVISI (hutang R3b) | | |
| FM-2 | ✔ | EXIF dibuang: ambil foto yang mengandung lokasi (GPS) lalu periksa berkas yang tersimpan, tidak ada GPS | USULAN-R3B, SKEMA-REVISI | | |
| FM-3 | ✔ | Ukuran: thumbnail ≤ 25 KB, foto penuh ≤ 250 KB; foto besar dikompres dan tetap terbaca | USULAN-R3B | | |
| FM-4 | ✔ | Mode keluarga: anggota lain melihat foto; hanya penulis menambah ke momennya; penulis atau admin menghapus; tanpa URL publik | RILIS-0, **baru** | | |
| FM-5 |  | Tamu: foto hanya di HP ini (IndexedDB) dan ada pemberitahuan; tidak ikut pindah saat masuk akun | USULAN-R3B | | |
| FM-6 | ✔ | Pantau penyimpanan dan penulisan di Firestore Console selama sepekan setelah menyala (kuota gratis) | RILIS-0 bagian 1 | | |
