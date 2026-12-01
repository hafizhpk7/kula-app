import "@testing-library/jest-dom/vitest";
import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import App from "../../App";
import { LOCAL_FINANCE_STORAGE_KEY } from "../../modules/keuangan/repository/LocalRepository";
import { currentMonthKey } from "../../modules/keuangan/utils/dates";
import { tokoFotoPerangkat } from "../../modules/bayi/momen/foto/tokoLokal";
import { MAKS_FOTO_STRUK, NAMA_DB_STRUK, PESAN_STRUK } from "../../modules/keuangan/struk/batas";

// L1: foto struk pada transaksi dan draf (flag fotoStruk menyala). Foto sintetis; pemampat canvas di-mock (jsdom tanpa canvas).

vi.mock("../../config/features", () => ({
  FEATURES: { tumbuhKembang: false, revisiBayi: false, fotoMomen: false, animasiTumbuh: false, mpasi: false, resep: false, asisten: false, drafTransaksi: true, tagihan: false, imporCsv: false, tangkapTeks: false, fotoStruk: true }
}));
vi.mock("../../modules/bayi/momen/foto/kompres", async (asli) => {
  const x = await asli<typeof import("../../modules/bayi/momen/foto/kompres")>();
  return {
    ...x,
    siapkanFoto: vi.fn(async (berkas: Blob, id: string) => {
      if ((berkas as File).name === "rusak.jpg") throw new x.GalatFoto("tidakTerbaca");
      return { id, mime: "image/webp" as const, foto: new Uint8Array([1, 2, 3, 4]), thumb: new Uint8Array([9, 8]), lebar: 800, tinggi: 600 };
    })
  };
});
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



const toko = () => tokoFotoPerangkat(NAMA_DB_STRUK);
const blob = () => JSON.parse(localStorage.getItem(LOCAL_FINANCE_STORAGE_KEY) ?? "{}");
const ini = currentMonthKey();
const NOW = new Date().toISOString();
const tx = (id: string, amount: number, over: Record<string, unknown> = {}) => ({
  id, type: "expense", amount, categoryId: "makan-minum", walletId: "default", date: `${ini}-01`, createdAt: NOW, updatedAt: NOW, createdBy: "tamu", note: "Warung", ...over
});
function seed(transactions: object[], drafTransaksi: object[] = []) {
  localStorage.setItem(
    LOCAL_FINANCE_STORAGE_KEY,
    JSON.stringify({ schemaVersion: 2, transactions, config: { schemaVersion: 1, customCategories: [], budgets: {}, includeVaccineCosts: false }, savingsGoals: [], recurringRules: [], drafTransaksi, aturanKategori: [] })
  );
}
const buka = (hash: string) => {
  window.location.hash = hash;
  return render(<App />);
};
const berkas = (nama = "struk.jpg") => new File([new Uint8Array([255, 216, 255])], nama, { type: "image/jpeg" });
const pilihFoto = async (f = berkas()) => {
  fireEvent.change(await screen.findByLabelText("Foto struk", { selector: "input" }), { target: { files: [f] } });
  // Pemampatan berjalan async: tunggu selesai sebelum menekan Simpan
  await waitFor(() => expect(screen.queryByText("Memperkecil…")).toBeNull());
};
const bukaForm = async () => fireEvent.click((await screen.findAllByRole("button", { name: "Catat transaksi" }))[0]);
const isiBiasa = async (nominal: string) => {
  fireEvent.change(await screen.findByLabelText("Nominal"), { target: { value: nominal } });
  fireEvent.click(screen.getByRole("radio", { name: "Makan & Minum" }));
};

beforeEach(async () => {
  localStorage.clear();
  await toko().kosongkan();
  keluarga.status = "none";
  keluarga.canEditFinance = false;
  window.location.hash = "#/";
  vi.stubGlobal("fetch", vi.fn());
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("foto struk pada transaksi", () => {
  it("catat dengan foto: transaksi menyimpan fotoStrukId, foto ada di penyimpanan perangkat, tidak ada permintaan jaringan", async () => {
    buka("#/keuangan-keluarga/transaksi");
    await bukaForm();
    await isiBiasa("55000");
    await pilihFoto();
    expect(await screen.findByText("Foto akan disimpan bersama transaksi.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(blob().transactions).toHaveLength(1));
    const t = blob().transactions[0];
    expect(t.fotoStrukId).toMatch(/\S+/);
    expect((await toko().ambil("foto", t.fotoStrukId))?.data).toEqual(new Uint8Array([1, 2, 3, 4]));
    expect((await toko().ambil("thumb", t.fotoStrukId))?.data).toEqual(new Uint8Array([9, 8]));
    expect(await screen.findByText("Ada foto struk")).toBeInTheDocument();
    expect((globalThis.fetch as unknown as ReturnType<typeof vi.fn>)).not.toHaveBeenCalled();
  });

  it("tanpa foto: tanpa fotoStrukId; teks privasi dan tamu tampil di form", async () => {
    buka("#/keuangan-keluarga/transaksi");
    await bukaForm();
    expect(await screen.findByText(new RegExp(PESAN_STRUK.privasi))).toBeInTheDocument();
    expect(screen.getByText(new RegExp(PESAN_STRUK.tamu))).toBeInTheDocument();
    await isiBiasa("12000");
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(blob().transactions).toHaveLength(1));
    expect(blob().transactions[0].fotoStrukId).toBeUndefined();
  });

  it("foto tidak terbaca: pesan, tidak ada foto, transaksi tetap bisa disimpan", async () => {
    buka("#/keuangan-keluarga/transaksi");
    await bukaForm();
    await isiBiasa("12000");
    await pilihFoto(berkas("rusak.jpg"));
    expect(await screen.findByText(PESAN_STRUK.tidakTerbaca)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(blob().transactions).toHaveLength(1));
    expect(blob().transactions[0].fotoStrukId).toBeUndefined();
  });

  it("mengganti foto: foto lama dihapus dari penyimpanan; melepas foto: fotoStrukId hilang dan fotonya dihapus", async () => {
    await toko().simpan("thumb", { id: "lama", mime: "image/webp", data: new Uint8Array([1]) });
    await toko().simpan("foto", { id: "lama", mime: "image/webp", data: new Uint8Array([1]) });
    seed([tx("a", 50000, { fotoStrukId: "lama" })]);
    buka("#/keuangan-keluarga/transaksi");
    fireEvent.click(await screen.findByText("Warung"));
    await pilihFoto();
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(blob().transactions[0].fotoStrukId).not.toBe("lama"));
    const baru = blob().transactions[0].fotoStrukId;
    await waitFor(async () => expect(await toko().ambil("foto", "lama")).toBeUndefined());
    expect(await toko().ambil("foto", baru)).toBeDefined();

    fireEvent.click(await screen.findByText("Warung"));
    fireEvent.click(await screen.findByRole("button", { name: "Lepas foto" }));
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(blob().transactions[0].fotoStrukId).toBeUndefined());
    await waitFor(async () => expect(await toko().ambil("foto", baru)).toBeUndefined());
  });

  it("batas jumlah: sudah penuh, transaksi tetap tersimpan tanpa foto dan ada pesan", async () => {
    for (let i = 0; i < MAKS_FOTO_STRUK; i++) await toko().simpan("foto", { id: `f${i}`, mime: "image/webp", data: new Uint8Array([1]) });
    buka("#/keuangan-keluarga/transaksi");
    await bukaForm();
    await isiBiasa("30000");
    await pilihFoto();
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(blob().transactions).toHaveLength(1));
    expect(blob().transactions[0].fotoStrukId).toBeUndefined();
    expect(await screen.findByText(PESAN_STRUK.penuh)).toBeInTheDocument();
    expect(await toko().hitung("foto")).toBe(MAKS_FOTO_STRUK);
  });

  it("hapus transaksi: foto dihapus setelah jendela Urungkan; Urungkan mempertahankan foto", async () => {
    await toko().simpan("foto", { id: "p1", mime: "image/webp", data: new Uint8Array([1]) });
    await toko().simpan("foto", { id: "p2", mime: "image/webp", data: new Uint8Array([2]) });
    seed([tx("a", 50000, { fotoStrukId: "p1", note: "Satu" }), tx("b", 60000, { fotoStrukId: "p2", note: "Dua" })]);
    buka("#/keuangan-keluarga/transaksi");
    fireEvent.click(await screen.findByText("Satu"));
    vi.useFakeTimers({ shouldAdvanceTime: true });
    fireEvent.click(await screen.findByRole("button", { name: /Hapus/ }));
    const ya = screen.queryByRole("button", { name: /^(Ya, )?[Hh]apus$/ });
    if (ya) fireEvent.click(ya);
    await vi.waitFor(() => expect(blob().transactions.map((t: { id: string }) => t.id)).toEqual(["b"]));
    expect(await toko().ambil("foto", "p1")).toBeDefined(); // belum: jendela Urungkan
    await vi.advanceTimersByTimeAsync(10_500);
    await vi.waitFor(async () => expect(await toko().ambil("foto", "p1")).toBeUndefined());
    expect(await toko().ambil("foto", "p2")).toBeDefined();
  });
});

describe("foto struk pada draf", () => {
  const draf = (id: string) => ({ id, sumber: "tempel", tanggal: `${ini}-01`, nominal: 120000, jenis: "keluar", penyedia: "GoPay", merchant: "Toko Contoh", kategoriUsulan: "belanja-harian", status: "baru", createdAt: NOW, updatedAt: NOW, createdBy: "tamu", updatedBy: "tamu" });
  it("lampirkan foto ke draf, lalu konfirmasi: transaksi mendapat fotoStrukId yang sama", async () => {
    seed([], [draf("d1")]);
    buka("#/keuangan-keluarga/perlu-dicek");
    await pilihFoto();
    await waitFor(() => expect(blob().drafTransaksi[0].fotoStrukId).toMatch(/\S+/));
    const fotoId = blob().drafTransaksi[0].fotoStrukId;
    expect(await toko().ambil("foto", fotoId)).toBeDefined();
    fireEvent.click(within((await screen.findByLabelText(/Kategori untuk /)).closest("li") as HTMLElement).getByRole("button", { name: /^Catat / }));
    await waitFor(() => expect(blob().transactions).toHaveLength(1));
    expect(blob().transactions[0].fotoStrukId).toBe(fotoId);
    expect(await toko().ambil("foto", fotoId)).toBeDefined(); // foto tidak disalin dan tidak dihapus
  });
  it("melepas foto dari draf menghapus fotonya", async () => {
    await toko().simpan("foto", { id: "x1", mime: "image/webp", data: new Uint8Array([1]) });
    await toko().simpan("thumb", { id: "x1", mime: "image/webp", data: new Uint8Array([1]) });
    seed([], [{ ...draf("d2"), fotoStrukId: "x1" }]);
    buka("#/keuangan-keluarga/perlu-dicek");
    fireEvent.click(await screen.findByRole("button", { name: "Lepas foto" }));
    await waitFor(() => expect(blob().drafTransaksi[0].fotoStrukId).toBeUndefined());
    await waitFor(async () => expect(await toko().ambil("foto", "x1")).toBeUndefined());
  });
});
