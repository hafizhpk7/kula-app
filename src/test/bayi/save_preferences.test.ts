import { describe, it, expect, vi, beforeEach } from "vitest";

// R0.3 (temuan data): savePreferences mode keluarga tidak boleh menimpa `profiles` mode pribadi
// di users/{uid}/appData/current (dokumen yang sama).

const ref = { path: "users/u1/appData/current" };
const txn = { get: vi.fn(), update: vi.fn(), set: vi.fn() };
const setDocLangsung = vi.hoisted(() => vi.fn());

vi.mock("firebase/firestore", async (importOriginal) => {
  const asli = await importOriginal<typeof import("firebase/firestore")>();
  return {
    ...asli,
    doc: vi.fn(() => ref),
    setDoc: setDocLangsung,
    runTransaction: vi.fn(async (_db: unknown, fn: (t: typeof txn) => Promise<unknown>) => fn(txn))
  };
});

import { FamilyBayiRepository } from "../../modules/bayi/repository/FamilyBayiRepository";

describe("FamilyBayiRepository.savePreferences", () => {
  beforeEach(() => {
    txn.get.mockReset();
    txn.update.mockReset();
    txn.set.mockReset();
    setDocLangsung.mockReset();
  });

  it("dokumen sudah ada: hanya preferensi diperbarui, `profiles` tidak disentuh", async () => {
    txn.get.mockResolvedValue({ exists: () => true });
    await new FamilyBayiRepository("fam1", "u1", true).savePreferences("child-1", "FULL_BPJS");
    expect(txn.update).toHaveBeenCalledTimes(1);
    const [, data] = txn.update.mock.calls[0];
    expect(data).toMatchObject({ activeProfileId: "child-1", paymentMode: "FULL_BPJS" });
    expect(Object.keys(data).sort()).toEqual(["activeProfileId", "paymentMode", "updatedAt"]);
    expect(data).not.toHaveProperty("profiles");
    expect(txn.set).not.toHaveBeenCalled();
    expect(setDocLangsung).not.toHaveBeenCalled();
  });

  it("dokumen belum ada: dibuat lengkap (rules mewajibkan profiles), dengan profiles kosong", async () => {
    txn.get.mockResolvedValue({ exists: () => false });
    await new FamilyBayiRepository("fam1", "u1", false).savePreferences("child-2", "HYBRID");
    expect(txn.update).not.toHaveBeenCalled();
    expect(txn.set).toHaveBeenCalledTimes(1);
    const [, data] = txn.set.mock.calls[0];
    expect(data).toMatchObject({ ownerId: "u1", schemaVersion: 1, profiles: [], activeProfileId: "child-2", paymentMode: "HYBRID" });
  });
});
