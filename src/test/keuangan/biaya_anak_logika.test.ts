import { describe, it, expect } from "vitest";
import { DEFAULT_FINANCE_CONFIG } from "../../modules/keuangan/constants/categories";
import { LedgerEntry } from "../../modules/keuangan/types";
import { anakIdSah, laporanBiayaAnak, NAMA_ANAK_HILANG } from "../../modules/keuangan/utils/biayaAnak";
import { buildBiayaAnakSheets } from "../../modules/keuangan/utils/export";

let n = 0;
const manual = (date: string, amount: number, categoryId: string, anakId?: string): LedgerEntry =>
  ({ id: `t${n++}`, type: "expense", amount, categoryId, date, createdAt: date, updatedAt: date, source: "manual", readOnly: false, ...(anakId ? { anakId } : {}) }) as LedgerEntry;
const vaksin = (date: string, amount: number, profileId: string): LedgerEntry =>
  ({ id: `vaccine:${profileId}:r${n++}`, type: "expense", amount, categoryId: "kesehatan-anak", date, createdAt: date, updatedAt: date, source: "vaccine", readOnly: true, profileId, profileName: "x" }) as LedgerEntry;

const profil = [{ id: "a1", nama: "Adik" }, { id: "a2", nama: "Kakak" }];
const entries: LedgerEntry[] = [
  manual("2026-10-05", 100_000, "keperluan-anak", "a1"),
  manual("2026-11-05", 200_000, "keperluan-anak", "a1"),
  manual("2026-11-06", 50_000, "kesehatan-anak", "a1"),
  vaksin("2026-11-07", 300_000, "a1"),
  manual("2026-11-08", 70_000, "keperluan-anak", "a2"),
  manual("2026-11-09", 40_000, "keperluan-anak"), // belum dilabeli
  manual("2026-11-09", 90_000, "makan-minum"), // bukan kategori anak, tanpa label: diabaikan
  manual("2026-11-10", 15_000, "keperluan-anak", "anak-dihapus"),
  { ...manual("2026-11-11", 5_000_000, "gaji"), type: "income" } as LedgerEntry
];

describe("laporanBiayaAnak", () => {
  const l = laporanBiayaAnak(entries, profil, DEFAULT_FINANCE_CONFIG, "2026-11", 3);
  it("menggabungkan transaksi berlabel dan biaya vaksin per anak, dipisah per sumber", () => {
    const a1 = l.anak.find((a) => a.anakId === "a1")!;
    expect([a1.total, a1.transaksi, a1.vaksin, a1.jumlahTransaksi]).toEqual([550_000, 250_000, 300_000, 3]);
    expect(a1.kategori.map((k) => [k.categoryId, k.total])).toEqual([["kesehatan-anak", 350_000], ["keperluan-anak", 200_000]]);
  });
  it("perbandingan dengan bulan lalu", () => {
    const a1 = l.anak.find((a) => a.anakId === "a1")!;
    expect([a1.sebelumnya, a1.persenSelisih]).toEqual([100_000, 450]);
    const a2 = l.anak.find((a) => a.anakId === "a2")!;
    expect([a2.sebelumnya, a2.persenSelisih]).toEqual([0, null]);
  });
  it("id anak yang sudah dihapus tetap tampil dengan nama pengganti; pemasukan dan kategori bukan-anak tanpa label diabaikan", () => {
    const h = l.anak.find((a) => a.anakId === "anak-dihapus")!;
    expect([h.nama, h.dikenal, h.total]).toEqual([NAMA_ANAK_HILANG, false, 15_000]);
    expect(l.totalBerlabel).toBe(550_000 + 70_000 + 15_000);
  });
  it("belum dilabeli hanya menghitung pengeluaran manual kategori anak tanpa label", () => {
    expect(l.belumDilabeli).toEqual({ total: 40_000, jumlah: 1 });
  });
  it("anak tampil walau belum ada biaya bulan ini; urut dari terbesar", () => {
    const k = laporanBiayaAnak([], profil, DEFAULT_FINANCE_CONFIG, "2026-11");
    expect(k.anak.map((a) => [a.nama, a.total])).toEqual([["Adik", 0], ["Kakak", 0]]);
    expect(k.adaData).toBe(false);
    expect(l.anak[0].anakId).toBe("a1");
  });
  it("tren: bulan terlama dulu, hanya anak yang punya biaya di jendela", () => {
    expect(l.tren.bulan).toEqual(["2026-09", "2026-10", "2026-11"]);
    const a1 = l.tren.seri.find((s) => s.anakId === "a1")!;
    expect(a1.nilai).toEqual([0, 100_000, 550_000]);
    expect(laporanBiayaAnak([], profil, DEFAULT_FINANCE_CONFIG, "2026-11").tren.seri).toEqual([]);
  });
  it("lintas tahun: Januari dibandingkan dengan Desember", () => {
    const j = laporanBiayaAnak([manual("2025-12-20", 100, "keperluan-anak", "a1"), manual("2026-01-02", 150, "keperluan-anak", "a1")], profil, DEFAULT_FINANCE_CONFIG, "2026-01");
    expect(j.anak.find((a) => a.anakId === "a1")!.persenSelisih).toBe(50);
  });
});

describe("anakIdSah", () => {
  it("sama dengan aturan rules: 1..128 karakter a-z A-Z 0-9 _ - :", () => {
    for (const ok of ["a", "anak-1", "Baby_01:x", "a".repeat(128)]) expect(anakIdSah(ok), ok).toBe(true);
    for (const salah of ["", "a".repeat(129), "anak 1", "anak/1", "anak.1", 5, null, undefined, ["x"]]) expect(anakIdSah(salah as never), String(salah)).toBe(false);
  });
});

describe("ekspor", () => {
  it("lembar ringkasan, kategori, tren, dan belum dilabeli; nominal berupa angka", () => {
    const l = laporanBiayaAnak(entries, profil, DEFAULT_FINANCE_CONFIG, "2026-11", 3);
    const s = buildBiayaAnakSheets(l);
    expect(s.map((x) => x.nama)).toEqual(["Ringkasan", "Kategori", "Tren", "Belum dilabeli"]);
    expect(s[0].baris[0]).toMatchObject({ Anak: "Adik", "Total (Rp)": 550_000, "Transaksi berlabel (Rp)": 250_000, "Biaya vaksin dari Bayi (Rp)": 300_000 });
    expect(typeof s[0].baris[0]["Total (Rp)"]).toBe("number");
    expect(s[3].baris[0].Nilai).toBe(40_000);
  });
});
