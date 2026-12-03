import { JenisPush, PengaturanPush } from "./pengaturan";

/** Berapa hari sebelum tanggal pengingat dikirim. PUSH-OPSI.md bagian 2. */
export const SELISIH_HARI: Record<JenisPush, number[]> = { imunisasi: [7, 1], kpsp: [7, 1], tagihan: [3, 0] };
export const HORIZON_MENIT = 45 * 24 * 60;
export const MAKS_BUTIR = 200;

export interface ButirJadwal {
  jenis: JenisPush;
  /** Menit epoch UTC. */
  kirimPada: number;
}

export interface MasukanJadwal {
  /** Keluaran untukPush(): hanya jenis dan tanggal. */
  pengingat: { jenis: JenisPush; tanggal: string }[];
  pengaturan: PengaturanPush;
  sekarang: Date;
  /** Menit setempat di sebelah timur UTC (WIB = 420). */
  tzMenit: number;
}

function hariKeMenitUtc(tanggal: string, tzMenit: number, jamMenit: number, selisihHari: number): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tanggal);
  if (!m) return null;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) - selisihHari);
  if (Number.isNaN(t)) return null;
  return Math.floor(t / 60000) + jamMenit - tzMenit;
}

/** Jadwal kirim untuk dikirim ke Worker: hanya yang akan datang (dalam 45 hari), per jenis yang diaktifkan, tanpa duplikat. */
export function bangunJadwal({ pengingat, pengaturan, sekarang, tzMenit }: MasukanJadwal): ButirJadwal[] {
  const now = Math.floor(sekarang.getTime() / 60000);
  const lihat = new Set<string>();
  const hasil: ButirJadwal[] = [];
  for (const p of pengingat) {
    if (!pengaturan.jenis[p.jenis]) continue;
    for (const s of SELISIH_HARI[p.jenis] ?? []) {
      const k = hariKeMenitUtc(p.tanggal, tzMenit, pengaturan.jamPengingat, s);
      if (k === null || k <= now || k > now + HORIZON_MENIT) continue;
      const kunci = `${p.jenis}|${k}`;
      if (lihat.has(kunci)) continue;
      lihat.add(kunci);
      hasil.push({ jenis: p.jenis, kirimPada: k });
    }
  }
  return hasil.sort((a, b) => a.kirimPada - b.kirimPada || a.jenis.localeCompare(b.jenis)).slice(0, MAKS_BUTIR);
}

/** Sidik jari jadwal + setelan, untuk menyinkronkan hanya bila berubah (hemat tulis D1). Bukan keamanan. */
export function sidikJadwal(j: ButirJadwal[], p: PengaturanPush, tzMenit: number, versiApp = ""): string {
  const s = JSON.stringify([j, p.tenangMulai, p.tenangSelesai, tzMenit, p.kabarFiturBaru, p.kabarFiturBaru ? versiApp : ""]);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return String(h >>> 0);
}
