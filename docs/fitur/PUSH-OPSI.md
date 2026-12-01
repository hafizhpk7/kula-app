# Push notifikasi gratis: rancangan final (PN1)

Status: **disetujui (D1 sampai D5 ikut rekomendasi)**. Dokumen saja, tanpa kode produksi; implementasi di PN2. Menggantikan versi "opsi" sebelumnya, yang merekomendasikan menunda karena Functions butuh paket Firebase berbayar. Rancangan ini tidak memakai Firebase Functions maupun FCM, jadi tidak butuh paket berbayar.

Label: **[dokumen]** angka dibaca dari dokumentasi resmi pada 2026-11-30 (halaman disebut di bagian 9). **[verifikasi]** belum terbaca dari sumber resmi atau perlu diukur saat PN2; jangan dijadikan dasar sebelum dicek. **[estimasi]** hitungan sendiri.

## 1. Ringkasan

- **Satu Cloudflare Worker** (paket Free) + **satu database D1** (Free) + **satu Cron Trigger**. Tanpa kartu pembayaran di sisi rancangan; syarat akun Cloudflare Free **[verifikasi]**.
- **Klien yang menghitung pengingat** (`pengingatMendatang()` dari K5) dan hanya mendaftarkan **jenis + waktu kirim**. Server tidak pernah melihat nama anak, nama tagihan, nominal, atau merchant, dan **tidak membaca Firestore**.
- **Web Push standar + VAPID, tanpa isi (payload kosong).** Service worker yang menyusun teks umum di perangkat. Alasan di bagian 4.
- Penyimpangan dari prompt: Cron Trigger **per jam**, bukan harian. Tetap **satu** trigger. Alasan di bagian 3.

## 2. Arsitektur

```
App (klien)                          Worker (Cloudflare)               Layanan push (FCM/Mozilla/Apple)
 pengingatMendatang() -> untukPush
 ketuk "Aktifkan" -> izin -> subscribe
 POST /daftar  (ID token Firebase) ->  verifikasi token (JWKS Google)
   {endpoint, tz, jamTenang,           simpan di D1
    jadwal:[{jenis, kirimPada}]}
                                       Cron per jam: ambil jadwal jatuh tempo
                                       POST endpoint (VAPID, TTL, tanpa isi) -> push
 Service worker: "push" -> baca cache lokal -> showNotification (selalu)
```

- **Verifikasi identitas:** klien mengirim Firebase ID token di `Authorization: Bearer`. Worker memverifikasi tanda tangan RS256 dengan kunci publik Google (JWKS `securetoken@system.gserviceaccount.com`, di-cache), serta `aud` = id proyek Firebase, `iss`, dan `exp`. Tanpa token sah: 401. App ini tidak memakai mode tamu (`AUTH_ENABLE_GUEST = false` [kode]), jadi semua pengguna punya akun.
- **Identitas di server:** hanya `HMAC-SHA256(uid, rahasia Worker)`, bukan uid. Dipakai untuk membatasi jumlah perangkat per akun (maks 5) dan untuk "berhenti di semua perangkat". Database saja tidak cukup untuk menemukan akun.
- **D1 (skema usulan):**
  - `langganan(id PK = hash endpoint, uid_hash, endpoint, tz_menit INT, tenang_mulai INT, tenang_selesai INT, dibuat, gagal INT)`.
  - `jadwal(langganan_id, jenis TEXT, kirim_pada INT /* menit epoch UTC */, PK(langganan_id, jenis, kirim_pada))`, indeks pada `kirim_pada`.
  - Tidak ada kolom isi, id pengingat, judul, atau tanggal kejadian; hanya kapan harus mengirim dan jenisnya. Karena payload kosong, **kunci enkripsi `p256dh` dan `auth` tidak perlu disimpan**.
- **Sinkronisasi:** saat app dibuka (maks sekali per 6 jam per perangkat, dan hanya bila jadwal berubah menurut hash lokal), klien mengganti seluruh jadwal perangkat itu: hapus lalu isi ulang untuk 30 hari ke depan, dalam satu `batch`.
- **Jadwal bawaan** (bisa diubah di pengaturan, per jenis): imunisasi H-7 dan H-1; KPSP H-7 dan H-1; tagihan H-3 dan hari-H. Dikirim pada **jam pengingat** pengguna (bawaan 08:00 waktu setempat). Terlewat tidak dikirim.
- **Berhenti:** `DELETE /daftar` (token + endpoint) menghapus langganan dan jadwalnya. Cron juga menghapus langganan otomatis bila layanan push menjawab 404 atau 410.

## 3. Pemakaian terhadap batas paket gratis

Batas **[dokumen]**: Workers Free 100.000 permintaan/hari (reset 00:00 UTC), CPU **10 ms** per pemanggilan (HTTP dan Cron), **50 subrequest** per pemanggilan, **5** Cron Trigger per akun. D1 Free: 5 juta baris dibaca/hari, **100.000 baris ditulis/hari**, 5 GB total, 500 MB per database, 10 database, maks 50 query per pemanggilan Worker.

Dua batas yang menentukan bentuk rancangan:

1. **50 subrequest per pemanggilan = maks ±40 push per run Cron** (sisanya untuk query dan cadangan). Satu Cron harian hanya bisa mengirim ±40 push per hari, terlalu kecil bila keluarga bertambah, dan memaksa semua orang menerima pada jam yang sama (padahal WIB, WITA, WIT berbeda dan ada jam tenang). **Cron per jam** (`0 * * * *`, tetap satu dari lima trigger) memberi kapasitas **±40 × 24 = 960 push/hari** dan menghormati zona waktu. Jadwal Cron berzona UTC dan perubahan bisa butuh hingga 15 menit untuk menyebar [dokumen].
2. **CPU 10 ms per pemanggilan.** Push tanpa isi hanya butuh **satu tanda tangan VAPID (ES256) per layanan push** per run (token VAPID berlaku hingga 24 jam dan boleh dipakai ulang untuk seluruh endpoint di layanan yang sama), jadi kerja CPU kecil. Push berisi terenkripsi butuh ECDH + HKDF + AES-GCM **per penerima**, jauh lebih berat (bagian 4).

Hitungan **[estimasi]** (diukur ulang di PN2 dengan Worker nyata; batas CPU tidak bisa diukur akurat secara lokal **[verifikasi]**):

| | 50 perangkat | 500 perangkat | 2.000 perangkat |
|---|---|---|---|
| Permintaan HTTP/hari (≤ 4 sinkron/perangkat) | 200 | 2.000 | 8.000 |
| + Cron | 24 | 24 | 24 |
| Terhadap 100.000/hari | 0,2% | 2% | 8% |
| Baris D1 ditulis/hari, sinkron hanya saat jadwal berubah (±12 baris × ±1 perubahan) | ±600 | ±6.000 | ±24.000 |
| Baris D1 ditulis/hari, **sinkron buta 4×/hari** (±24 baris × 4) | ±5.000 | ±50.000 | **±200.000 (melewati 100.000)** |
| Baris D1 dibaca/hari (indeks `kirim_pada`; hasil dipilih per jam) | ribuan | puluhan ribu | ratusan ribu, jauh di bawah 5 juta |
| Push/hari (±3 per perangkat per hari) | 150 | 1.500 | 6.000 |
| Kapasitas pengiriman | 960 | **melewati 960** | **melewati 960** |

Jadi: **nyaman sampai ±300 perangkat**. Di atas itu batas pertama yang tertabrak adalah kapasitas push 960/hari (bukan CPU atau permintaan), dan sinkron buta menembus batas tulis D1. Dua pagar yang wajib ada di PN2: sinkron **hanya bila jadwal berubah** (hash lokal), dan tutup pendaftaran baru bila sudah ±300 langganan. Keluarga dengan puluhan perangkat jauh di bawah semua batas.

Run Cron mengambil **maks 30 push** per pemanggilan (pagar CPU dan subrequest); sisanya tetap di D1 dan terkirim pada jam berikutnya. Jadwal yang telat lebih dari **12 jam** dibuang, bukan dikirim basi.

## 4. Push tanpa isi atau dengan isi terenkripsi

| | **Tanpa isi (rekomendasi)** | Isi terenkripsi singkat |
|---|---|---|
| Yang dikirim | Hanya ping VAPID + `TTL` + `Urgency` | Teks umum terenkripsi (RFC 8291) |
| Kerja Worker | 1 tanda tangan per layanan push | ECDH, HKDF, AES-GCM per penerima (CPU 10 ms lebih mudah terlewati) |
| Yang disimpan server | endpoint saja | endpoint + `p256dh` + `auth` (kunci perangkat) |
| Teks tampil | Disusun service worker dari cache lokal pengingat (sudah ada di perangkat) | Dari server |
| Kebocoran bila server bocor | Tidak ada isi apa pun | Kunci dekripsi + jenis |
| Kekurangan | Teks hanya sesegar cache lokal (lihat di bawah) | Lebih banyak kode dan risiko salah enkripsi |

**Rekomendasi: tanpa isi.** Paling kecil CPU, paling sedikit data di server, dan teks tetap bisa spesifik per jenis karena app menulis ringkasan pengingat ke IndexedDB setiap sinkron. Saat push datang, service worker membaca cache itu (yang jatuh tempo hari ini atau besok) dan menampilkan teks **umum per jenis**, tanpa nama anak atau nominal: "Ada jadwal imunisasi besok", "Ada tagihan yang jatuh tempo". Jika cache kosong atau basi, tampil "Ada pengingat dari Kula. Buka untuk melihat." Kekurangannya: kalau jadwal berubah di perangkat lain dan perangkat ini belum sinkron, teksnya bisa basi; dampaknya kecil karena teksnya umum.

Catatan teknis **[verifikasi]**: web.dev yang dibaca memakai draf enkripsi lama (`aesgcm`) dan tidak membahas `aes128gcm` (RFC 8291) maupun kasus tanpa payload. Bahwa push tanpa payload tidak butuh enkripsi, dan bahwa WebCrypto di Workers cukup untuk JWT ES256 tanpa library Node, adalah dugaan yang harus dibuktikan di PN2 sebelum kode lain ditulis (spike kecil: satu push tanpa isi ke satu endpoint nyata).

**Service worker selalu menampilkan notifikasi untuk setiap push** (`event.waitUntil(self.registration.showNotification(...))`, `userVisibleOnly: true`), termasuk bila cache kosong. Safari mencabut izin bila push tidak menampilkan apa pun; aturan itu dari prompt roadmap dan **tidak tertulis di halaman WebKit yang dibaca** **[verifikasi]**, tapi pengaman ini murah, jadi tetap dilakukan.

Penerapan di app: `vite-plugin-pwa` saat ini `generateSW` (tanpa handler `push` [kode]). Untuk PN2, tambahkan handler lewat `workbox.importScripts` ke berkas `public/push-sw.js` **tanpa mengganti strategi** menjadi `injectManifest` (risiko lebih kecil); perilaku ini diuji di PN2 **[verifikasi]**.

## 5. iPhone

Web Push di iOS dan iPadOS **16.4+**, hanya untuk web app yang **sudah ditambahkan ke Home Screen**, dan izin harus diminta **dari ketukan pengguna** [dokumen, WebKit 2023]. Android dan desktop tidak punya syarat itu.

**Layar ajakan "Tambahkan ke Layar Utama" (hanya iPhone/iPad Safari yang belum terpasang):**
- Terdeteksi dari `navigator.standalone` / `display-mode: standalone` = tidak, dan platform iOS. Muncul di pengaturan notifikasi, **bukan** pop-up saat app dibuka, dan tidak diulang bila ditutup (ingat lokal).
- Isi tiga langkah bergambar: (1) ketuk ikon Bagikan di Safari, (2) pilih "Tambah ke Layar Utama", (3) buka Kula dari ikon di layar utama, lalu "Aktifkan pengingat".
- Setelah dibuka sebagai app terpasang, tombol **"Aktifkan pengingat"** (ketukan pengguna) memanggil `Notification.requestPermission()` lalu `subscribe()`. Tidak pernah meminta izin otomatis.
- Bila perangkat tidak mendukung `PushManager` (iOS lama, atau browser dalam app): tampilkan penjelasan dan tawarkan `.ics`, yang sudah ada sebagai pengganti.
- Bagian ini hanya bisa dites di iPhone sungguhan; tidak ada pengganti di emulator.

## 6. Privasi

- **Meninggalkan perangkat:** `endpoint` push, offset zona waktu, jam tenang, dan daftar `{jenis, kirimPada}`. Itu saja. `untukPush()` di K5 sudah membatasi keluaran ke jenis dan tanggal [kode].
- **Tidak ada:** nama anak, nama vaksin, nama tagihan, nominal, merchant, uid asli. Isi push kosong; teks di layar kunci umum dan disusun di perangkat.
- **Sisa metadata yang jujur:** server tahu "perangkat ini punya pengingat imunisasi pada tanggal X". Itu bocoran kecil (jadwal imunisasi mengikuti umur), tanpa identitas. Teks persetujuan di app harus menyebutnya.
- **Server tidak membaca Firestore** dan tidak punya akses ke dokumen apa pun.
- Rahasia: kunci privat VAPID dan rahasia HMAC hanya sebagai **secret Worker**; kunci publik VAPID boleh di klien. Tidak ada rahasia di repo, kode klien, atau log. Worker tidak mencatat endpoint maupun token ke log.

## 7. Jam tenang, berhenti, dan kuota habis

- **Jam tenang:** bawaan 21:00 sampai 06:00 waktu setempat, bisa diubah. Run Cron tidak mengirim ke langganan yang sedang dalam jam tenang; jadwalnya tetap tersimpan dan terkirim pada run pertama sesudahnya (selama belum lewat 12 jam). Jam pengingat bawaan 08:00 sudah di luar jam tenang.
- **Berhenti berlangganan:** tombol "Matikan pengingat" memanggil `DELETE /daftar` dan `unsubscribe()`. Mematikan izin di pengaturan HP membuat layanan push menjawab 404/410 pada pengiriman berikutnya, dan langganan dihapus otomatis. Per jenis: dihapus dari jadwal pada sinkron berikutnya.
- **Kuota habis:** Workers melewati 100.000 permintaan: error 1027; CPU terlewati: error 1102; D1 melewati batas baca atau tulis harian: query gagal sampai reset 00:00 UTC [dokumen]. Dalam semua kasus: **app tetap jalan**, karena pengingat di dalam app dihitung di perangkat dan `.ics` tidak bergantung pada server. Klien menelan galat pendaftaran tanpa mengganggu pengguna dan mencoba lagi pada pembukaan berikutnya. Pengiriman yang terlewat tidak dikirim terlambat lebih dari 12 jam. **Tidak ada penagihan otomatis**: paket Free tidak berpindah ke berbayar sendiri **[verifikasi: konfirmasi di halaman pendaftaran Cloudflare]**.
- **Kegagalan pengiriman:** 429 atau 5xx dari layanan push: jadwal dipertahankan dan dicoba lagi pada run berikutnya, maksimal 5 kali (`gagal`), lalu dihapus.

## 8. Rencana PN2 (setelah "ok")

- Kode Worker di `worker/`, tes lokal. **Tanya dulu sebelum menambah `wrangler` sebagai devDependency.**
- Spike pertama: satu push tanpa isi dengan JWT ES256 dari WebCrypto ke endpoint nyata (membuktikan dugaan di bagian 4) sebelum yang lain.
- App: pengaturan notifikasi (per jenis, jam pengingat, jam tenang), tombol berlangganan, layar ajakan iPhone, sinkronisasi saat app dibuka, `public/push-sw.js`. Flag `pushNotif` default mati.
- Tidak ada deploy dari sesi: gue tulis langkah membuat akun Cloudflare gratis, database D1, secret VAPID dan HMAC, dan deploy untuk lu.
- Tidak ada rules Firestore baru dan tidak ada skema Firestore baru (semuanya di D1).

## 9. Sumber (dibaca 2026-11-30)

developers.cloudflare.com: `workers/platform/limits`, `workers/platform/pricing`, `d1/platform/limits`, `d1/platform/pricing`, `workers/configuration/cron-triggers`. webkit.org: "Web Push for Web Apps on iOS and iPadOS" (2023). MDN Push API. web.dev: "Web push protocol" dan "Push notifications overview" (memakai draf lama). RFC 8030, 8291, 8292 **belum dibaca langsung**.

## 10. Keputusan untuk lu

| # | Pertanyaan | Rekomendasi |
|---|---|---|
| D1 | Push tanpa isi atau berisi terenkripsi? | **Tanpa isi** (bagian 4) |
| D2 | Cron per jam (satu trigger) menggantikan harian? | **Per jam**: ±960 push/hari dan zona waktu serta jam tenang berjalan (bagian 3) |
| D3 | Pagar kapasitas: tutup pendaftaran baru di ±300 langganan? | **Ya**, sampai ada keputusan baru |
| D4 | Jadwal bawaan (imunisasi H-7 dan H-1, KPSP H-7 dan H-1, tagihan H-3 dan hari-H) dan jam pengingat 08:00? | **Ikut**, bisa diubah per jenis |
| D5 | Lanjut PN2? Butuh: akun Cloudflare gratis (lu yang daftar), persetujuan `wrangler` sebagai devDependency | **Ya**, setelah D1 sampai D4 |

Disetujui. PN2 diimplementasikan di branch `feat/pn2-push` (Worker di `worker/`, app di `src/modules/push/`); langkah deploy di `PUSH-DEPLOY.md`. Pengiriman ke layanan push sungguhan belum diuji.
