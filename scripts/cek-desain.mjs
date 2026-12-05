#!/usr/bin/env node
// Penjaga design system Kula (DS5). Tanpa dependensi; jalan di `npm run lint`.
//
// Dua pemeriksaan atas semua `src/**/*.tsx` (tanpa src/test):
//   1. warna: hex atau rgb()/rgba() ditulis langsung. Warna harus lewat token
//      (`bg-primary`, `var(--…)`). Pengecualian hanya di DAFTAR_PENGECUALIAN_WARNA,
//      tiap butir wajib punya alasan tertulis.
//   2. kartu-manual, tombol-manual, pembungkus-halaman, bar-manual, dan banner-manual: string kelas yang ditulis
//      ulang di luar komponennya (Kartu, Tombol, Halaman). Pakai <Kartu>, <Tombol>,
//      <TautanTombol>, <Halaman>, <BarProgres>, <Banner>. Sisa lama dicatat di scripts/cek-desain.baseline.json
//      (hitungan per berkas); hitungan tidak boleh naik. Turun itu bagus: jalankan
//      `node scripts/cek-desain.mjs --perbarui` untuk mengunci angka baru.
//
// Pakai:
//   node scripts/cek-desain.mjs             periksa (exit 1 bila ada pelanggaran)
//   node scripts/cek-desain.mjs --perbarui  tulis ulang baseline dari kondisi sekarang

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const akar = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dirSrc = path.join(akar, "src");
const berkasBaseline = path.join(akar, "scripts", "cek-desain.baseline.json");

// Berkas yang memang tempat kelas kartu/tombol/isian ditulis.
const KOMPONEN_PEMILIK = new Set([
  "src/components/common/Kartu.tsx",
  "src/components/common/Tombol.tsx",
  "src/components/common/Field.tsx",
  "src/components/common/Halaman.tsx", // blok KerangkaMemuat meniru bentuk kartu
  "src/components/common/BarProgres.tsx",
  "src/components/common/Banner.tsx",
]);

// Warna literal yang sah. `pola` (opsional) membatasi pada baris yang memuat teks itu;
// tanpa `pola`, seluruh berkas dikecualikan. Alasan wajib.
const DAFTAR_PENGECUALIAN_WARNA = [
  { berkas: "src/components/auth/AuthScreen.tsx", alasan: "Logo Google: warna merek tetap menurut pedoman merek, bukan palet Kula." },
  { berkas: "src/components/common/KulaLogo.tsx", pola: "#FAF7F2", alasan: "Latar logo di mode gelap harus krem tetap agar logo terbaca; bukan peran warna UI." },
  { berkas: "src/components/three/KulaMascot.tsx", alasan: "Kanvas 2D: addColorStop tidak bisa membaca token CSS." },
  { berkas: "src/components/three/KulaMascotPoster.tsx", alasan: "Ilustrasi SVG maskot: warna gambar, bukan warna antarmuka." },
  { berkas: "src/components/three/tumbuh/PosterGerakan.tsx", alasan: "Ilustrasi SVG: bayangan gambar, bukan warna antarmuka." },
  { berkas: "src/context/ThemeContext.tsx", alasan: "Nilai meta theme-color untuk bilah sistem; tidak bisa memakai var(--…)." },
  { berkas: "src/modules/tur/Tur.tsx", alasan: "Sorot tur: lapisan gelap tembus pandang dan cincin putih harus sama di terang dan gelap." },
  { berkas: "src/modules/bayi/components/RecordModal.tsx", pola: "#B123", alasan: "Bukan warna: contoh nomor batch di placeholder." },
];

// Pola kelas. Dinilai per baris sumber.
const POLA_KARTU = (b) => /rounded-card/.test(b) && /\bbg-(surface|mod-[a-z]+-tint|[a-z]+-tint)\b/.test(b) && /\bborder\b/.test(b);
// Baris <span …> yang bulat berwarna adalah avatar atau lencana, bukan tombol.
const POLA_TOMBOL = (b) =>
  !/<span\b/.test(b) &&
  /\brounded-full\b/.test(b) &&
  /\bbg-(primary|danger|mod-bayi|mod-uang)\b(?!-)/.test(b) &&
  /\b(text-primary-fg|text-white|text-danger-fg|text-mod-(bayi|uang)-fg)\b/.test(b);

const POLA_PEMBUNGKUS = (b) => /\bspace-y-[0-9]\b/.test(b) && /\banimate-fadeIn\b/.test(b) && /\bw-full\b/.test(b);

const POLA_BAR = (b) => /role="progressbar"/.test(b);
const POLA_BANNER = (b) =>
  /\brounded-(control|card|xl)\b/.test(b) &&
  /\bbg-(info|warning|danger|primary)-tint\b/.test(b) &&
  /\bborder-(info|warning|danger|primary)\//.test(b);

const ATURAN_KELAS = [
  { id: "bar-manual", uji: POLA_BAR, saran: "pakai <BarProgres> (src/components/common/BarProgres.tsx)" },
  { id: "banner-manual", uji: POLA_BANNER, saran: "pakai <Banner> (src/components/common/Banner.tsx)" },
  { id: "pembungkus-halaman", uji: POLA_PEMBUNGKUS, saran: "pakai <Halaman> (src/components/common/Halaman.tsx)" },
  { id: "kartu-manual", uji: POLA_KARTU, saran: "pakai <Kartu> (src/components/common/Kartu.tsx)" },
  { id: "tombol-manual", uji: POLA_TOMBOL, saran: "pakai <Tombol> atau <TautanTombol> (src/components/common/Tombol.tsx)" },
];

const RE_WARNA = /(?<![\w&])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|\brgba?\(\s*\d/;

function kumpulkan(dir, hasil = []) {
  for (const nama of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, nama.name);
    if (nama.isDirectory()) {
      if (nama.name === "test" || nama.name === "node_modules") continue;
      kumpulkan(p, hasil);
    } else if (nama.name.endsWith(".tsx") && !/\.test\.tsx$/.test(nama.name)) {
      hasil.push(p);
    }
  }
  return hasil;
}

function bukanKomentar(baris) {
  const t = baris.trim();
  return !(t.startsWith("//") || t.startsWith("*") || t.startsWith("/*") || t.startsWith("{/*"));
}

const perbarui = process.argv.includes("--perbarui");
const pelanggaranWarna = [];
const hitungan = {}; // { aturan: { berkas: n } }
for (const a of ATURAN_KELAS) hitungan[a.id] = {};

for (const abs of kumpulkan(dirSrc).sort()) {
  const rel = path.relative(akar, abs).split(path.sep).join("/");
  const baris = fs.readFileSync(abs, "utf8").split("\n");
  const pengecualian = DAFTAR_PENGECUALIAN_WARNA.filter((e) => e.berkas === rel);
  baris.forEach((b, i) => {
    if (!bukanKomentar(b)) return;
    if (RE_WARNA.test(b)) {
      const sah = pengecualian.some((e) => !e.pola || b.includes(e.pola));
      if (!sah) pelanggaranWarna.push(`${rel}:${i + 1}  ${b.trim().slice(0, 100)}`);
    }
    if (KOMPONEN_PEMILIK.has(rel) || rel === "src/shell/pages/KatalogKomponen.tsx") return;
    for (const a of ATURAN_KELAS) {
      if (a.uji(b)) hitungan[a.id][rel] = (hitungan[a.id][rel] || 0) + 1;
    }
  });
}

if (perbarui) {
  const urut = Object.fromEntries(
    Object.entries(hitungan).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).sort(([x], [y]) => x.localeCompare(y)))])
  );
  fs.writeFileSync(berkasBaseline, JSON.stringify(urut, null, 2) + "\n");
  const total = Object.values(urut).reduce((s, v) => s + Object.values(v).reduce((x, y) => x + y, 0), 0);
  console.log(`cek-desain: baseline ditulis (${total} sisa lama).`);
  process.exit(pelanggaranWarna.length ? 1 : 0);
}

const baseline = fs.existsSync(berkasBaseline) ? JSON.parse(fs.readFileSync(berkasBaseline, "utf8")) : {};
const galat = [];
const turun = [];

if (pelanggaranWarna.length) {
  galat.push(
    "Warna ditulis langsung (pakai token; bila memang harus, tambahkan ke DAFTAR_PENGECUALIAN_WARNA dengan alasan):",
    ...pelanggaranWarna.map((p) => "  " + p)
  );
}

for (const a of ATURAN_KELAS) {
  const lama = baseline[a.id] || {};
  const naik = [];
  for (const [berkas, n] of Object.entries(hitungan[a.id])) {
    const batas = lama[berkas] || 0;
    if (n > batas) naik.push(`  ${berkas}: ${n} (batas ${batas})`);
  }
  for (const [berkas, batas] of Object.entries(lama)) {
    if ((hitungan[a.id][berkas] || 0) < batas) turun.push(`${a.id} ${berkas}`);
  }
  if (naik.length) galat.push(`${a.id}: kelas ditulis ulang di luar komponennya, ${a.saran}:`, ...naik);
}

if (galat.length) {
  console.error("cek-desain GAGAL\n" + galat.join("\n"));
  process.exit(1);
}
const sisa = Object.values(hitungan).reduce((s, v) => s + Object.values(v).reduce((x, y) => x + y, 0), 0);
console.log(`cek-desain OK (warna bersih; ${sisa} sisa lama di baseline).`);
if (turun.length) console.log(`Ada ${turun.length} berkas yang sisanya turun; jalankan "node scripts/cek-desain.mjs --perbarui" untuk mengunci.`);
