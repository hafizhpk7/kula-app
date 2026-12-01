import * as XLSX from "xlsx";
import { FinanceConfig, LedgerEntry } from "../types";
import { resolveCategoryName } from "./categories";
import { monthKeyOf } from "./dates";
import { summarizeMonth } from "./calculations";
import { LaporanBiayaAnak } from "./biayaAnak";
import { LaporanBulanan, LaporanTahunan, SeriKategori, TitikTren } from "./laporan";

export function buildExportRows(
  entries: LedgerEntry[],
  config: FinanceConfig,
  month: string
): {
  transactions: {
    Tanggal: string;
    Jenis: string;
    Kategori: string;
    Dompet: string;
    "Nominal (Rp)": number;
    Catatan: string;
    Sumber: string;
  }[];
  summary: {
    Keterangan: string;
    "Nominal (Rp)": number;
  }[];
} {
  const monthEntries = (entries || []).filter((e) => monthKeyOf(e.date) === month);

  monthEntries.sort((a, b) => {
    if (a.date !== b.date) {
      return a.date.localeCompare(b.date);
    }
    return a.createdAt.localeCompare(b.createdAt);
  });

  const wallets = config.wallets || {};

  const transactions = monthEntries.map((e) => {
    const w = wallets[e.walletId || "default"];
    const walletName = w ? w.name : "Kas Utama";
    return {
      Tanggal: e.date,
      Jenis: e.type === "income" ? "Pemasukan" : "Pengeluaran",
      Kategori: resolveCategoryName(config, e.categoryId),
      Dompet: walletName,
      "Nominal (Rp)": e.amount,
      Catatan: e.note || "",
      Sumber: e.source === "vaccine" ? "Jadwal vaksin" : "Manual"
    };
  });

  const monthSummary = summarizeMonth(entries, month);

  const summary: { Keterangan: string; "Nominal (Rp)": number }[] = [
    { Keterangan: "Total pemasukan", "Nominal (Rp)": monthSummary.income },
    { Keterangan: "Total pengeluaran", "Nominal (Rp)": monthSummary.expense },
    { Keterangan: "Selisih", "Nominal (Rp)": monthSummary.net }
  ];

  for (const item of monthSummary.expenseByCategory) {
    const catName = resolveCategoryName(config, item.categoryId);
    summary.push({
      Keterangan: `Pengeluaran: ${catName}`,
      "Nominal (Rp)": item.total
    });
  }

  return {
    transactions,
    summary
  };
}

export function exportFinanceToExcel(
  entries: LedgerEntry[],
  config: FinanceConfig,
  month: string
): void {
  const { transactions, summary } = buildExportRows(entries, config, month);

  const wb = XLSX.utils.book_new();

  const wsTransactions = XLSX.utils.json_to_sheet(transactions);
  XLSX.utils.book_append_sheet(wb, wsTransactions, "Transaksi");

  const wsSummary = XLSX.utils.json_to_sheet(summary);
  XLSX.utils.book_append_sheet(wb, wsSummary, "Ringkasan");

  const fileName = `keuangan-keluarga-${month}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

// ---------- Laporan (K6) ----------

export type BarisSheet = Record<string, string | number>;
export interface SheetLaporan {
  nama: string;
  baris: BarisSheet[];
}

const NAMA_STATUS: Record<string, string> = { none: "Tanpa anggaran", ok: "Aman", warning: "Hampir habis", over: "Melewati anggaran" };

function barisKategori(kategori: LaporanBulanan["kategori"]): BarisSheet[] {
  return kategori.map((k) => {
    const b: BarisSheet = { Kategori: k.nama, "Total (Rp)": k.total, "Bagian (%)": k.bagian };
    if (k.anggaran !== undefined) {
      b["Anggaran (Rp)"] = k.anggaran;
      b["Sisa (Rp)"] = k.anggaran - k.total;
      b["Status anggaran"] = NAMA_STATUS[k.statusAnggaran?.state ?? "none"];
    }
    return b;
  });
}

const barisTren = (tren: TitikTren[]): BarisSheet[] =>
  tren.map((t) => ({ Bulan: t.bulan, "Pemasukan (Rp)": t.masuk, "Pengeluaran (Rp)": t.keluar, "Selisih (Rp)": t.selisih }));

function barisTrenKategori(bulan: string[], seri: SeriKategori[]): BarisSheet[] {
  return seri.map((s) => {
    const b: BarisSheet = { Kategori: s.nama };
    bulan.forEach((m, i) => (b[m] = s.nilai[i]));
    b["Total (Rp)"] = s.total;
    return b;
  });
}

/** Isi berkas Excel laporan bulanan: ringkasan, kategori (dengan anggaran), tren bulanan, tren per kategori. */
export function buildLaporanBulananSheets(l: LaporanBulanan, tren: TitikTren[], trenKat: { bulan: string[]; seri: SeriKategori[] }): SheetLaporan[] {
  return [
    {
      nama: "Ringkasan",
      baris: [
        { Keterangan: "Bulan", "Nilai": l.bulan },
        { Keterangan: "Total pemasukan (Rp)", Nilai: l.masuk },
        { Keterangan: "Total pengeluaran (Rp)", Nilai: l.keluar },
        { Keterangan: "Selisih (Rp)", Nilai: l.selisih },
        { Keterangan: "Pengeluaran bulan lalu (Rp)", Nilai: l.keluarSebelumnya },
        { Keterangan: "Total anggaran (Rp)", Nilai: l.totalAnggaran },
        { Keterangan: "Terpakai pada kategori beranggaran (Rp)", Nilai: l.terpakaiAnggaran }
      ]
    },
    { nama: "Kategori", baris: barisKategori(l.kategori) },
    { nama: "Tren bulanan", baris: barisTren(tren) },
    { nama: "Tren kategori", baris: barisTrenKategori(trenKat.bulan, trenKat.seri) }
  ];
}

export function buildLaporanTahunanSheets(l: LaporanTahunan, trenKat: { bulan: string[]; seri: SeriKategori[] }): SheetLaporan[] {
  return [
    {
      nama: "Ringkasan",
      baris: [
        { Keterangan: "Tahun", Nilai: l.tahun },
        { Keterangan: "Total pemasukan (Rp)", Nilai: l.masuk },
        { Keterangan: "Total pengeluaran (Rp)", Nilai: l.keluar },
        { Keterangan: "Selisih (Rp)", Nilai: l.selisih },
        { Keterangan: "Rata-rata pengeluaran per bulan (Rp)", Nilai: l.rataKeluar },
        { Keterangan: "Jumlah bulan dihitung", Nilai: l.bulanBerjalan },
        { Keterangan: "Total anggaran (Rp)", Nilai: l.totalAnggaran },
        { Keterangan: "Terpakai pada kategori beranggaran (Rp)", Nilai: l.terpakaiAnggaran }
      ]
    },
    { nama: "Kategori", baris: barisKategori(l.kategori) },
    { nama: "Per bulan", baris: barisTren(l.bulan) },
    { nama: "Tren kategori", baris: barisTrenKategori(trenKat.bulan, trenKat.seri) }
  ];
}

export function exportLaporanToExcel(sheets: SheetLaporan[], namaBerkas: string): void {
  const wb = XLSX.utils.book_new();
  for (const s of sheets) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(s.baris), s.nama.slice(0, 31));
  XLSX.writeFile(wb, namaBerkas);
}

/** Isi berkas Excel "Biaya per anak": ringkasan per anak, rincian kategori, tren bulanan, dan yang belum dilabeli. */
export function buildBiayaAnakSheets(l: LaporanBiayaAnak): SheetLaporan[] {
  const ringkas: BarisSheet[] = l.anak.map((a) => ({
    Anak: a.nama,
    "Total (Rp)": a.total,
    "Transaksi berlabel (Rp)": a.transaksi,
    "Biaya vaksin dari Bayi (Rp)": a.vaksin,
    "Bulan lalu (Rp)": a.sebelumnya
  }));
  const kategori: BarisSheet[] = l.anak.flatMap((a) => a.kategori.map((k) => ({ Anak: a.nama, Kategori: k.nama, "Total (Rp)": k.total })));
  const tren: BarisSheet[] = l.tren.seri.map((s) => {
    const b: BarisSheet = { Anak: s.nama };
    l.tren.bulan.forEach((m, i) => (b[m] = s.nilai[i]));
    return b;
  });
  return [
    { nama: "Ringkasan", baris: ringkas },
    { nama: "Kategori", baris: kategori },
    { nama: "Tren", baris: tren },
    { nama: "Belum dilabeli", baris: [{ Keterangan: "Pengeluaran kategori anak tanpa label (Rp)", Nilai: l.belumDilabeli.total }, { Keterangan: "Jumlah transaksi", Nilai: l.belumDilabeli.jumlah }] }
  ];
}
