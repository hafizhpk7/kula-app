/** Versi catatan rilis yang terakhir dilihat, per perangkat. Akses dibungkus try/catch. */
const KUNCI = "kula_rilis_dilihat_v1";

export function bacaVersiDilihat(): string | null {
  try {
    return localStorage.getItem(KUNCI);
  } catch {
    return null;
  }
}

export function simpanVersiDilihat(versi: string): void {
  try {
    localStorage.setItem(KUNCI, versi);
  } catch {
    /* tanpa penyimpanan, lembar muncul lagi di kunjungan berikutnya */
  }
}
