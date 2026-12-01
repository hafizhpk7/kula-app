# App pendamping Android: membaca notifikasi transaksi (NA0)

Status: **disetujui (D1 sampai D6 ikut rekomendasi; ID aplikasi `app.kula.pendamping`)**. NA1 dikerjakan di branch `feat/na1-android-plugin`; Kotlin ditulis tanpa toolchain Android di komputer ini, jadi **belum dikompilasi** sampai dibangun di Android Studio (lihat `ANDROID-BUILD.md`). Kode native ditulis **Java**, bukan Kotlin, mengikuti template Capacitor (alasan di `ANDROID-BUILD.md`). Jawaban E1: **campur**. Jalur ini hanya untuk pengguna Android; di iPhone membaca notifikasi aplikasi lain tidak mungkin, jadi pengguna iPhone tetap memakai **Tempel teks** dan **Bagikan ke Kula** (K4a). Semua hasil, di jalur mana pun, masuk **Perlu dicek** dan tidak pernah langsung jadi transaksi.

Label: **[dokumen]** dibaca dari halaman resmi pada 2026-12-01. **[verifikasi]** belum terbaca dari sumber resmi atau perlu dicoba di HP; jangan dijadikan dasar keputusan sebelum dicek. **[kode]** dari repo.

## 1. Tujuan dan batas

- Menangkap notifikasi pembayaran dari aplikasi bank atau e-wallet **yang lu pilih**, mengubahnya jadi draf di Perlu dicek, tanpa lu menempel teks.
- **Hanya penyedia di daftar izin.** Notifikasi aplikasi lain diabaikan **sebelum isinya dibaca atau disimpan**. Daftar izin awal **kosong**.
- OTP dan pesan bukan transaksi dibuang tanpa menyimpan teks maupun kodenya. Semuanya di perangkat; yang keluar dari HP hanya draf ke Perlu dicek (mode pribadi atau keluarga yang sudah ada), tanpa teks notifikasi.
- Gratis: tanpa layanan baru, tanpa server tambahan, distribusi APK manual.
- **Nama paket aplikasi penyedia tidak ditebak di dokumen atau kode.** Lu mengambilnya dari HP lu sendiri (bagian 4).

## 2. Pilihan bungkus: Capacitor atau TWA

| | **Capacitor (rekomendasi)** | TWA (Trusted Web Activity) |
|---|---|---|
| Kode native (service pembaca notifikasi) | Plugin Android (kelas Kotlin/Java dengan `@CapacitorPlugin`) di dalam proyek yang sama [dokumen] | Halaman web dirender browser; app tuan rumah **tidak punya akses langsung ke isi web**, komunikasi hanya lewat URL (query dan intent) [dokumen]. Tidak ada jalur resmi service native → web |
| Kirim kejadian ke JavaScript | `notifyListeners("nama", data)` dan `addListener` di JS [dokumen] | Hanya lewat URL; tidak cocok untuk data tiap notifikasi |
| Memakai ulang pengurai K4 (TypeScript) | Ya: pengurai jalan di WebView, native hanya menyerahkan `{judul, isi, waktu, paket}` | Tidak praktis |
| Android minimum | API 26 (Android 8) ke atas, WebView Chrome 60+ [dokumen] | Chrome 72+ [dokumen] |
| Biaya | Gratis (Android Studio, tanpa layanan berbayar) | Gratis |

**Rekomendasi: Capacitor.** TWA tidak bisa menjadi jembatan ke service native, dan service itulah inti fitur ini.

**Aset web: dibundel di dalam APK, bukan memuat `server.url` dari internet (D2).** App yang memegang izin akses notifikasi sebaiknya tidak menjalankan kode yang bisa berubah dari server tanpa lu pasang ulang. Konsekuensinya: tiap pembaruan app web yang ingin dipakai di APK butuh membangun dan memasang APK lagi. Firebase (Auth dan Firestore) tetap dijangkau lewat jaringan seperti biasa.

## 3. Alur kerja

```
Notifikasi bank/e-wallet
        │  NotificationListenerService (Kotlin)
        ▼
  1) paket ∈ daftar izin?      tidak → diabaikan, isinya tidak dibaca
  2) bukan notifikasi "ongoing" / ringkasan grup
  3) saringan OTP konservatif   cocok → dibuang, tidak disimpan
  4) antre terenkripsi (Keystore), maks 24 jam / 200 butir
        │  saat app dibuka (atau langsung bila app sedang terbuka)
        ▼
  JavaScript (WebView): uraikanNotifikasi → periksaDuplikat → keMasukanDraf
        │  sumber "android"
        ▼
  tambahDraf → Perlu dicek;  antrean dihapus begitu diurai
```

- **Service native** (`NotificationListenerService`): deklarasi dengan izin `BIND_NOTIFICATION_LISTENER_SERVICE` dan intent-filter `android.service.notification.NotificationListenerService` [dokumen]. Menunggu `onListenerConnected()` sebelum bekerja [dokumen]. Pada Android N ke atas callback jalan di main thread [dokumen], jadi pekerjaan berat (enkripsi, penulisan) dipindah ke thread latar. Bila sistem memutus pendengar, `requestRebind` dipanggil [dokumen: hanya itu yang aman dipanggil sebelum `onListenerConnected()` atau sesudah `onListenerDisconnected()`].
- **Pengurai tidak ditulis ulang di Kotlin.** `src/modules/keuangan/tangkap/` (K4a) dan templat Ajari Kula (K4b) dipakai apa adanya di JavaScript; antarmukanya sengaja bebas React dan Firebase [kode]. Satu-satunya logika di Kotlin adalah **penyaring masuk** (langkah 1 sampai 3), dan ia sengaja lebih longgar daripada pengurai: **tidak boleh membuang transaksi sungguhan, hanya boleh membuang yang pasti OTP atau di luar daftar izin**. Kesesuaiannya dijaga tes bersama: seluruh `notif-sintetis.json` dijalankan terhadap penyaring Kotlin (semua kasus `abaikan: otp` terbuang, **tidak ada** kasus `catat` yang terbuang).
- **Antrean:** hanya teks mentah dari paket yang diizinkan dan lolos saringan, disimpan terenkripsi (kunci di Android Keystore), dihapus segera setelah diurai atau setelah 24 jam, maksimum 200 butir (terlama dibuang). App tertutup tidak kehilangan notifikasi dalam 24 jam, tetapi teks tidak pernah menetap lebih lama.
- **Duplikat:** kunci K2 yang sama dipakai (jendela 10 menit). Struk ganda dari penyedia yang sama tidak menghasilkan draf kedua.
- **Opsional (bawaan mati):** satu notifikasi lokal umum "N notifikasi baru menunggu di Perlu dicek", tanpa nominal atau nama.
- **Tidak ada pencatatan otomatis.** Setiap hasil menjadi draf berstatus baru; konfirmasi tetap di layar Perlu dicek.

## 4. Daftar izin penyedia

- Layar pengaturan di app: daftar paket yang diizinkan, **kosong di awal**, dengan tombol tambah dan hapus. Menghapus paket juga menghapus antrean paket itu.
- **Cara lu mendapatkan nama paket sungguhan (tanpa menebak):**
  1. Di HP: buka halaman aplikasi itu di Google Play; tautannya memuat `id=<nama.paket>`; atau
  2. Dari komputer dengan HP tersambung: `adb shell pm list packages | grep -i <sebagian nama>` (butuh `adb`, bagian 8).
- Tidak ada izin `QUERY_ALL_PACKAGES` dan tidak ada daftar aplikasi terpasang di app: nama paket diketik atau ditempel. Untuk tiap paket, lu memberi label (mis. nama aplikasinya) yang dipakai sebagai label penyedia di draf.
- Tiap paket yang ditambahkan menampilkan peringatan satu kalimat: "Kula akan membaca isi notifikasi aplikasi ini, hanya di HP ini."

## 5. Izin "Akses notifikasi" (keputusan pengguna, bukan dialog sistem)

- Pendengar notifikasi diaktifkan pengguna di pengaturan sistem (Akses notifikasi). Layar onboarding di app menjelaskan langkahnya dan membuka halaman pengaturan itu lewat intent bawaan sistem; app memeriksa status aktifnya. **[verifikasi]** Apakah ada dialog runtime tidak tertulis di bagian dokumentasi yang terbaca; dugaan: tidak ada, hanya sakelar di pengaturan.
- **Android 13 ke atas, APK dipasang di luar Play:** sistem membatasi sebagian izin sensitif ("restricted settings") sampai pengguna mengizinkannya manual dari info aplikasi. **[verifikasi]** Halaman resmi yang dicoba tidak bisa dibuka (404), jadi versi berlaku dan langkah persisnya belum terkonfirmasi; onboarding akan memuat langkah itu setelah dicoba di HP lu.
- **Pabrikan tertentu** mematikan layanan latar secara agresif (penghemat baterai). **[verifikasi]** Pengaruh ke pendengar ini perlu dicoba di HP lu; mitigasinya `requestRebind` dan arahan mengecualikan Kula dari penghemat baterai.

## 6. Privasi dan keamanan

- Notifikasi dibaca **hanya** dari paket di daftar izin. Isi tidak masuk log, analitik, atau laporan crash (tidak ada SDK pihak ketiga yang ditambah).
- Teks mentah hidup paling lama di antrean terenkripsi (maks 24 jam), tidak pernah di Firestore. Yang dikirim ke Firestore hanya draf hasil uraian (tanggal, jam, nominal, arah, penyedia, merchant, keyakinan, kategori usulan), sama seperti Tempel teks.
- `android:allowBackup="false"` supaya antrean dan daftar izin tidak ikut cadangan awan. Tidak ada izin internet tambahan di luar yang dipakai app web sekarang.
- Notifikasi bertanda "ongoing" dan ringkasan grup diabaikan. Pesan OTP dibuang oleh saringan native dan, sebagai lapis kedua, oleh pengurai K4.
- Kebijakan "tanpa biaya dan tanpa pihak ketiga" dari roadmap tetap berlaku.

## 7. Mematikan fitur sepenuhnya

1. Sakelar di app: mematikan pembacaan, menghapus antrean, dan mengosongkan daftar izin.
2. Pengaturan sistem, Akses notifikasi: matikan Kula. Tanpa ini sistem tidak mengirim notifikasi apa pun ke app.
3. Copot APK: semua data lokal ikut hilang.
4. Fitur tetap di balik flag app (`tangkapTeks` untuk Tempel; flag baru untuk jalur Android di NA1), jadi tidak aktif sendiri.

## 8. Distribusi, kebijakan Play, dan alat

- **Distribusi:** APK dipasang manual (gratis). Tanda tangan dengan keystore buatan lu sendiri; **keystore dan kata sandinya tidak pernah masuk repo atau chat**. Pembaruan = pasang APK baru.
- **Google Play:** tidak dirilis di sana saat ini. **[verifikasi]** Halaman kebijakan resmi "Permissions and APIs that Access Sensitive Information" yang dibaca **tidak memuat** ketentuan untuk `NotificationListenerService` atau akses notifikasi (yang disebutnya: deklarasi dan video demo untuk Accessibility API, dan permintaan izin sesuai konteks). Bila suatu saat ingin dirilis di Play, kebijakan terbaru soal akses notifikasi, Data safety, dan kebijakan privasi harus dibaca ulang dan dicek langsung; jangan menganggapnya diizinkan.
- **Alat di komputer lu:** Android Studio (SDK dan emulator opsional), JDK yang sesuai Capacitor, Node (sudah ada), `adb` (ikut Android Studio). **[verifikasi]** Versi JDK yang disyaratkan tidak tertulis di halaman Capacitor yang dibaca; JDK di `~/Tools/jdk` (25) belum tentu cocok. Capacitor mengelola proyek Android lewat Android Studio [dokumen].
- **HP:** Android 8 (API 26) ke atas [dokumen], opsi pengembang dan debugging USB menyala untuk pemasangan lewat `adb`.
- **Langkah tes di HP (tanpa menunggu transaksi nyata):** pasang APK debug, aktifkan Akses notifikasi, tambahkan satu paket uji, lalu kirim notifikasi uji dari komputer: `adb shell cmd notification post -S bigtext -t "Judul" "tag" "Kamu bayar Rp50.000 ke Toko Contoh."` **[verifikasi]** (perintah dan paket pengirimnya, kemungkinan `com.android.shell`, belum dicoba). Paket uji itu hanya ada di build debug. Hasil harus muncul sebagai draf di Perlu dicek, dan pesan "Kode OTP kamu 482913" tidak boleh meninggalkan jejak.

## 9. Rencana sesi

| Sesi | Isi | Keluaran |
|---|---|---|
| **NA1** | Proyek Capacitor, plugin Kotlin (service, daftar izin, antrean terenkripsi, saringan masuk), tes unit Kotlin atas `notif-sintetis.json`, tes JS untuk jembatan | APK debug, tanpa UI baru |
| **NA2** (selesai di branch `feat/na2-pendamping-ui`) | Layar onboarding, daftar izin, sakelar mati total, penyaluran antrean ke `tambahDraf` (sumber `android`) dan keputusan pindah dana, flag, penandatanganan rilis lokal, dokumen pemasangan | APK rilis lokal, langkah uji di HP |

Dua sesi itu butuh Android Studio di komputer lu dan persetujuan terpisah sebelum menambah dependency (Capacitor dan plugin) ke `package.json`.

## 10. Keputusan untuk lu

| # | Pertanyaan | Rekomendasi |
|---|---|---|
| D1 | Capacitor (bukan TWA)? | **Capacitor** |
| D2 | Aset web dibundel di APK (bukan `server.url`)? | **Dibundel**; pembaruan lewat APK baru |
| D3 | Penyaring masuk di Kotlin yang longgar (hanya paket + OTP), diuji dengan fixture bersama; pengurai penuh tetap di JavaScript? | **Ya.** Alternatif nanti: menjalankan pengurai JS di dalam service lewat mesin JS ringan (dependency tambahan) |
| D4 | Daftar izin kosong di awal, nama paket diketik oleh lu, tanpa izin melihat semua aplikasi? | **Ya** |
| D5 | Notifikasi lokal "N draf menunggu" dibuat bawaan mati? | **Ya** |
| D6 | ID aplikasi (nama paket APK Kula, tidak bisa diganti tanpa memasang sebagai app baru). Usul: `app.kula.pendamping` (tidak memakai domain `growbang.app`). Setuju atau lu punya nama lain? | **Setuju, atau sebut nama lain** |

NA1 dimulai setelah persetujuan ini dan persetujuan dependency Capacitor (diberikan).
