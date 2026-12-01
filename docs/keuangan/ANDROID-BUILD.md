# Membangun dan menguji app pendamping Android (NA1)

Rancangan: `ANDROID-PENDAMPING.md`. Proyek Android ada di `android/` (Capacitor 9, ID aplikasi `app.kula.pendamping`). **Kode native ditulis Java** (bukan Kotlin seperti yang tertulis di rancangan), karena template Capacitor berbasis Java dan itu menghindari konfigurasi Gradle Kotlin yang tidak bisa dicoba tanpa toolchain Android. Perilaku dan antarmuka sama dengan rancangan.

## Status verifikasi (jujur)

| Bagian | Status |
|---|---|
| Penyaring masuk `SaringanMasuk.java` | **Dikompilasi dan dijalankan** dengan JDK lokal terhadap seluruh `notif-sintetis.json` (2 kasus OTP terbuang, 25 kasus transaksi tidak pernah terbuang) |
| Jembatan TypeScript (`src/modules/keuangan/android/`) | **Dites penuh** (15 tes, plugin tiruan) |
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
3. Di app (layar daftar izin dibuat di NA2; untuk uji sekarang pakai konsol WebView lewat `chrome://inspect`): `NotifikasiKeuangan.setDaftarIzin({ paket: [{ paket: "<nama.paket>", label: "Uji" }] })`. Nama paket nyata diambil dari link Google Play (`id=`) atau `adb shell pm list packages | grep -i <nama>`. **Nama paket tidak ditebak di repo.**
4. Kirim notifikasi uji dari komputer: `adb shell cmd notification post -S bigtext -t "Judul" "tag" "Kamu bayar Rp50.000 ke Toko Contoh."` **[verifikasi: perintah dan paket pengirimnya, kemungkinan `com.android.shell`, belum dicoba]**. Untuk menguji dengan notifikasi dari shell, tambahkan paket pengirimnya ke daftar izin hanya di HP uji.
5. `NotifikasiKeuangan.jumlahAntrean()` harus 1, lalu `salurkanAntrean` (NA2 memanggilnya otomatis) menghasilkan draf di Perlu dicek. Pesan "Kode OTP kamu 482913" tidak boleh menaikkan jumlah antrean.

## Penandatanganan dan rahasia

APK debug ditandatangani kunci debug Android Studio. APK rilis lokal (NA2) memakai keystore buatan lu sendiri. **Keystore, kata sandinya, dan `android/keystore.properties` tidak pernah masuk repo atau chat** (`.gitignore` sudah menolak `*.keystore`, `*.jks`, dan berkas itu).

## Apa yang ada di `android/`

- `MainActivity.java`: mendaftarkan plugin sebelum `super.onCreate`.
- `NotifikasiKeuanganPlugin.java`: `statusAkses`, `bukaPengaturanAkses`, `ambilDaftarIzin`, `setDaftarIzin`, `ambilAntrean` (tidak menghapus), `hapusButir`, `jumlahAntrean`, `matikan`, dan kejadian `antreanBerubah` (tanpa isi).
- `PendengarNotifikasi.java`: service; paket di luar daftar izin berhenti sebelum isi disentuh; `onListenerDisconnected` memanggil `requestRebind`.
- `SaringanMasuk.java`, `DaftarIzin.java`, `AntreanBerkas.java` (+ `PengacakKeystore.java`, `Antrean.java`).
- Manifest: `allowBackup=false`, deklarasi service dengan izin `BIND_NOTIFICATION_LISTENER_SERVICE`.
- Aset web hasil `cap sync` (`android/app/src/main/assets/public`) tidak di-commit (di-ignore template Capacitor).
