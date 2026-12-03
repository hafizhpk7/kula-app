import { dalamJamTenang, validasiDaftar, versiSah } from "./validasi";
import { HasilPush, buatJwtVapid, kirimPush, KunciVapid, kunciPublikRaw } from "./vapid";
import { Langganan, Penyimpanan } from "./tipe";

/** Pagar kapasitas (PUSH-OPSI.md bagian 3): pendaftaran baru ditutup di sini sampai ada keputusan baru. */
export const BATAS_LANGGANAN = 300;
export const BATAS_PER_AKUN = 5;
/** Push per pemanggilan Cron: dijaga di bawah batas 50 subrequest dan 10 ms CPU paket gratis. */
export const MAKS_PUSH_PER_RUN = 30;
/** Jadwal yang telat lebih dari ini tidak dikirim lagi. */
export const KEDALUWARSA_MENIT = 12 * 60;
export const MAKS_GAGAL = 5;

export interface Deps {
  penyimpanan: Penyimpanan;
  sekarangMenit: () => number;
  /** Token Firebase ke uid, atau null. */
  verifikasi: (token: string) => Promise<string | null>;
  hmac: (uid: string) => Promise<string>;
  idEndpoint: (endpoint: string) => Promise<string>;
}

export interface Balasan {
  status: number;
  body?: Record<string, unknown>;
}

const T = (status: number, pesan?: string): Balasan => ({ status, body: pesan ? { galat: pesan } : undefined });

/** POST /daftar: ganti seluruh jadwal satu perangkat. Isi hanya endpoint, zona waktu, jam tenang, dan {jenis, kirimPada}. */
export async function daftar(token: string | null, isi: unknown, d: Deps): Promise<Balasan> {
  const uid = token ? await d.verifikasi(token) : null;
  if (!uid) return T(401, "tidak berwenang");
  const v = validasiDaftar(isi, d.sekarangMenit());
  if (!v.ok) return T(400, v.alasan);
  const uidHash = await d.hmac(uid);
  const id = await d.idEndpoint(v.data.endpoint);
  if (!(await d.penyimpanan.adaLangganan(id))) {
    if ((await d.penyimpanan.jumlahPerUid(uidHash)) >= BATAS_PER_AKUN) return T(429, "terlalu banyak perangkat");
    if ((await d.penyimpanan.jumlahLangganan()) >= BATAS_LANGGANAN) return T(503, "pendaftaran baru sedang ditutup");
  }
  await d.penyimpanan.gantiLangganan(
    { id, uid_hash: uidHash, endpoint: v.data.endpoint, tz_menit: v.data.tz, tenang_mulai: v.data.tenang[0], tenang_selesai: v.data.tenang[1], dibuat: d.sekarangMenit(), kabar: v.data.kabar },
    v.data.jadwal
  );
  // Perangkat yang sudah memakai versi yang diumumkan tidak perlu diberi kabar (termasuk yang baru memilih kabar setelah pengumuman).
  if (v.data.kabar && v.data.versiApp) {
    const vk = await d.penyimpanan.versiKabar();
    if (vk && vk === v.data.versiApp) await d.penyimpanan.tandaiKabar(id, vk);
  }
  return { status: 200, body: { ok: true, butir: v.data.jadwal.length } };
}

/** DELETE /daftar: hapus satu perangkat (isi.endpoint) atau semua perangkat akun (tanpa endpoint, isi.semua = true). */
export async function berhenti(token: string | null, isi: unknown, d: Deps): Promise<Balasan> {
  const uid = token ? await d.verifikasi(token) : null;
  if (!uid) return T(401, "tidak berwenang");
  const uidHash = await d.hmac(uid);
  const o = (isi && typeof isi === "object" ? isi : {}) as Record<string, unknown>;
  if (o.semua === true) return { status: 200, body: { ok: true, dihapus: await d.penyimpanan.hapusSemuaUid(uidHash) } };
  if (typeof o.endpoint !== "string" || o.endpoint.length > 600) return T(400, "endpoint tidak sah");
  const dihapus = await d.penyimpanan.hapusLangganan(await d.idEndpoint(o.endpoint), uidHash);
  return { status: 200, body: { ok: true, dihapus: dihapus ? 1 : 0 } };
}

/** Banding string tanpa bocor panjang kecocokan lewat waktu. */
function samaKonstan(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let beda = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) beda |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return beda === 0;
}

export interface DepsKabar {
  penyimpanan: Penyimpanan;
  sekarangMenit: () => number;
  /** Rahasia pemilik. Kosong: pengumuman dinonaktifkan. */
  adminToken?: string;
}

/** POST /kabar: pemilik mengumumkan versi catatan rilis terbaru. Perangkat yang mau kabar menerima satu push per versi, di run Cron berikutnya. */
export async function umumkanKabar(token: string | null, isi: unknown, d: DepsKabar): Promise<Balasan> {
  if (!d.adminToken) return T(503, "pengumuman belum dinyalakan");
  if (!token || !samaKonstan(token, d.adminToken)) return T(401, "tidak berwenang");
  const versi = isi && typeof isi === "object" ? (isi as Record<string, unknown>).versi : undefined;
  if (!versiSah(versi)) return T(400, "versi tidak sah");
  await d.penyimpanan.simpanVersiKabar(versi, d.sekarangMenit());
  return { status: 200, body: { ok: true } };
}

/** GET /kabar: versi terbaru yang diumumkan. Publik dan hanya berisi nomor versi; dipakai service worker untuk menyusun teks. */
export async function bacaKabar(d: Pick<DepsKabar, "penyimpanan">): Promise<Balasan> {
  return { status: 200, body: { versi: await d.penyimpanan.versiKabar() } };
}

export interface RingkasanRun {
  kabar: number;
  terkirim: number;
  hilang: number;
  cobaLagi: number;
  gagal: number;
  ditunda: number;
}

export interface DepsCron {
  penyimpanan: Penyimpanan;
  sekarangMenit: () => number;
  kunci: KunciVapid;
  subjek: string;
  kirim?: typeof kirimPush;
  fetchImpl?: typeof fetch;
}

/**
 * Satu run Cron: kirim satu push (tanpa isi) per langganan yang punya jadwal jatuh tempo dan tidak sedang jam tenang.
 * Satu tanda tangan VAPID per layanan push (asal endpoint). Hasilnya hanya angka; tidak ada endpoint, jenis, atau waktu di log.
 */
export async function jalankanCron(d: DepsCron): Promise<RingkasanRun> {
  const now = d.sekarangMenit();
  const r: RingkasanRun = { kabar: 0, terkirim: 0, hilang: 0, cobaLagi: 0, gagal: 0, ditunda: 0 };
  await d.penyimpanan.buangKedaluwarsa(now - KEDALUWARSA_MENIT);
  const versiKabar = await d.penyimpanan.versiKabar();
  const kandidat = await d.penyimpanan.ambilJatuhTempo(now - KEDALUWARSA_MENIT, now, MAKS_PUSH_PER_RUN);
  const publik = kunciPublikRaw(d.kunci);
  const kirim = d.kirim ?? kirimPush;
  const jwt = new Map<string, string>();
  const dikirim = new Set<string>();
  let jumlahPush = 0;

  /** Kirim satu push tanpa isi. "ditunda" = jam tenang; "rusak" = endpoint tak terbaca (langganan dihapus). */
  const coba = async (l: Langganan): Promise<HasilPush | "ditunda" | "rusak"> => {
    if (dalamJamTenang(now, l.tz_menit, l.tenang_mulai, l.tenang_selesai)) return "ditunda";
    let asal: string;
    try {
      asal = new URL(l.endpoint).origin;
    } catch {
      await d.penyimpanan.hapusLanggananOtomatis(l.id);
      return "rusak";
    }
    let token = jwt.get(asal);
    if (!token) {
      token = await buatJwtVapid(asal, d.subjek, d.kunci, now * 60);
      jwt.set(asal, token);
    }
    jumlahPush++;
    return kirim(l.endpoint, token, publik, { fetchImpl: d.fetchImpl });
  };

  for (const l of kandidat) {
    const hasil = await coba(l);
    if (hasil === "ditunda") r.ditunda++;
    else if (hasil === "rusak") r.hilang++;
    else if (hasil === "terkirim") {
      await d.penyimpanan.selesaiKirim(l.id, now);
      // Perangkat ini sudah menerima satu push; service worker menggabungkan kabar ke teksnya, jadi tidak dikirim lagi.
      if (versiKabar && l.kabar === 1) await d.penyimpanan.tandaiKabar(l.id, versiKabar);
      dikirim.add(l.id);
      r.terkirim++;
    } else if (hasil === "hilang") {
      await d.penyimpanan.hapusLanggananOtomatis(l.id);
      r.hilang++;
    } else {
      await d.penyimpanan.tambahGagal(l.id, MAKS_GAGAL);
      if (hasil === "coba-lagi") r.cobaLagi++;
      else r.gagal++;
    }
  }

  // Kabar fitur baru memakai sisa jatah push run ini; pengingat selalu lebih dulu.
  if (versiKabar) {
    const tertunda = await d.penyimpanan.ambilKabarTertunda(versiKabar, BATAS_LANGGANAN);
    for (const l of tertunda) {
      if (jumlahPush >= MAKS_PUSH_PER_RUN) break;
      if (dikirim.has(l.id)) continue;
      const hasil = await coba(l);
      if (hasil === "ditunda") r.ditunda++;
      else if (hasil === "rusak") r.hilang++;
      else if (hasil === "terkirim") {
        await d.penyimpanan.tandaiKabar(l.id, versiKabar);
        r.kabar++;
      } else if (hasil === "hilang") {
        await d.penyimpanan.hapusLanggananOtomatis(l.id);
        r.hilang++;
      } else {
        await d.penyimpanan.tambahGagal(l.id, MAKS_GAGAL);
        if (hasil === "coba-lagi") r.cobaLagi++;
        else r.gagal++;
      }
    }
  }
  return r;
}
