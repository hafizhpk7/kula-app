import { JenisPush } from "./pengaturan";

/**
 * Pengingat dari tiap modul ("bayi", "keuangan"), disimpan lokal sebagai {jenis, tanggal} saja (keluaran untukPush: tanpa nama, nominal, atau id).
 * Modul menerbitkan hasil hitungnya di sini; PushSync menggabungkan semuanya. Tidak pernah meninggalkan perangkat selain lewat sinkron push.
 */
export type SumberPengingat = "bayi" | "keuangan";
export interface EntriPengingat {
  jenis: JenisPush;
  tanggal: string;
}

const kunci = (s: SumberPengingat) => `kula-pengingat-${s}`;
export const EVENT_PENGINGAT = "kula-pengingat-berubah";

export function terbitkanPengingat(sumber: SumberPengingat, entri: EntriPengingat[]): void {
  try {
    const baru = JSON.stringify(entri);
    if (localStorage.getItem(kunci(sumber)) === baru) return;
    localStorage.setItem(kunci(sumber), baru);
    window.dispatchEvent(new Event(EVENT_PENGINGAT));
  } catch {
    // Tanpa penyimpanan: push untuk sumber ini tidak ikut
  }
}

const JENIS = new Set<string>(["imunisasi", "kpsp", "tagihan"]);

export function bacaSemuaPengingat(): EntriPengingat[] {
  const hasil: EntriPengingat[] = [];
  for (const s of ["bayi", "keuangan"] as SumberPengingat[]) {
    try {
      const a = JSON.parse(localStorage.getItem(kunci(s)) ?? "[]");
      if (!Array.isArray(a)) continue;
      for (const e of a) if (e && JENIS.has(e.jenis) && typeof e.tanggal === "string" && /^\d{4}-\d{2}-\d{2}$/.test(e.tanggal)) hasil.push({ jenis: e.jenis, tanggal: e.tanggal });
    } catch {
      // abaikan sumber rusak
    }
  }
  return hasil;
}

export function hapusSemuaPengingat(): void {
  try {
    localStorage.removeItem(kunci("bayi"));
    localStorage.removeItem(kunci("keuangan"));
  } catch {
    // tidak ada yang dihapus
  }
}
