import { dalamJamTenang, validasiDaftar } from "./validasi";
import { HasilPush, buatJwtVapid, kirimPush, KunciVapid, kunciPublikRaw } from "./vapid";
import { Penyimpanan } from "./tipe";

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
    { id, uid_hash: uidHash, endpoint: v.data.endpoint, tz_menit: v.data.tz, tenang_mulai: v.data.tenang[0], tenang_selesai: v.data.tenang[1], dibuat: d.sekarangMenit() },
    v.data.jadwal
  );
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

export interface RingkasanRun {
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
  const r: RingkasanRun = { terkirim: 0, hilang: 0, cobaLagi: 0, gagal: 0, ditunda: 0 };
  await d.penyimpanan.buangKedaluwarsa(now - KEDALUWARSA_MENIT);
  const kandidat = await d.penyimpanan.ambilJatuhTempo(now - KEDALUWARSA_MENIT, now, MAKS_PUSH_PER_RUN);
  const publik = kunciPublikRaw(d.kunci);
  const kirim = d.kirim ?? kirimPush;
  const jwt = new Map<string, string>();
  for (const l of kandidat) {
    if (dalamJamTenang(now, l.tz_menit, l.tenang_mulai, l.tenang_selesai)) {
      r.ditunda++;
      continue;
    }
    let asal: string;
    try {
      asal = new URL(l.endpoint).origin;
    } catch {
      await d.penyimpanan.hapusLanggananOtomatis(l.id);
      r.hilang++;
      continue;
    }
    let token = jwt.get(asal);
    if (!token) {
      token = await buatJwtVapid(asal, d.subjek, d.kunci, now * 60);
      jwt.set(asal, token);
    }
    const hasil: HasilPush = await kirim(l.endpoint, token, publik, { fetchImpl: d.fetchImpl });
    if (hasil === "terkirim") {
      await d.penyimpanan.selesaiKirim(l.id, now);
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
  return r;
}
