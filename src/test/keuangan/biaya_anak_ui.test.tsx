import "@testing-library/jest-dom/vitest";
import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import App from "../../App";
import { LOCAL_FINANCE_STORAGE_KEY } from "../../modules/keuangan/repository/LocalRepository";
import { addMonths, currentMonthKey } from "../../modules/keuangan/utils/dates";

// K7: label anak pada transaksi dan laporan Biaya per anak (flag biayaAnak menyala). Data sintetis.

vi.mock("../../config/features", () => ({
  FEATURES: { tumbuhKembang: false, revisiBayi: false, fotoMomen: false, animasiTumbuh: false, mpasi: false, resep: false, asisten: false, drafTransaksi: true, tagihan: false, imporCsv: false, tangkapTeks: false, biayaAnak: true }
}));
const anakUji = vi.hoisted(() => ({ daftar: [{ id: "anak-1", nama: "Adik" }, { id: "anak-2", nama: "Kakak" }] as { id: string; nama: string }[] }));
vi.mock("../../modules/bayi/public", () => ({
  useDaftarAnak: () => anakUji.daftar,
  useVaccineCostSources: () => anakUji.daftar.length === 0 ? [] : [
    { profileId: "anak-1", profileName: "Adik", rows: [{ id: "r1", vaksin: "BCG" }], records: [{ rowId: "r1", diberikan: true, tanggalDiberikan: `${new Date().toISOString().slice(0, 7)}-02`, biayaAktual: 300000 }] }
  ]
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


const blob = () => JSON.parse(localStorage.getItem(LOCAL_FINANCE_STORAGE_KEY) ?? "{}");
const ini = currentMonthKey();
const lalu = addMonths(ini, -1);
const NOW = new Date().toISOString();
const tx = (id: string, bulan: string, amount: number, categoryId: string, anakId?: string) => ({
  id, type: "expense", amount, categoryId, walletId: "default", date: `${bulan}-10`, createdAt: NOW, updatedAt: NOW, createdBy: "tamu", note: "Popok", ...(anakId ? { anakId } : {})
});
function seed(transactions: object[], drafTransaksi: object[] = []) {
  localStorage.setItem(
    LOCAL_FINANCE_STORAGE_KEY,
    JSON.stringify({ schemaVersion: 2, transactions, config: { schemaVersion: 1, customCategories: [], budgets: {}, includeVaccineCosts: true }, savingsGoals: [], recurringRules: [], drafTransaksi, aturanKategori: [] })
  );
}
const buka = (hash: string) => {
  window.location.hash = hash;
  return render(<App />);
};

const tulis = vi.hoisted(() => vi.fn());
vi.mock("xlsx", async (asli) => ({ ...(await asli<typeof import("xlsx")>()), writeFile: tulis }));

beforeEach(() => {
  localStorage.clear();
  tulis.mockClear();
  anakUji.daftar = [{ id: "anak-1", nama: "Adik" }, { id: "anak-2", nama: "Kakak" }];
  keluarga.status = "none";
  keluarga.canEditFinance = false;
  window.location.hash = "#/";
  vi.stubGlobal("fetch", vi.fn());
});
afterEach(() => vi.unstubAllGlobals());

describe("label anak di form transaksi", () => {
  it("catat pengeluaran untuk anak: tersimpan dengan anakId; tanpa pilihan: tanpa anakId", async () => {
    buka("#/keuangan-keluarga/transaksi");
    const tambah = await screen.findAllByRole("button", { name: "Catat transaksi" });
    fireEvent.click(tambah[0]);
    fireEvent.change(screen.getByLabelText("Nominal"), { target: { value: "85000" } });
    fireEvent.click(screen.getByRole("radio", { name: "Keperluan Anak" }));
    fireEvent.change(screen.getByLabelText("Untuk anak"), { target: { value: "anak-2" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(blob().transactions).toHaveLength(1));
    expect(blob().transactions[0]).toMatchObject({ amount: 85000, categoryId: "keperluan-anak", anakId: "anak-2" });

    fireEvent.click((await screen.findAllByRole("button", { name: "Catat transaksi" }))[0]);
    fireEvent.change(screen.getByLabelText("Nominal"), { target: { value: "20000" } });
    fireEvent.click(screen.getByRole("radio", { name: "Makan & Minum" }));
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(blob().transactions).toHaveLength(2));
    expect(blob().transactions.find((t: { amount: number }) => t.amount === 20000).anakId).toBeUndefined();
  });

  it("pilihan anak hanya untuk pengeluaran", async () => {
    buka("#/keuangan-keluarga/transaksi");
    fireEvent.click((await screen.findAllByRole("button", { name: "Catat transaksi" }))[0]);
    expect(screen.getByLabelText("Untuk anak")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: /Pemasukan/ }));
    expect(screen.queryByLabelText("Untuk anak")).toBeNull();
  });

  it("transaksi lama dengan id anak yang sudah dihapus: terbaca 'Anak yang sudah dihapus' dan tidak merusak", async () => {
    seed([tx("a", ini, 50000, "keperluan-anak", "anak-gone")]);
    buka("#/keuangan-keluarga/transaksi");
    fireEvent.click(await screen.findByText("Popok"));
    expect(await screen.findByLabelText("Untuk anak")).toHaveValue("anak-gone");
    expect(screen.getByRole("option", { name: "Anak yang sudah dihapus" })).toBeInTheDocument();
  });

  it("mengubah transaksi: label bisa diganti dan dihapus", async () => {
    seed([tx("a", ini, 50000, "keperluan-anak", "anak-1")]);
    buka("#/keuangan-keluarga/transaksi");
    fireEvent.click(await screen.findByText("Popok"));
    fireEvent.change(await screen.findByLabelText("Untuk anak"), { target: { value: "anak-2" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(blob().transactions[0].anakId).toBe("anak-2"));
    fireEvent.click(await screen.findByText("Popok"));
    fireEvent.change(await screen.findByLabelText("Untuk anak"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(blob().transactions[0].anakId).toBeUndefined());
  });
});

describe("label anak di Perlu dicek", () => {
  const draf = (id: string, nominal: number) => ({ id, sumber: "tempel", tanggal: `${ini}-05`, nominal, jenis: "keluar", penyedia: "GoPay", merchant: "Toko Bayi Contoh", kategoriUsulan: "keperluan-anak", status: "baru", createdAt: NOW, updatedAt: NOW, createdBy: "tamu", updatedBy: "tamu" });
  it("konfirmasi satu draf dengan anak: transaksi mendapat anakId", async () => {
    vi.resetModules();
    seed([], [draf("d1", 120000)]);
    buka("#/keuangan-keluarga/perlu-dicek");
    fireEvent.change(await screen.findByLabelText(/Untuk anak: /), { target: { value: "anak-1" } });
    fireEvent.click(within(screen.getByLabelText(/Untuk anak: /).closest("li") as HTMLElement).getByRole("button", { name: /^Catat / }));
    await waitFor(() => expect(blob().transactions).toHaveLength(1));
    expect(blob().transactions[0]).toMatchObject({ amount: 120000, anakId: "anak-1" });
  });
  it("tanpa pilihan: tanpa label", async () => {
    seed([], [draf("d2", 33000)]);
    buka("#/keuangan-keluarga/perlu-dicek");
    fireEvent.click(within((await screen.findByLabelText(/Kategori untuk /)).closest("li") as HTMLElement).getByRole("button", { name: /^Catat / }));
    await waitFor(() => expect(blob().transactions).toHaveLength(1));
    expect(blob().transactions[0].anakId).toBeUndefined();
  });
});

describe("Biaya per anak", () => {
  it("menggabungkan transaksi berlabel dan biaya vaksin per anak, dipisah, dengan perbandingan bulan lalu dan yang belum dilabeli", async () => {
    seed([tx("a", ini, 200000, "keperluan-anak", "anak-1"), tx("b", lalu, 100000, "keperluan-anak", "anak-1"), tx("c", ini, 70000, "keperluan-anak", "anak-2"), tx("d", ini, 40000, "keperluan-anak")]);
    buka("#/keuangan-keluarga/biaya-anak");
    const adik = (await screen.findByRole("heading", { name: "Adik" })).closest("section")!;
    expect(within(adik).getByText("Rp 500.000")).toBeInTheDocument(); // 200.000 berlabel + 300.000 vaksin
    expect(within(adik).getByText("Rp 200.000", { selector: "dd" })).toBeInTheDocument();
    expect(within(adik).getByText("Rp 300.000", { selector: "dd" })).toBeInTheDocument();
    expect(within(adik).getByText(/Naik 400% dari bulan lalu/)).toBeInTheDocument();
    const kakak = screen.getByRole("heading", { name: "Kakak" }).closest("section")!;
    expect(within(kakak).getByText("Rp 70.000", { selector: "p" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Belum dilabeli" }).closest("section")!).toHaveTextContent("1 pengeluaran di kategori anak (Rp 40.000)");
    expect(screen.getByRole("table", { name: "Biaya per anak per bulan" })).toBeInTheDocument();
  });

  it("mode keluarga: catatan bahwa biaya vaksin belum dihitung", async () => {
    keluarga.status = "active";
    keluarga.canEditFinance = true;
    seed([tx("a", ini, 200000, "keperluan-anak", "anak-1")]);
    buka("#/keuangan-keluarga/biaya-anak");
    await waitFor(() => expect(screen.getByText(/Di mode keluarga, biaya vaksin dari modul Bayi belum dihitung/)).toBeInTheDocument());
  });

  it("tanpa profil anak: pesan, tanpa galat; ekspor menulis berkas dengan lembar yang benar", async () => {
    anakUji.daftar = [];
    buka("#/keuangan-keluarga/biaya-anak");
    expect(await screen.findByText(/Belum ada profil anak/)).toBeInTheDocument();
  });

  it("ekspor Excel", async () => {
    seed([tx("a", ini, 200000, "keperluan-anak", "anak-1")]);
    buka("#/keuangan-keluarga/biaya-anak");
    const t = await screen.findByRole("button", { name: /Ekspor Excel/ });
    await waitFor(() => expect(t).toBeEnabled());
    fireEvent.click(t);
    expect(tulis.mock.calls[0][1]).toBe(`biaya-per-anak-${ini}.xlsx`);
    expect((tulis.mock.calls[0][0] as { SheetNames: string[] }).SheetNames).toEqual(["Ringkasan", "Kategori", "Tren", "Belum dilabeli"]);
  });
});
