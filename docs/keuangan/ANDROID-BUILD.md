# Membangun dan menguji app pendamping Android (NA1 dan NA2)

Rancangan: `ANDROID-PENDAMPING.md`. Proyek Android ada di `android/` (Capacitor 9, ID aplikasi `app.kula.pendamping`). **Kode native ditulis Java** (bukan Kotlin seperti yang tertulis di rancangan), karena template Capacitor berbasis Java dan itu menghindari konfigurasi Gradle Kotlin yang tidak bisa dicoba tanpa toolchain Android. Perilaku dan antarmuka sama dengan rancangan.

## Status verifikasi (jujur)

| Bagian | Status |
|---|---|
| Penyaring masuk `SaringanMasuk.java` | **Dikompilasi dan dijalankan** dengan JDK lokal terhadap seluruh `notif-sintetis.json` (2 kasus OTP terbuang, 25 kasus transaksi tidak pernah terbuang) |
| Jembatan TypeScript (`src/modules/keuangan/android/`) dan layar Pendamping Android (NA2) | **Dites penuh** (17 tes jembatan dan 16 tes layar, plugin tiruan) |
| Penandatanganan rilis di `android/app/build.gradle` dan aturan `proguard-rules.pro` (NA2) | **Belum dicoba** (Gradle tidak bisa dijalankan di komputer ini) |
| `DaftarIzin`, `AntreanBerkas`, `PengacakKeystore`, `PendengarNotifikasi`, `NotifikasiKeuanganPlugin`, manifest, Gradle | **Belum dikompilasi dan belum dijalankan.** Dibangun di Android Studio oleh lu; kirim galatnya dan gue betulkan |
| Tes JUnit (`android/app/src/test/`) | Ditulis, **belum dijalankan** |
| Enkripsi Keystore, pendengar notifikasi sungguhan, izin akses notifikasi | **Hanya bisa dites di HP** |

## Yang perlu dipasang di komputer lu

- **Android Studio** (membawa SDK, Gradle, dan `adb`). Gratis.
- **JDK 21**: template Capacitor menetapkan `sourceCompatibility` Java 21 (`android/app/capacitor.build.gradle`). JDK di `~/Tools/jdk` (25) belum tentu cocok untuk Gradle atau AGP; pakai JDK 21 bawaan Android Studio (Settings, Build Tools, Gradle, Gradle JDK).
- HP Android 8 (API 26) ke atas dengan Opsi pengembang dan **Debugging USB** menyala.

## Membangun

```bash
npm run build                # bangun app web; hasilnya dibundel ke APK (tanpa server.url)
npx cap sync android         # salin dist ke android/ dan perbarui plugin
npx cap open android         # buka di Android Studio, lalu Run di HP
```

Variabel build untuk app web (di `.env.local`, tidak di repo): `VITE_FEATURE_DRAF_TRANSAKSI=true`, `VITE_FEATURE_TANGKAP_TEKS=true`, `VITE_FEATURE_ANDROID_PENDAMPING=true`.

## Menjalankan tes

TypeScript (sudah hijau di komputer ini):

```bash
npx vitest run src/test/keuangan/android_jembatan.test.ts
```

Java (di Android Studio, atau dari terminal di folder `android/`):

```bash
./gradlew testDebugUnitTest
```

Tes Java memuat fixture `docs/keuangan/contoh-notif/notif-sintetis.json` lewat `sourceSets.test.resources` di `android/app/build.gradle`, jadi penyaring Java dan pengurai TypeScript diuji pada data yang sama.

## Uji di HP (tanpa menunggu transaksi nyata)

1. Pasang APK debug (Run dari Android Studio, atau `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`).
2. **Akses notifikasi:** pengaturan sistem, Akses notifikasi, nyalakan Kula. Di Android 13 ke atas dengan APK di luar Play, sistem bisa membatasi opsi ini sampai lu mengizinkan "pengaturan terbatas" dari Info aplikasi (titik tiga) **[verifikasi: langkah persisnya belum terbaca dari sumber resmi]**.
3. Di app: **Keuangan, Pengaturan Keuangan, Pendamping Android** (tampil hanya di app pendamping, dengan flag menyala). Ikuti langkah 1 (akses notifikasi), lalu langkah 2: ketik nama paket dan label. Nama paket nyata diambil dari link Google Play (`id=`) atau `adb shell pm list packages | grep -i <nama>`. **Nama paket tidak ditebak di repo.**
4. Kirim notifikasi uji dari komputer: `adb shell cmd notification post -S bigtext -t "Judul" "tag" "Kamu bayar Rp50.000 ke Toko Contoh."` **[verifikasi: perintah dan paket pengirimnya, kemungkinan `com.android.shell`, belum dicoba]**. Untuk menguji dengan notifikasi dari shell, tambahkan paket pengirimnya ke daftar izin hanya di HP uji.
5. Layar menampilkan "1 notifikasi menunggu"; Keuangan memprosesnya otomatis saat dibuka (atau ketuk **Proses sekarang**) dan hasilnya muncul di Perlu dicek. Pesan "Kode OTP kamu 482913" tidak boleh menaikkan jumlah antrean. Top up muncul di bagian "Kemungkinan pindah dana" untuk diputuskan.

## APK rilis lokal (NA2)

1. Buat keystore **sekali**, di komputer lu, di luar repo (kata sandi lu simpan sendiri; jangan ditempel ke chat):
   `keytool -genkeypair -v -keystore ~/kula-rilis.jks -alias kula -keyalg RSA -keysize 2048 -validity 10000`
2. Buat `android/keystore.properties` (sudah di-ignore git):
   ```
   storeFile=/Users/<nama>/kula-rilis.jks
   storePassword=...
   keyAlias=kula
   keyPassword=...
   ```
3. Bangun: `npm run build && npx cap sync android`, lalu di Android Studio: Build, Generate Signed App Bundle or APK, APK, release. Atau `cd android && ./gradlew assembleRelease`; hasilnya `android/app/build/outputs/apk/release/app-release.apk`.
4. Pasang manual di HP (`adb install -r ...` atau kirim berkas lalu buka). Pembaruan = pasang APK baru **dengan keystore yang sama** (keystore hilang = tidak bisa memperbarui, harus copot dan pasang ulang).

Konfigurasi Gradle penandatanganan dan aturan R8 (`-keep class app.kula.pendamping.**`) ditambahkan di NA2 **tanpa bisa dicoba**; bila build rilis gagal atau pendengar tidak jalan di APK rilis, kirim galatnya. Cadangan: pakai APK debug.

## Cara memakai (alur pengguna)

1. Pasang APK, buka Kula, masuk akun.
2. Pengaturan Keuangan, **Pendamping Android**: nyalakan Akses notifikasi lewat tombol yang tersedia.
3. Tambahkan aplikasi bank atau e-wallet (nama paket dan label). Daftar kosong = tidak ada yang dibaca.
4. Transaksi baru muncul di Perlu dicek; konfirmasi seperti biasa. Top up yang mirip pindah dana menunggu pilihan lu.
5. Mematikan: **Matikan pembacaan notifikasi** (menghapus antrean dan daftar), lalu matikan Kula di Akses notifikasi sistem; atau copot app.

## Penandatanganan dan rahasia

APK debug ditandatangani kunci debug Android Studio. APK rilis lokal (NA2) memakai keystore buatan lu sendiri. **Keystore, kata sandinya, dan `android/keystore.properties` tidak pernah masuk repo atau chat** (`.gitignore` sudah menolak `*.keystore`, `*.jks`, dan berkas itu).

## Apa yang ada di `android/`

- Layar dan penyaluran (NA2): `src/modules/keuangan/pages/AndroidPendampingPage.tsx` dan `android/useSalurAntrean.ts`; penyaluran otomatis dipasang di `KeuanganModule` (jadi berjalan saat Keuangan dibuka, bukan di latar belakang app).
- `MainActivity.java`: mendaftarkan plugin sebelum `super.onCreate`.
- `NotifikasiKeuanganPlugin.java`: `statusAkses`, `bukaPengaturanAkses`, `ambilDaftarIzin`, `setDaftarIzin`, `ambilAntrean` (tidak menghapus), `hapusButir`, `jumlahAntrean`, `matikan`, dan kejadian `antreanBerubah` (tanpa isi).
- `PendengarNotifikasi.java`: service; paket di luar daftar izin berhenti sebelum isi disentuh; `onListenerDisconnected` memanggil `requestRebind`.
- `SaringanMasuk.java`, `DaftarIzin.java`, `AntreanBerkas.java` (+ `PengacakKeystore.java`, `Antrean.java`).
- Manifest: `allowBackup=false`, deklarasi service dengan izin `BIND_NOTIFICATION_LISTENER_SERVICE`.
- Aset web hasil `cap sync` (`android/app/src/main/assets/public`) tidak di-commit (di-ignore template Capacitor).
