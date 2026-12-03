/**
 * Penanda tur per perangkat, di localStorage. Satu-satunya data yang ditulis tur.
 * Semua akses dibungkus try/catch: penyimpanan bisa diblokir (jendela pribadi, data situs dihapus).
 */
export type IdTur = "bayi" | "keuangan";
export type StatusTur = "selesai" | "lewati";

const kunci = (id: IdTur) => `kula_tur_v1_${id}`;

export function bacaStatusTur(id: IdTur): StatusTur | null {
  try {
    const v = localStorage.getItem(kunci(id));
    return v === "selesai" || v === "lewati" ? v : null;
  } catch {
    return null;
  }
}

export function simpanStatusTur(id: IdTur, status: StatusTur): void {
  try {
    localStorage.setItem(kunci(id), status);
  } catch {
    /* tanpa penyimpanan, ajakan muncul lagi di kunjungan berikutnya */
  }
}
