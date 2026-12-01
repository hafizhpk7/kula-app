import { describe, it, expect } from "vitest";
import { DEFAULT_FINANCE_CONFIG } from "../../modules/keuangan/constants/categories";
import { FinanceConfig, LedgerEntry } from "../../modules/keuangan/types";
import { ID_LAINNYA, laporanBulanan, laporanTahunan, ringkasanBulanan, trenBulanan, trenKategori } from "../../modules/keuangan/utils/laporan";
import { buildLaporanBulananSheets, buildLaporanTahunanSheets } from "../../modules/keuangan/utils/export";

let n = 0;
const e = (date: string, type: "income" | "expense", amount: number, categoryId: string): LedgerEntry =>
  ({ id: `t${n++}`, type, amount, categoryId, walletId: "default", date, createdAt: `${date}T00:00:00Z`, updatedAt: `${date}T00:00:00Z`, createdBy: "u", source: "manual", readOnly: false }) as LedgerEntry;

const config: FinanceConfig = { ...DEFAULT_FINANCE_CONFIG, budgets: { "makan-minum": 1_000_000, transportasi: 300_000 } };
const rp = (x: number) => `Rp${x}`;

const entries: LedgerEntry[] = [
  e("2026-10-05", "income", 8_000_000, "gaji"),
  e("2026-10-10", "expense", 800_000, "makan-minum"),
  e("2026-10-12", "expense", 200_000, "belanja-harian"),
  e("2026-11-05", "income", 8_000_000, "gaji"),
  e("2026-11-06", "expense", 1_100_000, "makan-minum"),
  e("2026-11-07", "expense", 500_000, "belanja-harian"),
  e("2026-11-08", "expense", 150_000, "hiburan"), // kategori baru bulan ini
  e("2026-12-01", "expense", 999, "makan-minum")
];

describe("laporanBulanan", () => {
  const l = laporanBulanan(entries, config, "2026-11");
  it("total, selisih, dan perbandingan dengan bulan lalu", () => {
    expect([l.masuk, l.keluar, l.selisih]).toEqual([8_000_000, 1_750_000, 6_250_000]);
    expect([l.masukSebelumnya, l.keluarSebelumnya]).toEqual([8_000_000, 1_000_000]);
    expect(l.persenKeluar).toBe(75);
    expect(l.persenMasuk).toBe(0);
    expect(l.adaTransaksi).toBe(true);
  });
  it("kategori terurut, dengan bagian, selisih, dan kategori baru (persen null)", () => {
    expect(l.kategori.map((k) => k.categoryId)).toEqual(["makan-minum", "belanja-harian", "hiburan", "transportasi"]);
    const mm = l.kategori[0];
    expect([mm.total, mm.bagian, mm.sebelumnya, mm.selisih, mm.persenSelisih]).toEqual([1_100_000, 63, 800_000, 300_000, 38]);
    const hb = l.kategori.find((k) => k.categoryId === "hiburan")!;
    expect([hb.selisih, hb.persenSelisih]).toEqual([150_000, null]);
  });
  it("kenaikan terbesar menurut rupiah", () => {
    expect(l.terbesarNaik?.categoryId).toBe("belanja-harian"); // +300.000, sama dengan makan-minum; urut nama: Belanja Harian lebih dulu
  });
  it("anggaran: status, sisa, dan kategori beranggaran tanpa pengeluaran tetap tampil", () => {
    const mm = l.kategori[0];
    expect(mm.anggaran).toBe(1_000_000);
    expect(mm.statusAnggaran?.state).toBe("over");
    expect(mm.statusAnggaran?.remaining).toBe(-100_000);
    const tr = l.kategori.find((k) => k.categoryId === "transportasi")!;
    expect([tr.total, tr.statusAnggaran?.state]).toEqual([0, "ok"]);
    expect([l.totalAnggaran, l.terpakaiAnggaran]).toEqual([1_300_000, 1_100_000]);
  });
  it("lintas tahun: Januari dibandingkan dengan Desember tahun sebelumnya", () => {
    const j = laporanBulanan([e("2025-12-20", "expense", 100, "hiburan"), e("2026-01-02", "expense", 150, "hiburan")], config, "2026-01");
    expect(j.keluarSebelumnya).toBe(100);
    expect(j.persenKeluar).toBe(50);
  });
  it("bulan kosong: tanpa transaksi, tanpa pembagian dengan nol", () => {
    const k = laporanBulanan([], config, "2026-11");
    expect(k.adaTransaksi).toBe(false);
    expect(k.persenKeluar).toBeNull();
    expect(k.kategori.every((x) => x.bagian === 0)).toBe(true);
    expect(ringkasanBulanan(k, rp)).toEqual(["Belum ada transaksi di November 2026."]);
  });
  it("kalimat ringkasan memuat arah perubahan dan kenaikan terbesar", () => {
    const s = ringkasanBulanan(l, rp);
    expect(s[0]).toContain("pengeluaran Rp1750000");
    expect(s[1]).toBe("Pengeluaran naik 75% dari bulan lalu.");
    expect(s[2]).toContain("Kenaikan terbesar: Belanja Harian");
  });
});

describe("tren", () => {
  it("trenBulanan: 12 bulan terlama dulu, berakhir di bulan yang dipilih, bulan tanpa data bernilai 0", () => {
    const t = trenBulanan(entries, "2026-11", 12);
    expect(t).toHaveLength(12);
    expect(t[0].bulan).toBe("2025-12");
    expect(t[11].bulan).toBe("2026-11");
    expect(t[11]).toMatchObject({ masuk: 8_000_000, keluar: 1_750_000, selisih: 6_250_000 });
    expect(t[5]).toMatchObject({ masuk: 0, keluar: 0 });
  });
  it("trenKategori: kategori terbesar + Lainnya, jumlah tetap sama dengan total pengeluaran", () => {
    const banyak = [...entries, e("2026-11-09", "expense", 10, "kesehatan"), e("2026-11-09", "expense", 20, "pendidikan"), e("2026-11-09", "expense", 30, "sosial-donasi")];
    const t = trenKategori(banyak, config, "2026-11", 3, 3);
    expect(t.bulan).toEqual(["2026-09", "2026-10", "2026-11"]);
    expect(t.seri.map((s) => s.id)).toEqual(["makan-minum", "belanja-harian", "hiburan", ID_LAINNYA]);
    const jumlahSeri = t.seri.reduce((a, s) => a + s.total, 0);
    expect(jumlahSeri).toBe(800_000 + 200_000 + 1_100_000 + 500_000 + 150_000 + 60);
    expect(t.seri[0].naikTerakhir).toBe(300_000);
  });
  it("tanpa pengeluaran: tanpa seri", () => {
    expect(trenKategori([], config, "2026-11", 6, 5).seri).toEqual([]);
  });
});

describe("laporanTahunan", () => {
  it("tahun berjalan: anggaran = bulanan × bulan berjalan, rata-rata, bulan terboros", () => {
    const l = laporanTahunan(entries, config, 2026, "2026-11");
    expect(l.bulanBerjalan).toBe(11);
    expect([l.masuk, l.keluar]).toEqual([16_000_000, 1_000_000 + 1_750_000 + 999]);
    expect(l.rataKeluar).toBe(Math.round((1_000_000 + 1_750_000 + 999) / 11));
    expect(l.bulanKeluarTerbesar?.bulan).toBe("2026-11");
    const mm = l.kategori.find((k) => k.categoryId === "makan-minum")!;
    expect(mm.anggaran).toBe(11_000_000);
    expect(mm.statusAnggaran?.state).toBe("ok");
    expect(l.bulan).toHaveLength(12);
  });
  it("tahun lalu dihitung 12 bulan; tahun depan tanpa anggaran dan tanpa pembagian dengan nol", () => {
    expect(laporanTahunan(entries, config, 2025, "2026-11").bulanBerjalan).toBe(12);
    const depan = laporanTahunan([], config, 2027, "2026-11");
    expect([depan.bulanBerjalan, depan.rataKeluar, depan.totalAnggaran, depan.adaTransaksi]).toEqual([0, 0, 0, false]);
  });
  it("hanya transaksi tahun itu yang dihitung", () => {
    expect(laporanTahunan(entries, config, 2025, "2026-11").keluar).toBe(0);
  });
});

describe("baris ekspor Excel", () => {
  it("bulanan: empat lembar dengan nominal angka (bukan teks) dan status anggaran", () => {
    const l = laporanBulanan(entries, config, "2026-11");
    const sheets = buildLaporanBulananSheets(l, trenBulanan(entries, "2026-11", 3), trenKategori(entries, config, "2026-11", 3, 5));
    expect(sheets.map((s) => s.nama)).toEqual(["Ringkasan", "Kategori", "Tren bulanan", "Tren kategori"]);
    const mm = sheets[1].baris.find((b) => b.Kategori === "Makan & Minum")!;
    expect(mm).toMatchObject({ "Total (Rp)": 1_100_000, "Anggaran (Rp)": 1_000_000, "Sisa (Rp)": -100_000, "Status anggaran": "Melewati anggaran" });
    expect(typeof mm["Total (Rp)"]).toBe("number");
    expect(sheets[2].baris[2]).toMatchObject({ Bulan: "2026-11", "Pengeluaran (Rp)": 1_750_000 });
    expect(sheets[3].baris[0]["2026-11"]).toBeDefined();
  });
  it("tahunan: ringkasan memuat jumlah bulan dan 12 baris per bulan", () => {
    const l = laporanTahunan(entries, config, 2026, "2026-11");
    const sheets = buildLaporanTahunanSheets(l, trenKategori(entries, config, "2026-11", 11, 5));
    expect(sheets.map((s) => s.nama)).toEqual(["Ringkasan", "Kategori", "Per bulan", "Tren kategori"]);
    expect(sheets[2].baris).toHaveLength(12);
    expect(sheets[0].baris.find((b) => b.Keterangan === "Jumlah bulan dihitung")?.Nilai).toBe(11);
  });
});
