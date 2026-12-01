import { FinanceConfig, LedgerEntry } from "../types";
import { resolveCategoryName } from "./categories";
import { budgetStatus, BudgetStatusResult, summarizeMonth } from "./calculations";
import { addMonths, monthKeyOf, monthLabel, shortMonthLabel } from "./dates";

/** Laporan dan tren (K6). Fungsi murni di atas entri buku besar (transaksi manual + biaya vaksin); tanpa penyimpanan atau jaringan. */

const persen = (a: number, b: number): number | null => (b === 0 ? null : Math.round(((a - b) / b) * 100));

export interface BarisKategori {
  categoryId: string;
  nama: string;
  total: number;
  /** Bagian dari total pengeluaran periode, 0-100 (bulat). */
  bagian: number;
  /** Total periode pembanding (bulan lalu), untuk laporan bulanan. */
  sebelumnya: number;
  /** total - sebelumnya (rupiah). */
  selisih: number;
  /** Persen perubahan; null bila periode pembanding 0 (kategori baru). */
  persenSelisih: number | null;
  anggaran?: number;
  statusAnggaran?: BudgetStatusResult;
}

export interface LaporanBulanan {
  bulan: string;
  masuk: number;
  keluar: number;
  selisih: number;
  keluarSebelumnya: number;
  masukSebelumnya: number;
  persenKeluar: number | null;
  persenMasuk: number | null;
  kategori: BarisKategori[];
  /** Kategori dengan kenaikan rupiah terbesar dibanding bulan lalu (selisih > 0), atau null. */
  terbesarNaik: BarisKategori | null;
  totalAnggaran: number;
  /** Pengeluaran pada kategori yang punya anggaran. */
  terpakaiAnggaran: number;
  adaTransaksi: boolean;
}

export function laporanBulanan(entries: LedgerEntry[], config: FinanceConfig, bulan: string): LaporanBulanan {
  const ini = summarizeMonth(entries, bulan);
  const lalu = summarizeMonth(entries, addMonths(bulan, -1));
  const sebelum = new Map(lalu.expenseByCategory.map((x) => [x.categoryId, x.total]));
  const anggaran = config.budgets || {};

  // Kategori yang punya anggaran tetap tampil walau belum ada pengeluaran bulan ini
  const ids = new Set<string>([...ini.expenseByCategory.map((x) => x.categoryId), ...Object.keys(anggaran).filter((id) => anggaran[id] > 0)]);
  const total = new Map(ini.expenseByCategory.map((x) => [x.categoryId, x.total]));

  const kategori: BarisKategori[] = [...ids].map((categoryId) => {
    const t = total.get(categoryId) ?? 0;
    const s = sebelum.get(categoryId) ?? 0;
    const b = anggaran[categoryId];
    const baris: BarisKategori = {
      categoryId,
      nama: resolveCategoryName(config, categoryId),
      total: t,
      bagian: ini.expense > 0 ? Math.round((t / ini.expense) * 100) : 0,
      sebelumnya: s,
      selisih: t - s,
      persenSelisih: persen(t, s)
    };
    if (typeof b === "number" && b > 0) {
      baris.anggaran = b;
      baris.statusAnggaran = budgetStatus(t, b);
    }
    return baris;
  });
  kategori.sort((a, b) => b.total - a.total || a.nama.localeCompare(b.nama));

  const naik = kategori.filter((k) => k.selisih > 0).sort((a, b) => b.selisih - a.selisih || a.nama.localeCompare(b.nama))[0] ?? null;
  const diAnggaran = kategori.filter((k) => k.anggaran !== undefined);

  return {
    bulan,
    masuk: ini.income,
    keluar: ini.expense,
    selisih: ini.net,
    keluarSebelumnya: lalu.expense,
    masukSebelumnya: lalu.income,
    persenKeluar: persen(ini.expense, lalu.expense),
    persenMasuk: persen(ini.income, lalu.income),
    kategori,
    terbesarNaik: naik,
    totalAnggaran: diAnggaran.reduce((a, k) => a + (k.anggaran ?? 0), 0),
    terpakaiAnggaran: diAnggaran.reduce((a, k) => a + k.total, 0),
    adaTransaksi: ini.count > 0
  };
}

export interface TitikTren {
  bulan: string;
  label: string;
  masuk: number;
  keluar: number;
  selisih: number;
}

/** n bulan berakhir di `akhir` (termasuk), terlama dulu. */
export function trenBulanan(entries: LedgerEntry[], akhir: string, n = 12): TitikTren[] {
  const hasil: TitikTren[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const bulan = addMonths(akhir, -i);
    const s = summarizeMonth(entries, bulan);
    hasil.push({ bulan, label: shortMonthLabel(bulan), masuk: s.income, keluar: s.expense, selisih: s.net });
  }
  return hasil;
}

export interface SeriKategori {
  /** Id kategori, atau "lainnya" untuk gabungan sisanya. */
  id: string;
  nama: string;
  nilai: number[];
  total: number;
  /** Kenaikan rupiah bulan terakhir dibanding bulan sebelumnya. */
  naikTerakhir: number;
}

export const ID_LAINNYA = "lainnya-gabungan";

/** Tren pengeluaran per kategori: `atas` kategori terbesar (total periode) + satu seri "Lainnya". Nilai per bulan, terlama dulu. */
export function trenKategori(entries: LedgerEntry[], config: FinanceConfig, akhir: string, n = 12, atas = 5): { bulan: string[]; seri: SeriKategori[] } {
  const bulan = Array.from({ length: n }, (_, i) => addMonths(akhir, -(n - 1 - i)));
  const peta = new Map<string, number[]>();
  bulan.forEach((b, i) => {
    for (const k of summarizeMonth(entries, b).expenseByCategory) {
      const arr = peta.get(k.categoryId) ?? new Array(n).fill(0);
      arr[i] += k.total;
      peta.set(k.categoryId, arr);
    }
  });
  const jumlah = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const urut = [...peta.entries()].sort((a, b) => jumlah(b[1]) - jumlah(a[1]) || a[0].localeCompare(b[0]));
  const seri: SeriKategori[] = urut.slice(0, atas).map(([id, nilai]) => ({ id, nama: resolveCategoryName(config, id), nilai, total: jumlah(nilai), naikTerakhir: nilai[n - 1] - nilai[n - 2] }));
  const sisa = urut.slice(atas);
  if (sisa.length > 0) {
    const nilai = new Array(n).fill(0).map((_, i) => sisa.reduce((a, [, v]) => a + v[i], 0));
    seri.push({ id: ID_LAINNYA, nama: "Lainnya", nilai, total: jumlah(nilai), naikTerakhir: nilai[n - 1] - nilai[n - 2] });
  }
  return { bulan, seri };
}

export interface LaporanTahunan {
  tahun: number;
  bulan: TitikTren[];
  masuk: number;
  keluar: number;
  selisih: number;
  /** Jumlah bulan yang dihitung: 12 untuk tahun lalu, sampai bulan berjalan untuk tahun ini. */
  bulanBerjalan: number;
  rataKeluar: number;
  bulanKeluarTerbesar: TitikTren | null;
  kategori: BarisKategori[];
  totalAnggaran: number;
  terpakaiAnggaran: number;
  adaTransaksi: boolean;
}

/** Laporan satu tahun kalender. Anggaran bulanan dikalikan jumlah bulan berjalan. `bulanIni` = kunci bulan berjalan (yyyy-MM). */
export function laporanTahunan(entries: LedgerEntry[], config: FinanceConfig, tahun: number, bulanIni: string): LaporanTahunan {
  const bulan: TitikTren[] = [];
  for (let m = 1; m <= 12; m++) {
    const kunci = `${String(tahun).padStart(4, "0")}-${String(m).padStart(2, "0")}`;
    const s = summarizeMonth(entries, kunci);
    bulan.push({ bulan: kunci, label: shortMonthLabel(kunci), masuk: s.income, keluar: s.expense, selisih: s.net });
  }
  const [tahunIni, mIni] = bulanIni.split("-").map(Number);
  const bulanBerjalan = tahun < tahunIni ? 12 : tahun === tahunIni ? mIni : 0;
  const masuk = bulan.reduce((a, b) => a + b.masuk, 0);
  const keluar = bulan.reduce((a, b) => a + b.keluar, 0);

  const totalKat = new Map<string, number>();
  for (const e of entries || []) {
    if (e.type === "expense" && monthKeyOf(e.date).startsWith(`${String(tahun).padStart(4, "0")}-`)) totalKat.set(e.categoryId, (totalKat.get(e.categoryId) ?? 0) + e.amount);
  }
  const anggaran = config.budgets || {};
  const ids = new Set<string>([...totalKat.keys(), ...Object.keys(anggaran).filter((id) => anggaran[id] > 0 && bulanBerjalan > 0)]);
  const kategori: BarisKategori[] = [...ids].map((categoryId) => {
    const t = totalKat.get(categoryId) ?? 0;
    const baris: BarisKategori = { categoryId, nama: resolveCategoryName(config, categoryId), total: t, bagian: keluar > 0 ? Math.round((t / keluar) * 100) : 0, sebelumnya: 0, selisih: 0, persenSelisih: null };
    const b = anggaran[categoryId];
    if (typeof b === "number" && b > 0 && bulanBerjalan > 0) {
      baris.anggaran = b * bulanBerjalan;
      baris.statusAnggaran = budgetStatus(t, b * bulanBerjalan);
    }
    return baris;
  });
  kategori.sort((a, b) => b.total - a.total || a.nama.localeCompare(b.nama));
  const diAnggaran = kategori.filter((k) => k.anggaran !== undefined);
  const terbesar = bulan.filter((b) => b.keluar > 0).sort((a, b) => b.keluar - a.keluar || a.bulan.localeCompare(b.bulan))[0] ?? null;

  return {
    tahun,
    bulan,
    masuk,
    keluar,
    selisih: masuk - keluar,
    bulanBerjalan,
    rataKeluar: bulanBerjalan > 0 ? Math.round(keluar / bulanBerjalan) : 0,
    bulanKeluarTerbesar: terbesar,
    kategori,
    totalAnggaran: diAnggaran.reduce((a, k) => a + (k.anggaran ?? 0), 0),
    terpakaiAnggaran: diAnggaran.reduce((a, k) => a + k.total, 0),
    adaTransaksi: masuk > 0 || keluar > 0
  };
}

/** Kalimat ringkas untuk alternatif teks grafik dan laporan. rupiah: pemformat. */
export function ringkasanBulanan(l: LaporanBulanan, rupiah: (n: number) => string): string[] {
  const k: string[] = [];
  if (!l.adaTransaksi) return [`Belum ada transaksi di ${monthLabel(l.bulan)}.`];
  k.push(`${monthLabel(l.bulan)}: pemasukan ${rupiah(l.masuk)}, pengeluaran ${rupiah(l.keluar)}, selisih ${l.selisih < 0 ? "minus " : ""}${rupiah(Math.abs(l.selisih))}.`);
  if (l.persenKeluar !== null) k.push(`Pengeluaran ${l.persenKeluar === 0 ? "sama dengan" : l.persenKeluar > 0 ? `naik ${l.persenKeluar}% dari` : `turun ${Math.abs(l.persenKeluar)}% dari`} bulan lalu.`);
  if (l.terbesarNaik) k.push(`Kenaikan terbesar: ${l.terbesarNaik.nama}, naik ${rupiah(l.terbesarNaik.selisih)}${l.terbesarNaik.persenSelisih !== null ? ` (${l.terbesarNaik.persenSelisih}%)` : " (baru bulan ini)"}.`);
  return k;
}
