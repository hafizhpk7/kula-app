// Sekali pakai: ganti email satu akun Firebase Auth (dan field email di profilnya) ke domain baru.
//   node scripts/migrasi-email-akun.mjs             -> simulasi, tidak mengubah apa pun
//   node scripts/migrasi-email-akun.mjs --apply     -> jalankan
// Dijalankan oleh pemilik proyek dengan login Firebase CLI miliknya (token di ~/.config/configstore).
// Tidak ada dependensi baru dan tidak ada rahasia di repo. Bila token kedaluwarsa, jalankan dulu:
//   npx firebase-tools projects:list
import { readFileSync } from "node:fs";
import { homedir } from "node:os";

const PROYEK = "enhanced-airline-rghtt";
const DB = "ai-studio-growbang-b67e938a-b51b-499d-a35e-3b45d002df97";
const UID = "wYuQdj3fe8UUgbqft2pdaF4lJwC2";
const LAMA = "kelpuci@growbang.app";
const BARU = "kelpuci@kula.app";
const terapkan = process.argv.includes("--apply");

const tok = JSON.parse(readFileSync(`${homedir()}/.config/configstore/firebase-tools.json`, "utf8")).tokens;
if (!tok?.access_token || (tok.expires_at ?? 0) < Date.now() + 60_000) {
  console.error("Token Firebase CLI kedaluwarsa. Jalankan: npx firebase-tools projects:list, lalu ulangi.");
  process.exit(1);
}
const h = { Authorization: `Bearer ${tok.access_token}`, "Content-Type": "application/json", "x-goog-user-project": PROYEK };
const api = async (url, init = {}) => {
  const r = await fetch(url, { ...init, headers: h });
  const t = await r.text();
  if (!r.ok) throw Object.assign(new Error(`${r.status} ${url.split("?")[0]}: ${t.slice(0, 300)}`), { status: r.status });
  return t ? JSON.parse(t) : {};
};
const auth = `https://identitytoolkit.googleapis.com/v1/projects/${PROYEK}/accounts`;
const doc = `https://firestore.googleapis.com/v1/projects/${PROYEK}/databases/${DB}/documents/users/${UID}`;
const cari = (body) => api(`${auth}:lookup`, { method: "POST", body: JSON.stringify(body) });

const u = (await cari({ localId: [UID] })).users?.[0];
if (!u) throw new Error("UID tidak ditemukan");
if (u.email === BARU) { console.log("Sudah memakai email baru. Tidak ada yang dilakukan."); process.exit(0); }
if (u.email !== LAMA) throw new Error(`Email sekarang ${u.email}, bukan ${LAMA}. Berhenti.`);
if ((await cari({ email: [BARU] })).users?.length) throw new Error(`${BARU} sudah dipakai akun lain. Berhenti.`);

let profil = null;
try { profil = await api(doc); } catch (e) { if (e.status !== 404) throw e; }
console.log(`Akun: ${LAMA} -> ${BARU}`);
console.log(`Profil Firestore users/${UID}: ${profil ? `ada (email ${profil.fields?.email?.stringValue})` : "tidak ada"}`);
if (!terapkan) { console.log("Simulasi selesai. Tambah --apply untuk menjalankan."); process.exit(0); }

await api(`${auth}:update`, { method: "POST", body: JSON.stringify({ localId: UID, email: BARU, emailVerified: false }) });
console.log("Auth: email diganti.");
if (profil) {
  await api(`${doc}?updateMask.fieldPaths=email`, { method: "PATCH", body: JSON.stringify({ fields: { email: { stringValue: BARU } } }) });
  console.log("Firestore: field email diganti.");
}
console.log("Selesai. Kata sandi tidak berubah; login memakai username yang sama.");
