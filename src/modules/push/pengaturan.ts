export type JenisPush = "imunisasi" | "kpsp" | "tagihan";
export const SEMUA_JENIS_PUSH: JenisPush[] = ["imunisasi", "kpsp", "tagihan"];
export const NAMA_JENIS: Record<JenisPush, string> = { imunisasi: "Imunisasi", kpsp: "Skrining KPSP", tagihan: "Tagihan" };

export interface PengaturanPush {
  /** Pengguna sudah mengaktifkan di perangkat ini (bukan sekadar izin browser). */
  aktif: boolean;
  jenis: Record<JenisPush, boolean>;
  /** Menit sejak tengah malam setempat. */
  jamPengingat: number;
  tenangMulai: number;
  tenangSelesai: number;
  /** Mau menerima satu notifikasi tiap ada fitur baru. Bawaan mati. */
  kabarFiturBaru: boolean;
}

export const PENGATURAN_PUSH_AWAL: PengaturanPush = {
  aktif: false,
  jenis: { imunisasi: true, kpsp: true, tagihan: true },
  jamPengingat: 8 * 60,
  tenangMulai: 21 * 60,
  tenangSelesai: 6 * 60,
  kabarFiturBaru: false
};

export const KUNCI_PENGATURAN_PUSH = "kula-push-pengaturan";

const menit = (x: unknown, awal: number) => (typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= 1439 ? x : awal);

export function bacaPengaturanPush(): PengaturanPush {
  try {
    const p = JSON.parse(localStorage.getItem(KUNCI_PENGATURAN_PUSH) ?? "null");
    if (!p || typeof p !== "object") return PENGATURAN_PUSH_AWAL;
    return {
      aktif: p.aktif === true,
      jenis: { imunisasi: p.jenis?.imunisasi !== false, kpsp: p.jenis?.kpsp !== false, tagihan: p.jenis?.tagihan !== false },
      jamPengingat: menit(p.jamPengingat, PENGATURAN_PUSH_AWAL.jamPengingat),
      tenangMulai: menit(p.tenangMulai, PENGATURAN_PUSH_AWAL.tenangMulai),
      tenangSelesai: menit(p.tenangSelesai, PENGATURAN_PUSH_AWAL.tenangSelesai),
      kabarFiturBaru: p.kabarFiturBaru === true
    };
  } catch {
    return PENGATURAN_PUSH_AWAL;
  }
}

export function simpanPengaturanPush(p: PengaturanPush): void {
  try {
    localStorage.setItem(KUNCI_PENGATURAN_PUSH, JSON.stringify(p));
  } catch {
    // Tanpa penyimpanan: pengaturan berlaku selama layar terbuka
  }
}
