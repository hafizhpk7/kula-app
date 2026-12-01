import "@testing-library/jest-dom/vitest";
import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import App from "../../App";
import { LOCAL_FINANCE_STORAGE_KEY } from "../../modules/keuangan/repository/LocalRepository";
import { addMonths, currentMonthKey } from "../../modules/keuangan/utils/dates";

// K6: layar Laporan (flag laporanKeuangan menyala). Data sintetis.

vi.mock("../../config/features", () => ({
  FEATURES: { tumbuhKembang: false, revisiBayi: false, fotoMomen: false, animasiTumbuh: false, mpasi: false, resep: false, asisten: false, drafTransaksi: false, tagihan: false, imporCsv: false, tangkapTeks: false, laporanKeuangan: true }
}));
vi.mock("../../services/firebase", () => ({
  saveStateToCloud: vi.fn().mockResolvedValue(undefined),
  subscribeToCloudState: vi.fn().mockImplementation(() => () => {})
}));
const authTamu = vi.hoisted(() => ({
  value: {
    user: null as null, loading: false, isGuest: true, cloudSyncStatus: "synced" as const, lastSyncTime: null as string | null,
    setCloudSyncStatus: () => {}, markSynced: () => {}, signInWithGoogle: () => {}, signInWithEmail: () => {}, signUpWithEmail: () => {},
    continueAsGuest: () => {}, signOut: () => {}
  }
}));
vi.mock("../../context/AuthContext", () => ({ useAuth: () => authTamu.value, AuthProvider: ({ children }: { children: React.ReactNode }) => children }));
const keluarga = vi.hoisted(() => ({ status: "none" as string, canEditFinance: false }));
vi.mock("../../shell/family/context/FamilyContext", async (importOriginal) => {
  const asli = await importOriginal<typeof import("../../shell/family/context/FamilyContext")>();
  return { ...asli, useFamily: () => ({ ...asli.useFamily(), status: keluarga.status as never, canEditFinance: keluarga.status === "active" ? keluarga.canEditFinance : false }) };
});


const tulis = vi.hoisted(() => vi.fn());
vi.mock("xlsx", async (asli) => {
  const x = await asli<typeof import("xlsx")>();
  return { ...x, writeFile: tulis };
});

const NOW = new Date().toISOString();
const ini = currentMonthKey();
const lalu = addMonths(ini, -1);
const tx = (id: string, bulan: string, type: "income" | "expense", amount: number, categoryId: string) => ({
  id, type, amount, categoryId, walletId: "default", date: `${bulan}-01`, createdAt: NOW, updatedAt: NOW, createdBy: "tamu"
});

function seed(transactions: object[], budgets: Record<string, number> = {}) {
  localStorage.setItem(
    LOCAL_FINANCE_STORAGE_KEY,
    JSON.stringify({ schemaVersion: 2, transactions, config: { schemaVersion: 1, customCategories: [], budgets, includeVaccineCosts: false }, savingsGoals: [], recurringRules: [], drafTransaksi: [], aturanKategori: [] })
  );
}
const buka = () => {
  window.location.hash = "#/keuangan-keluarga/laporan";
  return render(<App />);
};

beforeEach(() => {
  localStorage.clear();
  tulis.mockClear();
  keluarga.status = "none";
  keluarga.canEditFinance = false;
  window.location.hash = "#/";
  vi.stubGlobal("fetch", vi.fn());
});
afterEach(() => vi.unstubAllGlobals());

describe("Laporan", () => {
  it("bulanan: ringkasan, kalimat perubahan, kenaikan terbesar, tabel kategori dengan anggaran", async () => {
    seed(
      [tx("a", lalu, "expense", 800_000, "makan-minum"), tx("b", ini, "income", 8_000_000, "gaji"), tx("c", ini, "expense", 1_100_000, "makan-minum"), tx("d", ini, "expense", 150_000, "hiburan")],
      { "makan-minum": 1_000_000 }
    );
    buka();
    expect(await screen.findByRole("heading", { name: /Ringkasan/ })).toBeInTheDocument();
    expect(await screen.findByText(/Pengeluaran naik 56% dari bulan lalu/)).toBeInTheDocument();
    expect(screen.getByText(/Kenaikan terbesar: Makan & Minum/)).toBeInTheDocument();
    const tabel = screen.getByRole("table", { name: /Pengeluaran per kategori dengan anggaran/ });
    const baris = within(tabel).getByRole("row", { name: /Makan & Minum/ });
    expect(within(baris).getByText(/Melewati anggaran/)).toBeInTheDocument();
    expect(within(baris).getByText(/lebih Rp\s?100\.000/)).toBeInTheDocument();
    expect(within(baris).getByRole("progressbar", { name: /Anggaran Makan & Minum terpakai/ })).toHaveAttribute("aria-valuenow", "100");
    expect(within(baris).getByText(/Naik 38%/)).toBeInTheDocument(); // teks, bukan hanya warna
  });

  it("grafik punya alternatif teks: label ringkas, keterangan pola, dan tabel", async () => {
    seed([tx("a", ini, "income", 5_000_000, "gaji"), tx("b", ini, "expense", 700_000, "makan-minum"), tx("c", lalu, "expense", 300_000, "hiburan")]);
    buka();
    const grafik = await screen.findAllByRole("img", { name: /Pemasukan dan pengeluaran 12 bulan terakhir/ });
    expect(grafik[0].getAttribute("aria-label")).toMatch(/keluar Rp\s?700\.000/);
    expect(screen.getByText("Pengeluaran (batang bergaris)")).toBeInTheDocument();
    expect(screen.getByText("Pemasukan (batang polos)")).toBeInTheDocument();
    const trenKat = screen.getByRole("img", { name: /Tren pengeluaran per kategori/ });
    expect(trenKat.getAttribute("aria-label")).toMatch(/Makan & Minum/);
    // seri dibedakan lewat bentuk yang disebut dalam teks, bukan hanya warna
    expect(screen.getByText("(lingkaran)")).toBeInTheDocument();
    expect(screen.getByText("(kotak)")).toBeInTheDocument();
    expect(screen.getAllByText("Lihat sebagai tabel").length).toBe(2);
    expect(screen.getByRole("table", { name: "Pengeluaran per kategori per bulan" })).toBeInTheDocument();
  });

  it("tahunan: total tahun, rata-rata, bulan terboros, anggaran × bulan berjalan", async () => {
    const tahun = ini.slice(0, 4);
    seed([tx("a", `${tahun}-01`, "expense", 400_000, "makan-minum"), tx("b", ini, "expense", 600_000, "makan-minum"), tx("c", ini, "income", 3_000_000, "gaji")], { "makan-minum": 1_000_000 });
    buka();
    fireEvent.click(await screen.findByRole("radio", { name: "Tahunan" }));
    expect(await screen.findByRole("heading", { name: `Ringkasan ${tahun}` })).toBeInTheDocument();
    const mIni = Number(ini.slice(5));
    expect(screen.getByText(new RegExp(`Rata-rata pengeluaran .* per bulan \\(${mIni} bulan\\)`))).toBeInTheDocument();
    expect(screen.getByText(/Bulan paling boros/)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`anggaran bulanan × ${mIni} bulan`))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tahun berikutnya" })).toBeDisabled();
  });

  it("bulan tanpa transaksi: pesan kosong dan tombol ekspor nonaktif", async () => {
    seed([]);
    buka();
    expect(await screen.findByText(/Belum ada transaksi di/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Ekspor Excel/ })).toBeDisabled();
  });

  it("ekspor Excel menulis berkas laporan bulanan dengan lembar yang benar", async () => {
    seed([tx("a", ini, "expense", 250_000, "makan-minum")]);
    buka();
    const tombol = await screen.findByRole("button", { name: /Ekspor Excel/ });
    await waitFor(() => expect(tombol).toBeEnabled());
    fireEvent.click(tombol);
    expect(tulis).toHaveBeenCalledTimes(1);
    expect(tulis.mock.calls[0][1]).toBe(`laporan-keuangan-${ini}.xlsx`);
    const wb = tulis.mock.calls[0][0] as { SheetNames: string[] };
    expect(wb.SheetNames).toEqual(["Ringkasan", "Kategori", "Tren bulanan", "Tren kategori"]);
  });

  it("tidak ada pembacaan jaringan dan tidak mengubah data", async () => {
    seed([tx("a", ini, "expense", 1000, "makan-minum")]);
    const sebelum = localStorage.getItem(LOCAL_FINANCE_STORAGE_KEY);
    buka();
    await screen.findByRole("heading", { name: /Ringkasan/ });
    expect(localStorage.getItem(LOCAL_FINANCE_STORAGE_KEY)).toBe(sebelum);
    expect((globalThis.fetch as unknown as ReturnType<typeof vi.fn>)).not.toHaveBeenCalled();
  });
});
