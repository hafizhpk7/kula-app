/**
 * Tes aturan Firestore untuk K7: field opsional `anakId` pada transaksi, mode pribadi (users/{uid}/financeTransactions)
 * dan mode keluarga (families/{fid}/financeTransactions: admin menulis, anggota membaca). Emulator: `npm run test:rules` (butuh Java).
 */
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { assertFails, assertSucceeds, initializeTestEnvironment, RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from "firebase/firestore";

const FID = "fam1";
const ADMIN = "admin1";
const MEMBER = "member1";
const U = "u1";
const NOW = "2026-11-30T08:00:00.000Z";
const LATER = "2026-11-30T09:00:00.000Z";

let env: RulesTestEnvironment;
const as = (uid: string) => env.authenticatedContext(uid).firestore();

const txPribadi = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: "t1", ownerId: U, type: "expense", amount: 85000, categoryId: "keperluan-anak", walletId: "default", date: "2026-11-29",
  createdAt: NOW, updatedAt: NOW, createdBy: U, ...over
});
const txKeluarga = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: "t1", familyId: FID, type: "expense", amount: 85000, categoryId: "keperluan-anak", walletId: "default", date: "2026-11-29",
  createdAt: NOW, updatedAt: NOW, createdBy: ADMIN, updatedBy: ADMIN, ...over
});
const uTx = (id = "t1") => `users/${U}/financeTransactions/${id}`;
const fTx = (id = "t1") => `families/${FID}/financeTransactions/${id}`;

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: "demo-growbang", firestore: { rules: readFileSync("firestore.rules", "utf8") } });
});
afterAll(async () => {
  await env.cleanup();
});
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, `families/${FID}`), { id: FID, name: "Keluarga uji", ownerId: ADMIN });
    await setDoc(doc(db, `families/${FID}/members/${ADMIN}`), { uid: ADMIN, role: "admin" });
    await setDoc(doc(db, `families/${FID}/members/${MEMBER}`), { uid: MEMBER, role: "member" });
  });
});

describe("anakId pada transaksi pribadi", () => {
  it("boleh ada (id sah) dan boleh tidak ada; transaksi lama tanpa anakId tetap lolos", async () => {
    await assertSucceeds(setDoc(doc(as(U), uTx("a")), txPribadi({ id: "a" })));
    await assertSucceeds(setDoc(doc(as(U), uTx("b")), txPribadi({ id: "b", anakId: "anak-1" })));
    await assertSucceeds(setDoc(doc(as(U), uTx("c")), txPribadi({ id: "c", anakId: "Baby_01:x" })));
    expect((await getDoc(doc(as(U), uTx("b")))).data()?.anakId).toBe("anak-1");
  });
  it("format salah ditolak: kosong, terlalu panjang, karakter terlarang, bukan teks", async () => {
    for (const anakId of ["", "a".repeat(129), "anak 1", "anak/1", "anak.1", 5, null, ["x"]]) {
      await assertFails(setDoc(doc(as(U), uTx()), txPribadi({ anakId })));
    }
    await assertSucceeds(setDoc(doc(as(U), uTx()), txPribadi({ anakId: "a".repeat(128) })));
  });
  it("field asing tetap ditolak (tidak ada data anak lain yang bisa menumpang)", async () => {
    for (const asing of [{ namaAnak: "Budi" }, { tanggalLahir: "2025-01-01" }, { anak: "x" }]) {
      await assertFails(setDoc(doc(as(U), uTx()), txPribadi({ anakId: "anak-1", ...asing })));
    }
  });
  it("label bisa diubah dan dihapus lewat penulisan ulang; milik orang lain tetap tertutup", async () => {
    await assertSucceeds(setDoc(doc(as(U), uTx()), txPribadi({ anakId: "anak-1" })));
    await assertSucceeds(setDoc(doc(as(U), uTx()), txPribadi({ anakId: "anak-2", updatedAt: LATER })));
    await assertSucceeds(setDoc(doc(as(U), uTx()), txPribadi({ updatedAt: LATER })));
    expect((await getDoc(doc(as(U), uTx()))).data()?.anakId).toBeUndefined();
    await assertFails(getDoc(doc(as("u2"), uTx())));
    await assertFails(setDoc(doc(as("u2"), uTx()), txPribadi({ ownerId: "u2", anakId: "anak-1" })));
  });
});

describe("anakId pada transaksi keluarga", () => {
  it("admin menulis, anggota membaca, anggota biasa tidak bisa menulis", async () => {
    await assertSucceeds(setDoc(doc(as(ADMIN), fTx()), txKeluarga({ anakId: "anak-1" })));
    expect((await getDoc(doc(as(MEMBER), fTx()))).data()?.anakId).toBe("anak-1");
    await assertFails(setDoc(doc(as(MEMBER), fTx("m1")), txKeluarga({ id: "m1", createdBy: MEMBER, updatedBy: MEMBER, anakId: "anak-1" })));
    await assertFails(updateDoc(doc(as(MEMBER), fTx()), { anakId: "anak-2", updatedBy: MEMBER, updatedAt: LATER }));
    await assertFails(deleteDoc(doc(as(MEMBER), fTx())));
  });
  it("tanpa anakId lolos; format salah dan field asing ditolak", async () => {
    await assertSucceeds(setDoc(doc(as(ADMIN), fTx("a")), txKeluarga({ id: "a" })));
    for (const anakId of ["", "a".repeat(129), "anak 1", 7]) await assertFails(setDoc(doc(as(ADMIN), fTx()), txKeluarga({ anakId })));
    await assertFails(setDoc(doc(as(ADMIN), fTx()), txKeluarga({ anakId: "anak-1", namaAnak: "Budi" })));
  });
  it("admin bisa mengubah dan menghapus label; createdBy dan createdAt tetap tidak boleh berubah", async () => {
    await assertSucceeds(setDoc(doc(as(ADMIN), fTx()), txKeluarga({ anakId: "anak-1" })));
    await assertSucceeds(setDoc(doc(as(ADMIN), fTx()), txKeluarga({ anakId: "anak-2", updatedAt: LATER })));
    await assertSucceeds(setDoc(doc(as(ADMIN), fTx()), txKeluarga({ updatedAt: LATER })));
    await assertFails(setDoc(doc(as(ADMIN), fTx()), txKeluarga({ anakId: "anak-1", createdBy: "orang-lain", updatedAt: LATER })));
    await assertFails(setDoc(doc(as(ADMIN), fTx()), txKeluarga({ anakId: "anak-1", createdAt: LATER })));
  });
});
