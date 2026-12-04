import { PermintaanDaftar, SEMUA_JENIS } from "./tipe";

/** Layanan push yang dikenal. Worker hanya mau mengirim ke host ini (mencegah Worker dipakai menembak alamat sembarang). */
const HOST_PUSH = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^[a-z0-9.-]*\.push\.services\.mozilla\.com$/, /^[a-z0-9.-]*\.push\.apple\.com$/, /^[a-z0-9.-]*\.notify\.windows\.com$/];

export const MAKS_JADWAL = 200;
export const MAKS_ENDPOINT = 600;
export const HORIZON_HARI = 45;

export function endpointSah(e: unknown): e is string {
  if (typeof e !== "string" || e.length > MAKS_ENDPOINT) return false;
  try {
    const u = new URL(e);
    return u.protocol === "https:" && !u.username && !u.password && !u.port && HOST_PUSH.some((p) => p.test(u.hostname));
  } catch {
    return false;
  }
}

const bulat = (x: unknown, min: number, max: number): x is number => typeof x === "number" && Number.isInteger(x) && x >= min && x <= max;

/** Periksa isi pendaftaran. Mengembalikan alasan singkat bila tidak sah (tanpa memuat nilainya). */
export function validasiDaftar(b: unknown, sekarangMenit: number): { ok: true; data: PermintaanDaftar } | { ok: false; alasan: string } {
  if (!b || typeof b !== "object") return { ok: false, alasan: "isi tidak sah" };
  const o = b as Record<string, unknown>;
  if (!endpointSah(o.endpoint)) return { ok: false, alasan: "endpoint tidak sah" };
  if (!bulat(o.tz, -840, 840)) return { ok: false, alasan: "tz tidak sah" };
  if (!Array.isArray(o.tenang) || o.tenang.length !== 2 || !bulat(o.tenang[0], 0, 1439) || !bulat(o.tenang[1], 0, 1439)) return { ok: false, alasan: "jam tenang tidak sah" };
  if (!Array.isArray(o.jadwal) || o.jadwal.length > MAKS_JADWAL) return { ok: false, alasan: "jadwal tidak sah" };
  const awal = sekarangMenit - 24 * 60;
  const akhir = sekarangMenit + HORIZON_HARI * 24 * 60;
  const lihat = new Set<string>();
  const jadwal: PermintaanDaftar["jadwal"] = [];
  for (const j of o.jadwal) {
    if (!j || typeof j !== "object") return { ok: false, alasan: "jadwal tidak sah" };
    const { jenis, kirimPada } = j as Record<string, unknown>;
    if (!SEMUA_JENIS.includes(jenis as never) || !bulat(kirimPada, awal, akhir)) return { ok: false, alasan: "butir jadwal tidak sah" };
    const k = `${jenis}|${kirimPada}`;
    if (lihat.has(k)) continue;
    lihat.add(k);
    jadwal.push({ jenis: jenis as PermintaanDaftar["jadwal"][number]["jenis"], kirimPada: kirimPada as number });
  }
  if (o.kabar !== undefined && typeof o.kabar !== "boolean") return { ok: false, alasan: "kabar tidak sah" };
  if (o.versiApp !== undefined && o.versiApp !== null && !versiSah(o.versiApp)) return { ok: false, alasan: "versi tidak sah" };
  return { ok: true, data: { endpoint: o.endpoint, tz: o.tz as number, tenang: [o.tenang[0] as number, o.tenang[1] as number], jadwal, kabar: o.kabar === true, versiApp: (o.versiApp as string | null | undefined) ?? null } };
}

/** Apakah waktu setempat jatuh di jam tenang. mulai > selesai berarti melewati tengah malam. */
export function dalamJamTenang(nowMenit: number, tz: number, mulai: number, selesai: number): boolean {
  const t = (((nowMenit + tz) % 1440) + 1440) % 1440;
  if (mulai === selesai) return false;
  return mulai < selesai ? t >= mulai && t < selesai : t >= mulai || t < selesai;
}

/** Versi catatan rilis: huruf, angka, titik, garis; paling panjang 20. Dipakai sebagai penanda, bukan isi. */
export const versiSah = (v: unknown): v is string => typeof v === "string" && /^[0-9A-Za-z._-]{1,20}$/.test(v);
