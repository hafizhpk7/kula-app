import { describe, it, expect, beforeEach } from "vitest";
import { BATAS_STRUK, bolehTambahStruk, MAKS_FOTO_STRUK } from "../../modules/keuangan/struk/batas";
import { LayananStrukTamu } from "../../modules/keuangan/struk/layanan";
import { TokoFotoMemori } from "../../modules/bayi/momen/foto/tokoLokal";
import { BATAS_FOTO } from "../../modules/bayi/momen/foto/kompres";
import { LocalRepository, LOCAL_FINANCE_STORAGE_KEY } from "../../modules/keuangan/repository/LocalRepository";
import { readFileSync } from "node:fs";

const foto = (id: string) => ({ id, mime: "image/webp" as const, foto: new Uint8Array([1, 2, 3]), thumb: new Uint8Array([9]), lebar: 100, tinggi: 80 });

describe("batas foto struk", () => {
  it("lebih kecil dari foto momen dan sama dengan firestore.rules", () => {
    expect(BATAS_STRUK.fotoByte).toBeLessThan(BATAS_FOTO.fotoByte);
    expect(BATAS_STRUK.thumbByte).toBeLessThan(BATAS_FOTO.thumbByte);
    const rules = readFileSync("firestore.rules", "utf8");
    const blok = rules.slice(rules.indexOf("function isValidStrukFoto("), rules.indexOf("function isValidAturanKategori"));
    expect(blok).toContain(`data.thumb.size() <= ${BATAS_STRUK.thumbByte}`);
    expect(blok).toContain(`data.ukuran is int && data.ukuran > 0 && data.ukuran <= ${BATAS_STRUK.fotoByte}`);
    expect(blok).toContain(`data.foto.size() <= ${BATAS_STRUK.fotoByte}`);
  });
  it("pagar jumlah: boleh sampai MAKS_FOTO_STRUK, lalu tidak", () => {
    expect(bolehTambahStruk(MAKS_FOTO_STRUK - 1)).toBe(true);
    expect(bolehTambahStruk(MAKS_FOTO_STRUK)).toBe(false);
    expect(MAKS_FOTO_STRUK).toBe(60);
  });
});

describe("LayananStrukTamu", () => {
  let toko: TokoFotoMemori;
  let l: LayananStrukTamu;
  beforeEach(() => {
    toko = new TokoFotoMemori();
    l = new LayananStrukTamu(toko);
  });
  it("simpan, baca thumbnail dan foto penuh, hitung, hapus satu, dan hapus semua", async () => {
    expect(l.tersinkron).toBe(false);
    await l.simpan(foto("a"));
    await l.simpan(foto("b"));
    expect(await l.jumlah()).toBe(2);
    const t = await l.thumb(["a", "b", "tidak-ada"]);
    expect([...t.keys()].sort()).toEqual(["a", "b"]);
    expect((await l.foto("a"))?.data).toEqual(new Uint8Array([1, 2, 3]));
    await l.hapus("a");
    expect(await l.foto("a")).toBeUndefined();
    expect(await l.jumlah()).toBe(1);
    await l.hapusSemua();
    expect(await l.jumlah()).toBe(0);
  });
});

describe("LocalRepository: fotoStrukId pada transaksi dan draf", () => {
  beforeEach(() => localStorage.clear());
  const NOW = "2026-11-30T08:00:00.000Z";
  it("transaksi menyimpan dan membuang fotoStrukId; blob tetap versi 2", async () => {
    const repo = new LocalRepository();
    await repo.upsertTransaction({ id: "t1", type: "expense", amount: 1000, categoryId: "makan-minum", walletId: "default", date: "2026-11-29", createdAt: NOW, updatedAt: NOW, fotoStrukId: "f1" });
    expect(JSON.parse(localStorage.getItem(LOCAL_FINANCE_STORAGE_KEY)!).transactions[0].fotoStrukId).toBe("f1");
    await repo.upsertTransaction({ id: "t1", type: "expense", amount: 1000, categoryId: "makan-minum", walletId: "default", date: "2026-11-29", createdAt: NOW, updatedAt: NOW });
    expect(JSON.parse(localStorage.getItem(LOCAL_FINANCE_STORAGE_KEY)!).transactions[0].fotoStrukId).toBeUndefined();
    expect(JSON.parse(localStorage.getItem(LOCAL_FINANCE_STORAGE_KEY)!).schemaVersion).toBe(2);
  });
  it("draf: lampirkan, ganti, lepas (null), dan tidak bisa diubah setelah dikonfirmasi", async () => {
    localStorage.setItem(LOCAL_FINANCE_STORAGE_KEY, JSON.stringify({ schemaVersion: 2, transactions: [], config: { schemaVersion: 1, customCategories: [], budgets: {}, includeVaccineCosts: false }, savingsGoals: [], recurringRules: [], aturanKategori: [], drafTransaksi: [{ id: "d1", sumber: "tempel", tanggal: "2026-11-25", nominal: 5000, jenis: "keluar", penyedia: "GoPay", status: "baru", createdAt: NOW, updatedAt: NOW, createdBy: "tamu", updatedBy: "tamu" }] }));
    const repo = new LocalRepository();
    const baca = () => JSON.parse(localStorage.getItem(LOCAL_FINANCE_STORAGE_KEY)!).drafTransaksi[0];
    await repo.ubahDraf("d1", { fotoStrukId: "f1" });
    expect(baca().fotoStrukId).toBe("f1");
    await repo.ubahDraf("d1", { fotoStrukId: "f2" });
    expect(baca().fotoStrukId).toBe("f2");
    await repo.ubahDraf("d1", { kategoriUsulan: "makan-minum" });
    expect(baca().fotoStrukId).toBe("f2"); // tidak disebut = tidak berubah
    await repo.ubahDraf("d1", { fotoStrukId: null });
    expect("fotoStrukId" in baca()).toBe(false);
    await repo.ubahDraf("d1", { fotoStrukId: "f3" });
    await repo.konfirmasiDraf("d1", { id: "tx-d1", type: "expense", amount: 5000, categoryId: "makan-minum", walletId: "default", date: "2026-11-25", createdAt: NOW, updatedAt: NOW, fotoStrukId: "f3" });
    await expect(repo.ubahDraf("d1", { fotoStrukId: null })).rejects.toThrow();
    expect(JSON.parse(localStorage.getItem(LOCAL_FINANCE_STORAGE_KEY)!).transactions[0].fotoStrukId).toBe("f3");
  });
});
