import { describe, it, expect, beforeEach } from "vitest";
import { LocalRepository, LOCAL_FINANCE_STORAGE_KEY } from "../../modules/keuangan/repository/LocalRepository";
import { Transaction } from "../../modules/keuangan/types";

const NOW = "2026-11-30T08:00:00.000Z";
const tx = (over: Partial<Transaction> = {}): Transaction => ({ id: "t1", type: "expense", amount: 1000, categoryId: "keperluan-anak", walletId: "default", date: "2026-11-29", createdAt: NOW, updatedAt: NOW, ...over });

beforeEach(() => localStorage.clear());

describe("LocalRepository: anakId", () => {
  it("disimpan, dibaca kembali, diubah, dan dihapus lewat penulisan ulang; transaksi lama tanpa anakId tetap terbaca", async () => {
    const repo = new LocalRepository();
    await repo.upsertTransaction(tx({ anakId: "anak-1" }));
    await repo.upsertTransaction(tx({ id: "t2", amount: 2000 }));
    const baca = () => new Promise<Transaction[]>((ok) => { const u = repo.subscribeTransactions({ from: "2026-11-01", to: "2026-11-30" }, ok, () => {}); u(); });
    let semua = await baca();
    expect(semua.find((t) => t.id === "t1")?.anakId).toBe("anak-1");
    expect(semua.find((t) => t.id === "t2")?.anakId).toBeUndefined();
    await repo.upsertTransaction(tx({ anakId: "anak-2", updatedAt: "2026-11-30T09:00:00.000Z" }));
    await repo.upsertTransaction(tx({ id: "t2", amount: 2000, updatedAt: "2026-11-30T09:00:00.000Z" }));
    semua = await baca();
    expect(semua.find((t) => t.id === "t1")?.anakId).toBe("anak-2");
    await repo.upsertTransaction(tx({ updatedAt: "2026-11-30T10:00:00.000Z" }));
    semua = await baca();
    expect(semua.find((t) => t.id === "t1")?.anakId).toBeUndefined();
    expect(JSON.parse(localStorage.getItem(LOCAL_FINANCE_STORAGE_KEY)!).schemaVersion).toBe(2);
  });
});
