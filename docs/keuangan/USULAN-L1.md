# L1: Foto struk (jalur foto momen, dengan pagar)

Status: **disetujui (D1 sampai D6 ikut rekomendasi) dan diimplementasikan** di branch `feat/l1-foto-struk` (dari `feat/k7-biaya-anak`), di balik flag `fotoStruk` (`VITE_FEATURE_FOTO_STRUK`, default mati). **Rules dan indeks belum di-deploy**; perintahnya di bagian 6. **Flag tidak boleh dinyalakan di produksi sebelum batas AI shared quota dicek.**

## 0. Gerbang kuota (hasil cek Console, 2026-11-30)

Dari screenshot Console: satu database saja, `ai-studio-growbang-…`, berlabel **AI SHARED QUOTA**; paket **Starter Tier, No-cost ($0/month)**; pemakaian bulan ini 2,9 rb read dan 1,1 rb write. Namun proyek **terhubung ke akun penagihan** "Cloud Run SaaS Tenant Billing Account 2" dan **batas AI shared quota belum terbaca** (terutama penyimpanan).
Keputusan lu: **lanjut dengan pagar**. Konsekuensinya: fitur di balik flag `fotoStruk` default mati; foto kecil dan dibatasi jumlahnya; **lu cek batas AI shared quota (klik badge itu, atau tab Account & budgets) sebelum menyalakan flag di produksi**. Tanpa cek itu flag tetap mati.

## 1. Yang dipakai ulang dari foto momen (R3b)

`src/modules/bayi/momen/foto/`: pemampat di perangkat (`kompres.ts`, canvas menghasilkan berkas baru tanpa metadata), pembuang EXIF lapis kedua (`metadata.ts`), penyimpanan perangkat (`tokoLokal.ts`, IndexedDB), pembacaan thumbnail dan foto penuh (`useFotoMomen.ts`), pola dokumen terpisah dan **tanpa URL publik** (`layanan.ts`). Yang berbeda: batas ukuran lebih kecil dan rules sendiri, karena rules foto momen terikat ke entri jurnal anak.

## 2. Skema

### 2.1 Dokumen foto (terpisah, tidak pernah diubah)

```
# Pribadi
users/{uid}/strukFoto/{fotoId}                    ← thumbnail + metadata
users/{uid}/strukFoto/{fotoId}/penuh/data         ← foto penuh
# Keluarga
families/{fid}/strukFoto/{fotoId}
families/{fid}/strukFoto/{fotoId}/penuh/data
# Tamu
IndexedDB "kula-struk-foto" di perangkat (tidak tersinkron)
```

| Dokumen | Field |
|---|---|
| `strukFoto/{fotoId}` | `id`, `thumb` (Bytes, ≤ **15.360**), `mime` (`image/webp` atau `image/jpeg`), `lebar`, `tinggi` (px, ≤ 2048), `ukuran` (byte foto penuh, ≤ **160.000**), `createdBy`, `createdAt` |
| `strukFoto/{fotoId}/penuh/data` | `foto` (Bytes, ≤ **160.000**), `createdBy`, `createdAt` |

Tidak ada field yang menunjuk balik ke transaksi, tanpa nama, nominal, atau merchant, dan **tanpa pembacaan isi struk (tanpa OCR)**.

### 2.2 Penunjuk

```diff
 // src/modules/keuangan/types.ts
 export interface Transaction {
   ...
   anakId?: string;
+  /** K-L1: id dokumen strukFoto. Satu foto per transaksi. */
+  fotoStrukId?: string;
 }
 export interface DrafTransaksi {
   ...
+  /** Foto struk yang dilampirkan sebelum draf dikonfirmasi; dibawa ke transaksi saat konfirmasi. */
+  fotoStrukId?: string;
 }
```

### 2.3 Diff `firestore.rules`

```diff
 // isValidFinanceTx (pribadi) dan isValidFamilyFinanceTx (keluarga)
-... 'createdBy', 'anakId'])
+... 'createdBy', 'anakId', 'fotoStrukId'])
+        && (!('fotoStrukId' in data) || isValidId(data.fotoStrukId))

 // isValidDraf
-... 'batchId', 'status', 'transaksiId', 'createdAt', ...
+... 'batchId', 'fotoStrukId', 'status', 'transaksiId', 'createdAt', ...
+        && (!('fotoStrukId' in data) || isValidId(data.fotoStrukId))

 // isDrafUpdateSah: foto boleh dilampirkan atau dilepas pada draf yang belum final
-      return keyDiff().hasOnly(['kategoriUsulan', 'status', 'transaksiId', 'updatedAt', 'updatedBy'])
+      return keyDiff().hasOnly(['kategoriUsulan', 'status', 'transaksiId', 'fotoStrukId', 'updatedAt', 'updatedBy'])

+    // Foto struk: thumbnail di strukFoto/{id}, foto penuh di strukFoto/{id}/penuh/data. Hanya dibuat dan dihapus.
+    function isValidStrukFoto(data, fotoId) {
+      return data.keys().hasAll(['id','thumb','mime','lebar','tinggi','ukuran','createdBy','createdAt'])
+        && data.keys().hasOnly(['id','thumb','mime','lebar','tinggi','ukuran','createdBy','createdAt'])
+        && data.id == fotoId
+        && data.thumb is bytes && data.thumb.size() > 0 && data.thumb.size() <= 15360
+        && data.mime in ['image/webp','image/jpeg']
+        && data.lebar is int && data.lebar > 0 && data.lebar <= 2048
+        && data.tinggi is int && data.tinggi > 0 && data.tinggi <= 2048
+        && data.ukuran is int && data.ukuran > 0 && data.ukuran <= 160000
+        && data.createdBy == request.auth.uid
+        && data.createdAt is string && data.createdAt.size() <= 64;
+    }
+    function isValidStrukFotoPenuh(data) {
+      return data.keys().hasAll(['foto','createdBy','createdAt']) && data.keys().hasOnly(['foto','createdBy','createdAt'])
+        && data.foto is bytes && data.foto.size() > 0 && data.foto.size() <= 160000
+        && data.createdBy == request.auth.uid
+        && data.createdAt is string && data.createdAt.size() <= 64;
+    }

 // users/{uid}: pemilik membuat, membaca, dan menghapus; tidak ada update
+      match /strukFoto/{fotoId} { ... isOwner ... isValidStrukFoto(incoming(), fotoId) ... match /penuh/{docId} { ... docId == 'data' ... } }
 // families/{fid}: anggota membaca; ADMIN membuat dan menghapus (sama seperti transaksi); tidak ada update
+      match /strukFoto/{fotoId} { allow get, list: if isFamilyMember(familyId); allow create: if isFamilyAdmin(familyId) && ...; allow delete: if isFamilyAdmin(familyId) ...; match /penuh/... }
```

Aditif: transaksi dan draf lama lolos (field boleh tidak ada); tidak ada aturan yang dilonggarkan. `firestore.indexes.json` mendapat pengecualian indeks untuk `thumb` dan `foto` di `strukFoto` (seperti `momenFoto`). Rules tidak memeriksa apakah foto ada (butuh `get` lintas dokumen); itu dijaga klien.

## 3. Pagar biaya

| Pagar | Nilai | Alasan |
|---|---|---|
| Foto penuh | ≤ 160 KB (sisi terpanjang 1280 px, WebP/JPEG) | struk tetap terbaca; momen 250 KB |
| Thumbnail | ≤ 15 KB (sisi 240 px) | linimasa tidak mengunduh foto penuh |
| Jumlah | **60 foto per keluarga atau akun** (dijaga di app) | ±10,5 MB terburuk, jauh di bawah 1 GiB |
| Per transaksi atau draf | **1 foto** | sesuai roadmap |
| Penulisan | satu batch per foto (2 dokumen) | 2 tulis per foto; foto penuh hanya dibaca saat dibuka |
| Kuota harian habis | transaksi **tetap tersimpan tanpa foto**, pesan jelas; foto tidak di-antrekan | struk bukan data kritis |
| Flag | `fotoStruk` (`VITE_FEATURE_FOTO_STRUK`), **default mati** | cek batas AI shared quota dulu |

## 4. Perilaku

- **Form transaksi:** "Foto struk" (opsional): ambil dari kamera atau galeri, diperkecil dan dibersihkan di perangkat, pratinjau, bisa diganti atau dilepas. Tersimpan bersama transaksi. Mode keluarga: hanya admin.
- **Perlu dicek:** lampirkan foto ke draf sebelum dikonfirmasi; saat konfirmasi, `fotoStrukId` ikut ke transaksi (dokumen foto tidak disalin).
- **Melihat:** ikon foto di baris transaksi (thumbnail dimuat dari cache perangkat dulu, lalu server); ketuk untuk foto penuh. Tidak ada URL publik; hanya SDK Firestore yang tunduk pada rules.
- **Hapus:** hapus transaksi ikut menghapus foto (batch yang sama); melepas foto menghapus dokumennya; **hapus semua data keuangan** juga menghapus koleksi `strukFoto`. Draf yang dibuang tidak menghapus foto (bisa diurungkan); foto yatim dibersihkan saat transaksi atau draf terkait dihapus.
- **Tamu:** foto hanya di IndexedDB perangkat; teks: "Foto hanya tersimpan di HP ini dan tidak ikut pindah saat kamu masuk akun."
- **Privasi:** struk bisa memuat nama, nomor telepon, atau nomor kartu. EXIF (termasuk GPS) dibuang; **foto tidak dibaca otomatis**; hanya anggota keluarga yang melihat (sama dengan transaksi). Teks pengingat di form: "Tutup nomor kartu sebelum memotret."
- **Tes:** rules (emulator: batas ukuran, bukan-admin ditolak, tanpa update, bentuk id, field asing, pribadi dan keluarga, transaksi dan draf lama lolos, draf bisa dilampiri foto), pemampat dan pembuang EXIF (dipakai ulang), logika batas 60, UI form dan Perlu dicek dan baris transaksi, flag mati, uji ujung ke ujung di browser dengan rules sungguhan.

## 5. Keputusan untuk lu

| # | Pertanyaan | Rekomendasi |
|---|---|---|
| D1 | Koleksi sendiri `strukFoto` (bukan memakai ulang `momenFoto`)? | **Ya**: rules foto momen terikat ke entri jurnal anak |
| D2 | Draf boleh dilampiri foto (`fotoStrukId` di draf, izin di `isDrafUpdateSah`)? | **Ya**, sesuai "per transaksi atau draf" |
| D3 | Batas: foto 160 KB, thumbnail 15 KB, 60 foto per keluarga atau akun? | **Ya** (lebih kecil dari momen karena struk teks) |
| D4 | Keluarga: admin menulis, semua anggota membaca? | **Ya**, sama dengan transaksi |
| D5 | Tanpa OCR dan tanpa membaca isi struk? | **Ya**, tegas di UI dan dokumen |
| D6 | Kuota harian habis: transaksi tersimpan tanpa foto (tanpa antrean draf)? | **Ya** |

## 6. Hasil implementasi

- **Rules dan indeks:** `strukFoto` (pribadi dan keluarga) dengan `penuh/data`, `fotoStrukId` pada transaksi dan draf, izin `fotoStrukId` di `isDrafUpdateSah`, pengecualian indeks `thumb`. `tests/rules/struk.test.ts` (batas ukuran persis 15.360 dan 160.000, bukan-admin ditolak, tanpa update, bentuk id, field asing, draf bisa dilampiri foto, transaksi dan draf lama lolos). `npm run test:rules` hijau (230).
- **Dipakai ulang:** pemampat, pembuang EXIF, dan toko perangkat foto momen, lewat `bayi/public.ts` (aturan arsitektur T-ARCH-1 tetap berlaku). Pemampat menerima batas sebagai parameter (bawaan: batas momen); toko perangkat menerima nama basis data (`kula-struk-foto`).
- **Kode:** `src/modules/keuangan/struk/` (batas, layanan tamu dan Firestore, hook thumbnail dan foto penuh), `components/FotoStrukField.tsx`, form transaksi, Perlu dicek, badge "Ada foto struk" di baris transaksi.
- **Perilaku:** foto baru disimpan sebelum transaksi; gagal (penuh 60, kuota habis, jaringan) = transaksi tetap tersimpan tanpa foto, dengan pesan. Mengganti atau melepas foto menghapus yang lama. Hapus transaksi menghapus fotonya **setelah 10 detik** (jendela "Urungkan"; urungkan memulihkan transaksi beserta foto). Konfirmasi draf membawa `fotoStrukId` ke transaksi tanpa menyalin foto. "Hapus semua data keuangan" menghapus koleksi `strukFoto`. Draf yang dibuang tidak menghapus fotonya (bisa diurungkan); foto yatim akibat aplikasi ditutup dalam 10 detik itu masih dihitung ke batas 60 (celah kecil, diterima).
- **Mengubah transaksi tanpa kunci `fotoStrukId`** (flag mati) mempertahankan fotonya; badge dan kolom foto hanya tampil bila flag menyala.
- **Diuji di browser** (emulator, rules sungguhan, admin keluarga, canvas sungguhan): foto 727 KB menjadi **76,8 KB WebP (960×1280)**, thumbnail 8 KB, tersimpan di `strukFoto`, transaksi menyimpan `fotoStrukId`, thumbnail dan foto penuh dibaca kembali dengan teks struk terbaca. Belum diuji di HP (kamera), dan belum diuji terhadap kuota produksi.

**Deploy rules dan indeks (untuk Anda)**, setelah `diff` dengan produksi sesuai `docs/rilis/RILIS-0.md` bagian 3, dan **setelah cek batas AI shared quota**:

```bash
npx firebase-tools deploy --only firestore:rules,firestore:indexes --project enhanced-airline-rghtt --config firebase.produksi.json
```

Peringatan indeks: bila di Console pernah dibuat indeks manual, `firestore:indexes` menawarkan menghapusnya; jawab "No" atau ekspor dulu (lihat `USULAN-R3B.md` bagian 3).
