# Push notifikasi: langkah deploy (untuk lu)

Rancangan: `PUSH-OPSI.md`. Kode Worker: `worker/`. Flag app: `VITE_FEATURE_PUSH_NOTIF` (default mati). **Sesi PN2 tidak men-deploy apa pun**; semua langkah di bawah dijalankan lu sendiri, dan tidak butuh biaya.

## Yang sudah diuji, dan yang belum

- Diuji di komputer: logika Worker (token Firebase, VAPID ES256, jadwal, jam tenang, Cron, pagar kapasitas, 21 tes), SQL terhadap **D1 lokal sungguhan** (4 tes), HTTP lewat `wrangler dev` (rute, CORS, 401), sisi app (jadwal, sinkron, service worker di sandbox, layar pengaturan dan ajakan iPhone).
- **Belum diuji:** pengiriman ke layanan push sungguhan (FCM, Mozilla, Apple), verifikasi token Firebase terhadap JWKS Google sungguhan, batas CPU 10 ms di Cloudflare, dan semua di HP (terutama iPhone). Spike pertama setelah deploy: satu push tanpa isi ke satu HP lu sendiri (langkah 8).

## 1. Akun Cloudflare gratis

Daftar di dash.cloudflare.com (paket **Free**). Catat apakah pendaftaran meminta kartu; kalau ya, hentikan dan kabari gue (rancangan mensyaratkan tanpa kartu). Aktifkan subdomain `workers.dev` bila diminta.

## 2. Masuk dari terminal

```bash
cd worker && npx wrangler login
```

## 3. Buat database D1 dan isi id-nya

```bash
npx wrangler d1 create kula-push
```

Salin `database_id` dari keluaran ke `worker/wrangler.toml` (bukan rahasia). Lalu buat tabel:

```bash
npx wrangler d1 migrations apply kula-push --remote
```

## 4. Atur `worker/wrangler.toml`

- `ALLOWED_ORIGINS`: alamat app produksi, mis. `https://domain-kula-lu.example` (hosting produksi belum terkonfirmasi di repo; isi dengan alamat sebenarnya). Tambah `http://localhost:3000` hanya bila mau mencoba dari dev.
- `VAPID_SUBJECT`: `mailto:` alamat khusus untuk ini (jangan alamat pribadi).
- `FIREBASE_PROJECT_ID` sudah `enhanced-airline-rghtt`; periksa sama dengan proyek produksi.

## 5. Kunci VAPID dan rahasia

```bash
node worker/buat-vapid.mjs
```

Keluarannya dua hal: `VITE_VAPID_PUBLIC_KEY=...` (publik, untuk env build app) dan satu baris JSON rahasia. **Jangan tempel rahasia itu ke chat atau commit.** Pasang sebagai secret:

```bash
cd worker && npx wrangler secret put VAPID_PRIVATE_JWK
```

(tempel baris JSON saat diminta), lalu rahasia acak untuk menyamarkan uid:

```bash
openssl rand -base64 32 | npx wrangler secret put HMAC_SECRET
```

## 6. Deploy Worker

```bash
npx wrangler deploy
```

Catat alamat `https://kula-push.<subdomain>.workers.dev`. Periksa:

```bash
curl https://kula-push.<subdomain>.workers.dev/sehat
```

## 7. Build app dengan flag

Di env build produksi (bukan di repo):

```
VITE_FEATURE_PUSH_NOTIF=true
VITE_PUSH_WORKER_URL=https://kula-push.<subdomain>.workers.dev
VITE_VAPID_PUBLIC_KEY=<kunci publik dari langkah 5>
```

Flag ini juga memasukkan `push-sw.js` ke service worker. Tidak ada rules Firestore baru.

## 8. Uji nyata di HP

1. Android Chrome: buka app, Pengaturan, "Pengingat di HP", ketuk **Aktifkan pengingat**, izinkan.
2. Buat pengingat yang jatuh tempo segera (mis. tagihan hari-H, atur jam pengingat mendekati sekarang, di luar jam tenang). Tunggu run Cron berikutnya (setiap jam, menit 00 UTC).
3. Notifikasi harus muncul dengan teks umum ("Ada tagihan yang jatuh tempo hari ini"), tanpa nama atau nominal.
4. iPhone: tambahkan ke Layar Utama dulu (layar ajakan muncul di Pengaturan), buka dari ikon, lalu aktifkan. Butuh iOS 16.4 atau lebih baru.
5. "Matikan pengingat" harus menghentikan notifikasi; keluar dari akun juga melepas perangkat.

## 9. Kabar fitur baru (opsional)

Satu notifikasi per versi rilis untuk perangkat yang mencentang **Kabar dari Kula, Fitur baru** (bawaan mati). Tetap tanpa isi: service worker menanyakan nomor versi terbaru ke Worker (`GET /kabar`), membandingkannya dengan versi yang sedang dipakai app di perangkat itu, lalu menyusun teks umum. Perangkat yang sudah memakai versi yang diumumkan tidak menerima apa pun. Yang dicatat server hanya penanda "mau kabar" dan versi terakhir yang sudah dikirim ke perangkat itu.

**Urutan wajib** (Worker versi baru membaca kolom yang belum ada bila migrasi terlewat):

```bash
npx wrangler d1 migrations apply kula-push --remote      # 0002_kabar.sql
openssl rand -base64 32 | npx wrangler secret put ADMIN_TOKEN
npx wrangler deploy
```

Lalu bangun app dengan `VITE_FEATURE_KABAR_FITUR=true` (bersama `VITE_FEATURE_PUSH_NOTIF` dan sebaiknya `VITE_FEATURE_CATATAN_RILIS`, tujuan ketukan notifikasi). Tanpa `ADMIN_TOKEN`, `POST /kabar` menjawab 503 dan tidak ada kabar yang pernah dikirim.

**Mengumumkan rilis** (setelah app versi itu ter-deploy di Vercel, supaya service worker pengguna sudah punya fitur yang diumumkan; `versi` = entri teratas di `src/modules/rilis/catatan.ts`):

```bash
curl -X POST https://kula-push.<subdomain>.workers.dev/kabar \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H "Content-Type: application/json" \
  -d '{"versi":"1.1"}'
```

Run Cron berikutnya mengirim ke perangkat yang berhak, paling banyak 30 push per run bersama pengingat (pengingat didahulukan). Satu versi hanya diumumkan sekali per perangkat; mengulang perintah dengan versi yang sama tidak mengirim ulang. Batasi pengumuman ke rilis yang memang layak diberitahukan.

## Pantau pemakaian

Dashboard Cloudflare: Workers (permintaan harian, batas 100.000) dan D1 (baris ditulis harian, batas 100.000). Pagar kapasitas di kode: 300 langganan, 5 perangkat per akun, 30 push per run. Kuota habis tidak mengganggu app (lihat `PUSH-OPSI.md` bagian 7).
