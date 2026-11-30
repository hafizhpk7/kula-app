# K7: Biaya per anak (`anakId` pada transaksi)

Status: **disetujui (D1 sampai D5 ikut rekomendasi) dan diimplementasikan** di branch `feat/k7-biaya-anak` (dari `feat/k6-laporan`), di balik flag `biayaAnak` (`VITE_FEATURE_BIAYA_ANAK`, default mati). **Rules belum di-deploy**; perintahnya di bagian 7.

## 1. Yang diminta

Field opsional `anakId` pada transaksi (dan draf), pilihan anak di form transaksi, dan laporan "biaya per anak per bulan" yang menggabungkan transaksi berlabel anak dan biaya vaksin (`vaccineEntries.ts`). Data anak hanya **id**, tanpa data kesehatan.

## 2. Yang sudah ada (dibaca dari kode)

- Biaya vaksin sudah masuk buku besar sebagai entri **baca-saja** (`source: "vaccine"`) dengan `profileId` dan `profileName`, kategori `kesehatan-anak` (`utils/vaccineEntries.ts`). Jadi sisi vaksin sudah per anak tanpa skema baru.
- Transaksi biasa tidak punya penanda anak. Kategori `kesehatan-anak` dan `keperluan-anak` ada, tapi tidak menyebut anak yang mana.
- **Batasan P8:** di mode keluarga, biaya vaksin **tidak dihitung** di Keuangan (`includeVaccineCosts` dimatikan untuk keluarga; Pengaturan Keuangan menjelaskannya). Usulan ini tidak membalik keputusan itu (lihat D4).
- Id anak: `Profile.id`. Di mode keluarga anak ada di `families/{fid}/babies/{babyId}`, di mode pribadi di dokumen pengguna. Id ini sudah dipakai lintas modul.

## 3. Usulan skema

### 3.1 Field

```diff
 // src/modules/keuangan/types.ts
 export interface Transaction {
   ...
   note?: string;
+  /** Id anak (Profile.id) yang jadi tujuan biaya ini. Kosong = biaya bersama atau tidak dilabeli. Hanya id; nama diambil dari profil saat tampil. */
+  anakId?: string;
   createdAt: string;
```

```diff
 // firestore.rules  (isValidFinanceTx, pribadi)
-        && data.keys().hasOnly(['id', 'ownerId', 'type', 'amount', 'categoryId', 'date', 'note', 'createdAt', 'updatedAt', 'walletId', 'createdBy'])
+        && data.keys().hasOnly(['id', 'ownerId', 'type', 'amount', 'categoryId', 'date', 'note', 'createdAt', 'updatedAt', 'walletId', 'createdBy', 'anakId'])
 ...
+        && (!('anakId' in data) || isValidId(data.anakId))
```

```diff
 // firestore.rules  (isValidFamilyFinanceTx, keluarga)
-        && data.keys().hasOnly(['id', 'familyId', 'type', 'amount', 'categoryId', 'date', 'note', 'createdAt', 'updatedAt', 'createdBy', 'updatedBy', 'walletId'])
+        && data.keys().hasOnly(['id', 'familyId', 'type', 'amount', 'categoryId', 'date', 'note', 'createdAt', 'updatedAt', 'createdBy', 'updatedBy', 'walletId', 'anakId'])
 ...
+        && (!('anakId' in data) || isValidId(data.anakId))
```

(`isValidId` sudah ada: 1..128 karakter `[a-zA-Z0-9_\-:]`.)

- **Aditif:** transaksi lama tetap lolos (field boleh tidak ada). Tidak ada aturan yang dilonggarkan; izin baca dan tulis tidak berubah (pribadi: pemilik; keluarga: anggota membaca, admin menulis).
- **Rules tidak memeriksa apakah anak itu ada** (itu butuh `get` lintas dokumen di tiap tulis). Pemeriksaan ada di klien; id yatim (anak dihapus) ditampilkan sebagai "Anak yang sudah dihapus" dan tidak merusak apa pun.
- **Tamu:** blob lokal menyimpan transaksi apa adanya; loader meneruskan field tak dikenal, versi blob tetap 2.
- **Repository cloud:** payload tulis dan pemetaan baca di `CloudRepository` dan `FamilyCloudRepository` menulis dan membaca `anakId` hanya bila ada. Memperbarui transaksi tanpa `anakId` menghapus label (dokumen ditulis ulang utuh).
- **Tidak ada kolom data anak lain:** tanpa nama, tanggal lahir, atau data kesehatan di transaksi.

### 3.2 Draf (Perlu dicek)

Spesifikasi menyebut "dan draf". Rekomendasi **tidak menambah field ke draf** (D2): anak dipilih **saat mengonfirmasi** di Perlu dicek (pilihan "Untuk anak", opsional), dan baru ditulis ke transaksi. Dengan begitu rules `drafTransaksi` dan `isDrafUpdateSah` tidak berubah, dan draf (yang berisi hasil uraian dari luar) tidak memuat penanda anak. Kalau lu mau label anak tersimpan di draf sebelum dikonfirmasi, itu satu field opsional lagi di `isValidDraf` dan satu izin di `isDrafUpdateSah`.

## 4. Perilaku (tanpa skema lain)

- **Form transaksi:** pilihan "Untuk anak" (opsional, bawaan kosong), hanya muncul bila ada profil anak dan flag `biayaAnak` menyala. Hanya untuk pengeluaran.
- **Perlu dicek:** pilihan "Untuk anak" yang sama di baris draf, berlaku saat dikonfirmasi (satu ketuk Catat tetap jalan; tanpa pilihan = tanpa label).
- **Laporan "Biaya per anak"** (`#/keuangan-keluarga/biaya-anak`, flag `biayaAnak`, default mati): per bulan, per anak: total, rincian per kategori, bagian dari **biaya vaksin** (dibaca dari Bayi, dengan label sendiri) dan dari **transaksi berlabel**; tren 6 bulan per anak; satu baris "Belum dilabeli" untuk pengeluaran di kategori anak (`kesehatan-anak`, `keperluan-anak`) tanpa `anakId`, dengan tautan ke Transaksi untuk melabeli. Ekspor Excel lewat `export.ts`. Alternatif teks dan pola non-warna seperti K6.
- **Menghindari hitung ganda:** biaya vaksin dari Bayi dan transaksi manual "vaksin" yang dilabeli anak bisa tumpang tindih bila dicatat di dua tempat. Laporan menampilkan keduanya di baris terpisah dan memberi catatan satu kalimat; tidak ada penggabungan otomatis.
- Logika murni di `utils/biayaAnak.ts`; id anak dipetakan ke nama di klien dari profil (`panggilan`).

## 5. Pengujian

Tes rules (emulator): `anakId` valid, format salah ditolak, field asing lain tetap ditolak, transaksi lama tanpa `anakId` tetap lolos, pribadi dan keluarga; tes logika agregasi; tes UI form dan laporan; tes flag mati; uji ujung ke ujung di browser dengan rules sungguhan.

## 6. Keputusan untuk lu

| # | Pertanyaan | Rekomendasi |
|---|---|---|
| D1 | Tambah `anakId?` di transaksi (pribadi dan keluarga)? | **Ya**, sesuai usulan |
| D2 | Tambah `anakId` di draf juga? | **Tidak**: dipilih saat konfirmasi (bagian 3.2) |
| D3 | Transaksi berulang (`RecurringRule`) ikut punya `anakId` (mis. langganan susu bulanan untuk satu anak)? | **Tidak sekarang**; bisa jadi sesi kecil sendiri bila dibutuhkan |
| D4 | Mode keluarga: biaya vaksin tetap tidak dihitung (keputusan P8), sehingga laporan keluarga hanya memuat transaksi berlabel? | **Ikuti P8**; laporan menjelaskannya dengan satu kalimat |
| D5 | Satu transaksi untuk satu anak saja (biaya bersama dibiarkan tanpa label, tidak dibagi)? | **Ya**; pembagian antar anak ditunda |

## 7. Hasil implementasi

- Rules `anakId` di `isValidFinanceTx` (pribadi) dan `isValidFamilyFinanceTx` (keluarga), `tests/rules/anak.test.ts` (7 kasus), `npm run test:rules` hijau (221).
- Tipe, repository (Local, Cloud, Family; baca, tulis, ubah, konfirmasi draf, unggah data tamu), provider (`addTransaction`, `updateTransaction`, `konfirmasiDraf`, `konfirmasiBanyak`). **Mengubah transaksi tanpa mengirim kunci `anakId` mempertahankan label** (jalur lama dan flag mati tidak menghapusnya); kunci ada tetapi kosong menghapus label.
- UI: "Untuk anak" di form transaksi (hanya pengeluaran), "Untuk anak" di baris Perlu dicek (berlaku saat dikonfirmasi; draf tidak berubah), halaman `#/keuangan-keluarga/biaya-anak`, tautan di Pengaturan Keuangan. Pilihan anak dari `useDaftarAnak()` (id dan nama panggilan saja) di `bayi/public.ts`.
- Laporan: per anak total, bagian transaksi berlabel dan biaya vaksin (terpisah), rincian kategori, perbandingan bulan lalu, tren 6 bulan (tabel), baris "Belum dilabeli", ekspor Excel. Mode keluarga: catatan bahwa biaya vaksin belum dihitung (P8).
- Satu bug ketemu lewat tes dan sudah diperbaiki: pilihan anak transaksi sebelumnya ikut terbawa ke transaksi baru di form.
- Diuji ujung ke ujung di browser (emulator, rules sungguhan, admin keluarga): profil anak dibuat lewat UI, transaksi tersimpan dengan `anakId`, laporan tampil. Belum diuji di HP.

**Deploy rules (untuk Anda)**, setelah `diff` dengan produksi sesuai `docs/rilis/RILIS-0.md` bagian 3. Rules ini menambah `anakId` (K7) di atas K2, K4b, dan K5:

```bash
npx firebase-tools deploy --only firestore:rules --project enhanced-airline-rghtt --config firebase.produksi.json
```
