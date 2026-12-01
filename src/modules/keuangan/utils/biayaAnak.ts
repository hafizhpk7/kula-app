import { FinanceConfig, LedgerEntry } from "../types";
import { resolveCategoryName } from "./categories";
import { addMonths, monthKeyOf } from "./dates";

/** Biaya per anak (K7). Fungsi murni di atas buku besar (transaksi berlabel `anakId` + biaya vaksin per `profileId`). Hanya id anak; nama dari profil. */

/** Sama dengan `isValidId` di firestore.rules: 1..128 karakter [a-zA-Z0-9_-:]. */
export const anakIdSah = (x: unknown): x is string => typeof x === "string" && /^[a-zA-Z0-9_\-:]{1,128}$/.test(x);

/** Kategori pengeluaran yang lazimnya untuk anak; transaksi di sini tanpa label diingatkan ("Belum dilabeli"). */
export const KATEGORI_ANAK = ["kesehatan-anak", "keperluan-anak"];

export const NAMA_ANAK_HILANG = "Anak yang sudah dihapus";

export interface ProfilAnak {
  id: string;
  nama: string;
}

export interface BarisKategoriAnak {
  categoryId: string;
  nama: string;
  total: number;
}

export interface BiayaSatuAnak {
  anakId: string;
  nama: string;
  /** false bila id tidak ada lagi di profil (anak dihapus). */
  dikenal: boolean;
  total: number;
  /** Bagian dari transaksi berlabel. */
  transaksi: number;
  /** Bagian dari biaya vaksin yang dicatat di modul Bayi. */
  vaksin: number;
  jumlahTransaksi: number;
  kategori: BarisKategoriAnak[];
  sebelumnya: number;
  /** Persen perubahan dibanding bulan lalu; null bila bulan lalu 0. */
  persenSelisih: number | null;
}

export interface LaporanBiayaAnak {
  bulan: string;
  anak: BiayaSatuAnak[];
  totalBerlabel: number;
  /** Pengeluaran kategori anak tanpa label anak. */
  belumDilabeli: { total: number; jumlah: number };
  /** Total seluruh pengeluaran kategori anak tanpa memandang label (untuk konteks). */
  tren: { bulan: string[]; seri: { anakId: string; nama: string; nilai: number[] }[] };
  adaData: boolean;
}

const persen = (a: number, b: number): number | null => (b === 0 ? null : Math.round(((a - b) / b) * 100));

function anakDariEntri(e: LedgerEntry): string | null {
  if (e.type !== "expense") return null;
  if (e.source === "vaccine") return anakIdSah(e.profileId) ? e.profileId : null;
  return anakIdSah((e as { anakId?: string }).anakId) ? (e as { anakId?: string }).anakId! : null;
}

function agregat(entries: LedgerEntry[], bulan: string) {
  const peta = new Map<string, { transaksi: number; vaksin: number; jumlah: number; kat: Map<string, number> }>();
  let belumTotal = 0;
  let belumJumlah = 0;
  for (const e of entries || []) {
    if (e.type !== "expense" || monthKeyOf(e.date) !== bulan) continue;
    const id = anakDariEntri(e);
    if (id) {
      const a = peta.get(id) ?? { transaksi: 0, vaksin: 0, jumlah: 0, kat: new Map<string, number>() };
      if (e.source === "vaccine") a.vaksin += e.amount;
      else a.transaksi += e.amount;
      a.jumlah += 1;
      a.kat.set(e.categoryId, (a.kat.get(e.categoryId) ?? 0) + e.amount);
      peta.set(id, a);
    } else if (e.source !== "vaccine" && KATEGORI_ANAK.includes(e.categoryId)) {
      belumTotal += e.amount;
      belumJumlah += 1;
    }
  }
  return { peta, belumTotal, belumJumlah };
}

/** Laporan biaya per anak untuk satu bulan, dengan tren `nTren` bulan terakhir (termasuk bulan itu). Anak tampil walau belum ada biaya bulan ini (total 0). */
export function laporanBiayaAnak(entries: LedgerEntry[], profil: ProfilAnak[], config: FinanceConfig, bulan: string, nTren = 6): LaporanBiayaAnak {
  const ini = agregat(entries, bulan);
  const lalu = agregat(entries, addMonths(bulan, -1));
  const nama = new Map(profil.map((p) => [p.id, p.nama]));

  const ids = new Set<string>([...profil.map((p) => p.id), ...ini.peta.keys()]);
  const total = (m: ReturnType<typeof agregat>, id: string) => {
    const a = m.peta.get(id);
    return a ? a.transaksi + a.vaksin : 0;
  };

  const anak: BiayaSatuAnak[] = [...ids].map((anakId) => {
    const a = ini.peta.get(anakId);
    const t = a ? a.transaksi + a.vaksin : 0;
    const s = total(lalu, anakId);
    return {
      anakId,
      nama: nama.get(anakId) ?? NAMA_ANAK_HILANG,
      dikenal: nama.has(anakId),
      total: t,
      transaksi: a?.transaksi ?? 0,
      vaksin: a?.vaksin ?? 0,
      jumlahTransaksi: a?.jumlah ?? 0,
      kategori: [...(a?.kat ?? new Map<string, number>()).entries()]
        .map(([categoryId, tot]) => ({ categoryId, nama: resolveCategoryName(config, categoryId), total: tot }))
        .sort((x, y) => y.total - x.total || x.nama.localeCompare(y.nama)),
      sebelumnya: s,
      persenSelisih: persen(t, s)
    };
  });
  anak.sort((x, y) => y.total - x.total || x.nama.localeCompare(y.nama));

  const bulanTren = Array.from({ length: nTren }, (_, i) => addMonths(bulan, -(nTren - 1 - i)));
  const perBulan = bulanTren.map((b) => agregat(entries, b));
  const seri = anak
    .filter((a) => perBulan.some((m) => total(m, a.anakId) > 0))
    .map((a) => ({ anakId: a.anakId, nama: a.nama, nilai: perBulan.map((m) => total(m, a.anakId)) }));

  return {
    bulan,
    anak,
    totalBerlabel: anak.reduce((x, a) => x + a.total, 0),
    belumDilabeli: { total: ini.belumTotal, jumlah: ini.belumJumlah },
    tren: { bulan: bulanTren, seri },
    adaData: anak.some((a) => a.total > 0) || ini.belumJumlah > 0
  };
}
