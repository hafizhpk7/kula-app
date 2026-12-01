# Rilis 0: kuota gratis, rules, dan indeks

Dokumen ini hasil sesi R0.1. Tidak ada perubahan kode atau perilaku app. Semua langkah deploy dijalankan oleh pemilik proyek; sesi ini tidak menyentuh Firebase produksi.

Fakta dari repo:

| Hal | Nilai | Sumber |
|---|---|---|
| Proyek Firebase | `enhanced-airline-rghtt` | `firebase-applet-config.json` |
| Database produksi (bernama) | `ai-studio-growbang-b67e938a-b51b-499d-a35e-3b45d002df97` | `firebase.produksi.json`, `firebase-applet-config.json` |
| Emulator dan tes memakai | `(default)` | `src/services/firebase.ts:36` |
| `firebase.json` (tanpa `database`) | menargetkan `(default)` | `firebase.json` |
| Berkas rules dan indeks | `firestore.rules`, `firestore.indexes.json` | dipakai kedua konfigurasi |

> **Jebakan terbesar:** `firebase deploy` tanpa `--config firebase.produksi.json` menerapkan rules ke database `(default)`, bukan ke database yang dipakai app produksi. Selalu pakai `--config firebase.produksi.json`.

---

## 1. Kuota gratis Firestore

**Premis yang harus dibuktikan:** kuota gratis Firestore berlaku untuk satu database per proyek, dan database bernama bisa saja tidak ikut kuota gratis. Sesi ini tidak bisa membaca dokumentasi resmi maupun konsol proyek (akses ditolak), jadi **jangan anggap premis ini benar atau salah sebelum Anda cek sendiri** lewat langkah di bawah. Konsol dan halaman harga resmi yang menang.

### Langkah di Firebase Console

1. Buka <https://console.firebase.google.com/project/enhanced-airline-rghtt/firestore/databases>. Halaman ini mendaftar semua database proyek.
2. Catat: apakah ada `(default)`? Apakah ada `ai-studio-growbang-…`? Lokasi masing-masing? Berapa banyak dokumen di tiap database (buka database, lihat koleksi `users`, `families`)? Database yang **dipakai app produksi** adalah yang bernama `ai-studio-growbang-…`.
3. Buka <https://console.firebase.google.com/project/enhanced-airline-rghtt/usage> lalu tab **Usage and billing** (bisa juga lewat ikon roda gigi di samping "Project Overview", lalu "Usage and billing"). Catat paket yang aktif: **Spark** (gratis, tanpa kartu) atau **Blaze** (pay-as-you-go).
4. Buka <https://console.cloud.google.com/billing/projects> dan cari `enhanced-airline-rghtt`. Kalau proyek **tidak** terhubung ke akun penagihan, proyek berjalan tanpa kartu. Kalau terhubung, ada risiko tagihan.
5. Buka tab **Usage** di Firestore (Firebase Console, Build, Firestore Database, pilih database `ai-studio-growbang-…`, tab **Usage**). Catat pembacaan, penulisan, penghapusan, dan penyimpanan selama 7 hari.
6. Cek dokumentasi resmi, bagian **Quotas and limits / Free quota** di <https://firebase.google.com/docs/firestore/quotas> dan **Pricing** di <https://firebase.google.com/pricing>. Cari kalimat tentang "free quota" dan "one database per project" atau "(default) database". Catat apa yang tertulis saat ini.
7. Putuskan berdasarkan hasilnya:

| Hasil pengecekan | Artinya | Tindakan |
|---|---|---|
| Spark, tanpa akun penagihan, database bernama berjalan normal | Kuota gratis memegang database itu, atau Spark tidak menagih | Aman. Lanjut. |
| Dokumentasi menyatakan kuota gratis hanya untuk `(default)` **dan** proyek berada di Blaze | Database bernama bisa ditagih dari pemakaian pertama | Lihat "Akibat bila tidak gratis" di bawah. |
| `(default)` ada dan kosong, database bernama dipakai app | Kuota gratis (kalau hanya untuk `(default)`) terbuang di database kosong | Pertimbangkan memindahkan data (lihat catatan) atau terima biayanya. |

**Catatan pemindahan ke `(default)`:** ini keputusan besar (ekspor/impor data, ubah `firestoreDatabaseId`, deploy ulang). **Tidak dikerjakan di sesi ini.** Kalau mau, jadikan sesi tersendiri dan minta usulan diff dulu.

### Akibat bila database bernama tidak memegang kuota gratis

Tidak ada fitur yang rusak; akibatnya biaya. Karena aturan putaran ini adalah tanpa biaya, **tahan fitur yang paling boros dokumen** sampai Anda memutuskan:

| Prioritas tahan | Fitur (flag) | Alasan |
|---|---|---|
| 1. Tahan | `fotoMomen` (`VITE_FEATURE_FOTO_MOMEN`) | Dokumen terbesar (thumbnail sampai 25 KB dan foto penuh sampai 250 KB, dua dokumen per foto), mempercepat penyimpanan dan transfer |
| 2. Tahan | **L1 Foto struk** dari roadmap | Memakai jalur foto yang sama |
| Aman | `asisten`, `animasiTumbuh` | Tidak menulis ke database (dari tinjauan R0.1 atas rules; belum diaudit di kode) |
| Aman | `revisiBayi`, `tumbuhKembang`, `mpasi`, `resep` | Dokumen kecil dan jarang |

Pemakaian wajar satu keluarga: puluhan pembacaan dan penulisan per hari, jauh di bawah kuota harian gratis (kuota umum Firestore saat dokumen ini ditulis: 50 ribu baca, 20 ribu tulis, 20 ribu hapus per hari, 1 GiB penyimpanan; **cek angka terbaru di halaman harga**). Foto yang jadi risiko pertama, terutama penyimpanan 1 GiB.

---

## 2. Inventaris rules dan indeks

### Hasil `npm run test:rules`

Dijalankan 26 Nov 2026 dengan JDK lokal (Temurin 25, `~/Tools/jdk`). Tidak ada yang dipasang.

```
Test Files  9 passed (9)
     Tests  169 passed (169)
```

Cara menjalankannya:

```bash
export JAVA_HOME=~/Tools/jdk/jdk-25.0.5.1+2/Contents/Home
export PATH="$JAVA_HOME/bin:$PATH"
npm run test:rules
```

(Perintah memakai `npx firebase-tools`, jadi butuh internet saat pertama kali mengunduh. Emulator memakai database `(default)`.)

### Koleksi baru dan status tesnya

Semua koleksi di bawah `families/{fid}/babies/{babyId}/`. Jenis tulis: **admin** = hanya admin keluarga menulis, anggota membaca. **anggota** = semua anggota menambah atas nama sendiri, penulis mengubah, penulis atau admin menghapus.

| Koleksi | Fungsi validasi | Penulis | Berkas tes | Tes |
|---|---|---|---|---|
| `babies/{id}` | `isValidFamilyBaby` | admin | `family.test.ts`, `pertumbuhan.test.ts` (`jenisKelamin`), `tumbuhkembang.test.ts` (`usiaKehamilanMinggu`) | ada |
| `schedule/main` | `isValidFamilySchedule` | admin | `family.test.ts` | ada |
| `records/{rowId}` | `isValidFamilyRecord` | admin | `family.test.ts` | ada |
| `kpsp/{id}` | `isValidFamilyKpsp` | admin | `tumbuhkembang.test.ts` | ada |
| `milestone/{butirId}` | `isValidFamilyMilestone` | admin | `tumbuhkembang.test.ts` | ada |
| `pengukuran/{id}` | `isValidFamilyPengukuran` | admin | `pertumbuhan.test.ts` | ada |
| `jurnal/{id}` | `isValidFamilyJurnal` | anggota | `jurnal.test.ts` | ada |
| `momenFoto/{id}` + `penuh/data` | `isValidMomenFoto`, `isValidMomenFotoPenuh` | anggota (foto terikat ke momen jurnal lewat `getAfter`) | `momenfoto.test.ts` | ada |
| `makan/{id}` | `isValidFamilyMakan` | anggota | `makan.test.ts` | ada |
| `resepSaya/{id}` | `isValidFamilyResepSaya` | anggota | `resepsaya.test.ts` | ada |
| `stimulasi/{id}` | `isValidFamilyStimulasi` | anggota | `stimulasi.test.ts` | ada |

Mode pribadi: `users/{uid}/momenFoto/{id}` + `penuh/data`, hanya pemilik; dites di `momenfoto.test.ts`. Data Bayi mode pribadi lain (profil, jadwal, catatan) disimpan di `users/{uid}/appData/{docId}` yang **tidak punya tes rules**.

Jumlah tes per berkas: `family` 32, `tumbuhkembang` 26, `momenfoto` 23, `jurnal` 21, `pertumbuhan` 18, `stimulasi` 17, `membership` 12, `makan` 11, `resepsaya` 9 (total 169).

### Koleksi lama tanpa tes rules (celah yang diketahui, tidak diubah)

| Jalur | Catatan |
|---|---|
| `users/{uid}` (profil) | tidak ada tes khusus |
| `users/{uid}/appData/{docId}` | tidak dites; memuat seluruh data Bayi mode pribadi |
| `users/{uid}/financeTransactions`, `financeConfig`, `savingsGoals`, `recurringRules` | tidak dites |
| `families/{fid}/financeTransactions`, `financeConfig`, `savingsGoals`, `recurringRules` | tidak dites |
| `invites/{code}` dan `families/{fid}` (dasar) dan `members` | hanya dites tidak langsung lewat `membership.test.ts` |
| `test/{docId}` | tidak dites |

Ini penting karena Keuangan v2 (K2 dan seterusnya) menambah koleksi di area yang belum punya tes. Saran: sesi K2 menambah berkas `tests/rules/keuangan.test.ts` sekaligus. Tidak dikerjakan di sini karena R0.1 tidak boleh mengubah perilaku.

### Indeks

`firestore.indexes.json`:

- `indexes`: **kosong**. Tidak ada indeks komposit.
- `fieldOverrides`: pengecualian indeks satu-bidang untuk `momenFoto.thumb` dan `penuh.foto` (bidang bytes besar, tidak boleh diindeks).

Query di kode (dicek dengan `grep`) semuanya bisa dilayani indeks otomatis satu-bidang, jadi tidak perlu indeks komposit:

| Query | Berkas |
|---|---|
| `where("date", ">=")` + `where("date", "<=")` + `orderBy("date")` (bidang sama) | `CloudRepository.ts`, `FamilyCloudRepository.ts` |
| `where("id", "!=", "")` | `CloudRepository.ts:608` |
| `where("familyId", "==")` | `family.ts` |
| `where("babyId", "==")`, `where(documentId(), "in", …)` | `momen/foto/layanan.ts` |

Satu-satunya yang butuh langkah deploy adalah `fieldOverrides` supaya foto tidak diindeks. Tanpanya, penulisan foto di atas batas indeks (1.500 byte per nilai terindeks) bisa ditolak server.

---

## 3. Urutan deploy ke produksi

Semua perintah dijalankan dari akar repo, **di branch yang sudah diperiksa**, oleh Anda. Gunakan variabel agar tidak salah ketik:

```bash
export PROYEK=enhanced-airline-rghtt
export KONFIG=firebase.produksi.json
```

Login Firebase CLI harus memakai akun pemilik proyek (`npx firebase-tools login`; periksa dengan `npx firebase-tools projects:list`).

### Langkah 0. Prasyarat

- Bagian 1 selesai dan Anda sudah memutuskan soal kuota.
- `npm run test:rules` hijau (lihat atas).
- Rules baru **hanya menambah** pencocokan (koleksi baru). Pastikan juga langkah 2 (perbandingan) tidak menunjukkan pelonggaran atau pengetatan aturan lama yang tidak Anda kenal.

### Langkah 1. Cadangkan rules dan indeks produksi yang sedang berjalan

```bash
mkdir -p ~/kula-cadangan/$(date +%F)
```

Rules: buka Firebase Console, Firestore Database, pilih database `ai-studio-growbang-…`, tab **Rules**, salin seluruh teks, tempel ke `~/kula-cadangan/<tanggal>/firestore.rules.produksi`. (Lihat juga riwayat versi di tab yang sama: simpan catatan versi/tanggal publikasi sekarang.)

Indeks:

```bash
npx firebase-tools firestore:indexes --project $PROYEK --config $KONFIG > ~/kula-cadangan/$(date +%F)/indexes.produksi.json
```

### Langkah 2. Bandingkan produksi dengan repo

Rules, cara paling aman (tanpa token): bandingkan teks hasil salinan dengan berkas repo.

```bash
diff -u ~/kula-cadangan/$(date +%F)/firestore.rules.produksi firestore.rules
```

Cara alternatif lewat API (butuh `gcloud`, **tidak memasang apa pun bila belum ada: pakai cara salin di atas**):

```bash
TOKEN=$(gcloud auth print-access-token)
DB=ai-studio-growbang-b67e938a-b51b-499d-a35e-3b45d002df97
RILIS=$(curl -s -H "Authorization: Bearer $TOKEN" \
  "https://firebaserules.googleapis.com/v1/projects/$PROYEK/releases/cloud.firestore/$DB" | python3 -c 'import sys,json;print(json.load(sys.stdin)["rulesetName"])')
curl -s -H "Authorization: Bearer $TOKEN" "https://firebaserules.googleapis.com/v1/$RILIS" \
  | python3 -c 'import sys,json;print(json.load(sys.stdin)["source"]["files"][0]["content"])' \
  | diff -u - firestore.rules
```

(Nama rilis untuk database bernama adalah `cloud.firestore/<id-database>`; untuk `(default)` cukup `cloud.firestore`. Kalau respons galat 404, cek nama rilis di konsol.)

Cara membaca hasil `diff`:

| Yang terlihat | Tindakan |
|---|---|
| Hanya blok baru (fungsi `isValidFamily…`, `match /kpsp`, `/milestone`, `/pengukuran`, `/jurnal`, `/momenFoto`, `/makan`, `/resepSaya`, `/stimulasi`) | Sesuai harapan. Lanjut. |
| Perbedaan pada aturan lama (users, finance, invites, families, membership) | **Berhenti.** Produksi bisa memuat perubahan manual. Cari tahu dulu, jangan menimpa. |
| Produksi lebih longgar dari repo (mis. `allow read, write: if true`) | **Berhenti** dan putuskan apakah itu sengaja. |
| Tidak ada perbedaan | Rules sudah termutakhir; lewati langkah 4. |

Indeks:

```bash
diff -u ~/kula-cadangan/$(date +%F)/indexes.produksi.json firestore.indexes.json
```

Perbedaan format (urutan kunci, spasi) tidak masalah; yang penting isinya. Kalau produksi punya indeks yang tidak ada di repo, **jangan** jawab "ya" saat `deploy` menawarkan menghapusnya (lihat langkah 3).

### Langkah 3. Deploy indeks dulu

Indeks dibangun di latar belakang dan tidak mengubah perilaku, jadi aman duluan.

```bash
npx firebase-tools deploy --only firestore:indexes --project $PROYEK --config $KONFIG
```

- Kalau CLI bilang "there are N indexes defined in your project that are not present in your firestore indexes file" dan menawarkan penghapusan, jawab **tidak** (N). Tambahkan indeks itu ke repo di sesi terpisah bila memang dipakai.
- Jangan pakai `--force` (itu menghapus indeks yang tidak ada di berkas tanpa bertanya).
- Pastikan di Console, tab **Indexes** database produksi: pengecualian (`momenFoto.thumb`, `penuh.foto`) berstatus siap.

### Langkah 4. Deploy rules

```bash
npx firebase-tools deploy --only firestore:rules --project $PROYEK --config $KONFIG
```

Periksa keluaran: harus menyebut database `ai-studio-growbang-…`, bukan `(default)`. Lalu di Console, tab **Rules**: tanggal publikasi terbaru dan isi sama dengan repo. Ulangi `diff` dari langkah 2; hasilnya harus kosong.

### Langkah 5. Uji cepat setelah deploy

Dengan flag fitur baru **masih mati**, pastikan app tidak berubah:

1. Masuk dengan akun pemilik. Beranda, Keuangan, dan Bayi terbuka dan data lama terbaca.
2. Catat satu transaksi tiruan lalu hapus.
3. Buka konsol browser (DevTools) saat memakai app dan pastikan tidak ada galat `permission-denied` baru.
4. Baru lanjut ke bagian 4 dan 5 di bawah (menyalakan flag satu per satu).

### Cara mundur

**Rules salah (ada fitur lama yang ditolak):**

1. Firebase Console, Firestore Database, database `ai-studio-growbang-…`, tab **Rules**. Buka riwayat/versi sebelumnya (tombol jam atau "Rules history"), pilih versi sebelum deploy, klik **Publish**. Ini cara tercepat, tanpa terminal.
2. Atau tempel isi `~/kula-cadangan/<tanggal>/firestore.rules.produksi` ke editor Rules, lalu **Publish**.
3. Atau, dari terminal, simpan berkas cadangan sebagai `firestore.rules.mundur` (di luar repo) lalu deploy dengan konfigurasi sementara yang menunjuk ke berkas itu dan `database` yang sama. Cara 1 atau 2 lebih sederhana.
4. Setelah mundur, ulangi langkah 2 untuk memastikan produksi sama dengan cadangan, lalu kabari agar penyebabnya diperiksa di sesi lain.

**Indeks salah:**

- Indeks bersifat tambahan. Hapus indeks yang baru lewat Console, tab **Indexes**. Untuk pengecualian bidang (`fieldOverrides`), hapus entrinya di bagian **Single field** (tab Indexes, "Exemptions").
- Menghapus pengecualian `momenFoto.thumb` dan `penuh.foto` membuat Firestore mengindeks bidang bytes itu lagi; itu hanya masalah bila ukurannya melebihi batas indeks.

**Flag fitur:** semua fitur mati secara bawaan. Mematikan fitur = hapus variabel `VITE_FEATURE_*` dan bangun ulang (lihat bagian 4). Data yang sudah ditulis tetap ada; rules tidak perlu dikembalikan hanya karena fitur dimatikan.

---

---

## 4. Cara flag masuk ke build produksi

Hasil pemeriksaan repo (R0.4):

- Flag dibaca **saat build**: `import.meta.env.VITE_FEATURE_* === "true"` di `src/config/features.ts`. Vite menanamkan nilainya ke bundel. Artinya mengubah flag **selalu butuh build baru**, dan nilai yang bukan persis `true` (mis. `TRUE`, `1`, `true ` dengan spasi) dihitung mati.
- Repo **tidak** memuat konfigurasi hosting atau CI: tidak ada `vercel.json`, tidak ada `.github/`, `firebase.json` tidak punya bagian `hosting`, dan `.env*` di-`.gitignore` (kecuali `.env.example`), jadi `.env.production` tidak pernah masuk repo. Variabel flag karena itu harus diatur di **pengaturan platform hosting** (atau di berkas `.env.production` lokal bila Anda membangun di mesin sendiri).
- Petunjuk hosting: PR #24 memasang Vercel Web Analytics, yang hanya aktif pada build produksi di Vercel. Jadi kemungkinan besar app dihosting di Vercel. **Ini dugaan dari repo, bukan bukti.** Konfirmasi di dashboard hosting Anda sebelum mengikuti langkah di bawah. Kalau hostingnya lain, prinsipnya sama: set variabel lingkungan lalu bangun ulang.

### Langkah di Vercel (bila memang di Vercel)

1. Buka proyek di dashboard Vercel, **Settings**, **Environment Variables**.
2. Tambah variabel, mis. `VITE_FEATURE_REVISI_BAYI` dengan nilai `true`. Pilih lingkungan **Preview** dulu (untuk tes di HP), baru **Production** setelah ceklis lulus. Jangan menaruh rahasia di variabel `VITE_*`.
3. Variabel baru **tidak** memengaruhi deployment yang sudah ada. Picu build baru: **Deployments**, deployment terakhir, **Redeploy** (atau push commit).
4. Buka alamat deployment dan pastikan flag aktif lewat perilaku (app memakai HashRouter, jadi alamatnya `https://<host>/#/...`):

| Flag | Cara memastikan aktif |
|---|---|
| `revisiBayi` | `/#/bayi/lainnya` terbuka (kalau mati, dialihkan ke `/#/bayi/beranda`) |
| `tumbuhKembang` | `/#/bayi/tumbuh-kembang` terbuka |
| `mpasi` | `/#/bayi/mpasi` terbuka |
| `resep` | `/#/bayi/resep` terbuka |
| `asisten` | `/#/bayi/asisten` terbuka |
| `animasiTumbuh` | `/#/bayi/pratinjau-gerakan` terbuka |
| `fotoMomen` | tombol "Tambah foto" aktif di form Momen |

5. Mundur untuk satu flag: hapus variabelnya (atau ubah ke `false`), **Redeploy**. Untuk mundur cepat tanpa build, di dashboard Vercel pilih deployment sebelumnya lalu **Promote to Production** (atau "Instant Rollback"). Data yang sudah ditulis tetap ada.

Catatan: tab Preview dan Production memakai database Firestore yang sama (konfigurasi klien ada di `firebase-applet-config.json`). **Tes di Preview menulis ke data produksi.** Pakai akun dan keluarga uji, bukan data keluarga sendiri.

## 5. Urutan menyalakan

Satu flag dinyalakan sekali, diuji, lalu baru berikutnya. Syarat tiap langkah:

- **Rules sudah di-deploy** = bagian 3 selesai dan `diff` hasil akhirnya kosong.
- **Ceklis** = butir bertanda ✔ di [`CEKLIS-HP.md`](CEKLIS-HP.md) untuk kelompok itu **dan** kelompok U (umum) berstatus Lulus.
- Hanya satu flag per rilis, supaya bila ada masalah penyebabnya jelas dan mundurnya satu variabel.

| # | Flag | Variabel | Syarat sebelum menyalakan di Production | Catatan |
|---|---|---|---|---|
| 1 | `revisiBayi` | `VITE_FEATURE_REVISI_BAYI` | Kelompok **U** dan **RB** lulus (✔). Tidak butuh rules baru | Memberi nav 4 slot, Beranda baru, dan halaman Lainnya (tempat ubin MPASI, Resep, Asisten muncul) |
| 2 | `tumbuhKembang` | `VITE_FEATURE_TUMBUH_KEMBANG` | Rules ter-deploy (`kpsp`, `milestone`, `pengukuran`, `jurnal`, `stimulasi`, dan kolom `jenisKelamin`, `usiaKehamilanMinggu` di `babies`). **TK** lulus (✔), termasuk TK-8 (membuktikan rules produksi) | Tanpa rules, mode keluarga akan menulis dan ditolak server. Mode tamu dan pribadi tidak butuh rules baru |
| 3 | `mpasi` lalu `resep` | `VITE_FEATURE_MPASI`, `VITE_FEATURE_RESEP` | Rules `makan` (untuk `mpasi`) dan `resepSaya` (untuk `resep`) ter-deploy. **MP** dan **RS** lulus (✔) | Satu per satu, `mpasi` dulu. Saran resep dari catatan makan butuh `mpasi` menyala |
| 4 | `asisten` | `VITE_FEATURE_ASISTEN` | **AS** lulus (✔). Tidak menulis ke database, tidak butuh rules | Hanya mengambil dari konten yang sudah ada. Ubin Asisten bergantung pada flag di atas yang menyala (mpasi, resep, tumbuhKembang) |
| 5 | `animasiTumbuh` | `VITE_FEATURE_ANIMASI_TUMBUH` | **AN** lulus (✔), terutama AN-2 (HP lemah) | Hanya halaman pratinjau gerakan. Seluruh pose masih `perluReview: true` |
| 6 | `fotoMomen` | `VITE_FEATURE_FOTO_MOMEN` | **Terakhir**, dan hanya bila bagian 1 membuktikan database produksi memegang kuota gratis. Rules `jurnal` keluarga **lebih dulu** ter-deploy daripada `momenFoto`, plus indeks (`fieldOverrides`). **FM** lulus (✔). Pantau penyimpanan seminggu (FM-6) | Foto adalah penyumbang terbesar penyimpanan dan biaya |

Aturan umum:

- **Label tinjauan tetap tampil.** Selama konten berstatus `perluReview: true` (saat ini: 16 formulir KPSP, aturan KPSP dan pertumbuhan, 12 aktivitas stimulasi, tahap MPASI, 9 resep, semua pose 3D), layar menampilkan "menunggu tinjauan tenaga kesehatan" atau "belum ditinjau tenaga kesehatan". Ini dijaga tes `src/test/rilis/label_tinjauan.test.tsx`. Jangan mengubah `perluReview` menjadi `false` sebelum tenaga kesehatan benar-benar meninjau, dan saat itu terjadi, perbarui teks sumber bersama di `src/modules/bayi/tumbuhkembang/logic/istilah.ts`.
- Permintaan tinjauan ke bidan: kirim tautan Preview dengan flag `tumbuhKembang`, `mpasi`, `resep`, `asisten` menyala, bukan Production.
- Setelah tiap langkah, lihat Console peramban dan Usage Firestore selama beberapa hari sebelum lanjut.

## Ringkasan yang perlu Anda lakukan

1. Cek Console (Bagian 1) dan putuskan soal kuota gratis dan fitur yang ditahan.
2. Cadangkan rules dan indeks produksi (langkah 1) dan jalankan `diff` (langkah 2). Kirim hasil `diff` kalau ada yang di luar blok baru.
3. Deploy indeks lalu rules dengan `--config firebase.produksi.json` (langkah 3 dan 4), lalu uji cepat (langkah 5).
4. Lanjut ke bagian 4 dan 5 (menyalakan flag bertahap) hanya kalau langkah 5 beres.

## Yang tidak dikerjakan di R0.1

- Tidak ada deploy, push, atau akses ke Firebase produksi (pembacaan lewat MCP Firebase ditolak izin, dan itu wajar).
- Tidak ada perubahan `firestore.rules`, `firestore.indexes.json`, atau kode.
- Celah tes rules pada koleksi lama (tabel di Bagian 2) dicatat untuk K2, tidak ditutup.
