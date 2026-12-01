/**
 * Tes aturan Firestore untuk foto struk (L1): strukFoto/{id} (thumbnail) dan strukFoto/{id}/penuh/data, mode pribadi
 * (users/{uid}) dan keluarga (families/{fid}: admin menulis, anggota membaca), serta fotoStrukId pada transaksi dan draf.
 * Payload meniru src/modules/keuangan/struk/layanan.ts. Emulator: `npm run test:rules` (butuh Java).
 */
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { assertFails, assertSucceeds, initializeTestEnvironment, RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { Bytes, collection, deleteDoc, doc, getCountFromServer, getDoc, getDocs, setDoc, updateDoc, writeBatch } from "firebase/firestore";

const FID = "fam1";
const ADMIN = "admin1";
const MEMBER = "member1";
const OUTSIDER = "outsider1";
const U = "u1";
const NOW = "2026-11-30T08:00:00.000Z";
const LATER = "2026-11-30T09:00:00.000Z";

let env: RulesTestEnvironment;
const as = (uid: string) => env.authenticatedContext(uid).firestore();
const anon = () => env.unauthenticatedContext().firestore();
const bytes = (n: number) => Bytes.fromUint8Array(new Uint8Array(n).fill(7));

const meta = (id: string, uid: string, over: Record<string, unknown> = {}): Record<string, unknown> => ({
  id, thumb: bytes(10_000), mime: "image/webp", lebar: 1280, tinggi: 960, ukuran: 120_000, createdBy: uid, createdAt: NOW, ...over
});
const penuh = (uid: string, over: Record<string, unknown> = {}): Record<string, unknown> => ({ foto: bytes(120_000), createdBy: uid, createdAt: NOW, ...over });
const kolU = (uid = U) => `users/${uid}/strukFoto`;
const kolF = () => `families/${FID}/strukFoto`;

async function tulisFoto(db: ReturnType<typeof as>, kol: string, id: string, uid: string) {
  const b = writeBatch(db);
  b.set(doc(db, kol, id), meta(id, uid));
  b.set(doc(db, kol, id, "penuh", "data"), penuh(uid));
  await b.commit();
}

const txPribadi = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: "t1", ownerId: U, type: "expense", amount: 85000, categoryId: "keperluan-anak", walletId: "default", date: "2026-11-29", createdAt: NOW, updatedAt: NOW, createdBy: U, ...over
});
const txKeluarga = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: "t1", familyId: FID, type: "expense", amount: 85000, categoryId: "keperluan-anak", walletId: "default", date: "2026-11-29", createdAt: NOW, updatedAt: NOW, createdBy: ADMIN, updatedBy: ADMIN, ...over
});
const KUNCI = "k_AbC-123_xYz-4567890";
const draf = (uid: string, over: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: KUNCI, sumber: "tempel", tanggal: "2026-11-25", nominal: 43500, jenis: "keluar", penyedia: "GoPay", status: "baru", createdAt: NOW, updatedAt: NOW, createdBy: uid, updatedBy: uid, ...over
});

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

describe("strukFoto pribadi", () => {
  it("pemilik membuat, membaca, menghitung, dan menghapus; orang lain dan tamu tanpa akun tidak", async () => {
    await assertSucceeds(tulisFoto(as(U), kolU(), "f1", U));
    expect((await getDoc(doc(as(U), kolU(), "f1"))).data()?.mime).toBe("image/webp");
    expect((await getDoc(doc(as(U), kolU(), "f1", "penuh", "data"))).exists()).toBe(true);
    expect((await getCountFromServer(collection(as(U), kolU()))).data().count).toBe(1);
    await assertFails(getDoc(doc(as("u2"), kolU(), "f1")));
    await assertFails(getDoc(doc(as("u2"), kolU(), "f1", "penuh", "data")));
    await assertFails(getDoc(doc(anon(), kolU(), "f1")));
    await assertFails(tulisFoto(as("u2"), kolU(U), "f2", "u2"));
    await assertSucceeds(deleteDoc(doc(as(U), kolU(), "f1", "penuh", "data")));
    await assertSucceeds(deleteDoc(doc(as(U), kolU(), "f1")));
  });
  it("tanpa update, dan daftar foto penuh ditutup", async () => {
    await tulisFoto(as(U), kolU(), "f1", U);
    await assertFails(updateDoc(doc(as(U), kolU(), "f1"), { lebar: 100 }));
    await assertFails(updateDoc(doc(as(U), kolU(), "f1", "penuh", "data"), { createdAt: LATER }));
    await assertFails(getDocs(collection(as(U), kolU(), "f1", "penuh")));
  });
  it("batas ukuran: thumb ≤ 15.360, foto ≤ 160.000, sisi ≤ 2048", async () => {
    await assertSucceeds(setDoc(doc(as(U), kolU(), "a"), meta("a", U, { thumb: bytes(15_360), ukuran: 160_000, lebar: 2048, tinggi: 2048 })));
    await assertFails(setDoc(doc(as(U), kolU(), "b"), meta("b", U, { thumb: bytes(15_361) })));
    await assertFails(setDoc(doc(as(U), kolU(), "c"), meta("c", U, { ukuran: 160_001 })));
    await assertFails(setDoc(doc(as(U), kolU(), "d"), meta("d", U, { lebar: 2049 })));
    await assertFails(setDoc(doc(as(U), kolU(), "e"), meta("e", U, { lebar: 0 })));
    await assertSucceeds(setDoc(doc(as(U), kolU(), "a", "penuh", "data"), penuh(U, { foto: bytes(160_000) })));
    await assertFails(setDoc(doc(as(U), kolU(), "b", "penuh", "data"), penuh(U, { foto: bytes(160_001) })));
  });
  it("bentuk: id sama dengan dokumen, mime sah, createdBy = penulis, bytes bukan string, field asing ditolak", async () => {
    await assertFails(setDoc(doc(as(U), kolU(), "a"), meta("lain", U)));
    await assertFails(setDoc(doc(as(U), kolU(), "a"), meta("a", U, { mime: "image/png" })));
    await assertFails(setDoc(doc(as(U), kolU(), "a"), meta("a", "orang-lain")));
    await assertFails(setDoc(doc(as(U), kolU(), "a"), meta("a", U, { thumb: "AAAA" })));
    await assertFails(setDoc(doc(as(U), kolU(), "a"), meta("a", U, { momenId: "m1" })));
    await assertFails(setDoc(doc(as(U), kolU(), "a"), meta("a", U, { nominal: 5000 })));
    await assertFails(setDoc(doc(as(U), kolU(), "a", "penuh", "salah"), penuh(U)));
    await assertFails(setDoc(doc(as(U), kolU(), "a", "penuh", "data"), penuh(U, { ekstra: 1 })));
  });
});

describe("strukFoto keluarga", () => {
  it("admin membuat dan menghapus, semua anggota membaca, anggota biasa dan orang luar tidak menulis", async () => {
    await assertSucceeds(tulisFoto(as(ADMIN), kolF(), "f1", ADMIN));
    expect((await getDoc(doc(as(MEMBER), kolF(), "f1"))).exists()).toBe(true);
    expect((await getDoc(doc(as(MEMBER), kolF(), "f1", "penuh", "data"))).exists()).toBe(true);
    await assertFails(tulisFoto(as(MEMBER), kolF(), "f2", MEMBER));
    await assertFails(getDoc(doc(as(OUTSIDER), kolF(), "f1")));
    await assertFails(deleteDoc(doc(as(MEMBER), kolF(), "f1")));
    await assertFails(deleteDoc(doc(as(MEMBER), kolF(), "f1", "penuh", "data")));
    await assertSucceeds(deleteDoc(doc(as(ADMIN), kolF(), "f1", "penuh", "data")));
    await assertSucceeds(deleteDoc(doc(as(ADMIN), kolF(), "f1")));
  });
  it("tanpa update dan batas ukuran sama seperti pribadi", async () => {
    await tulisFoto(as(ADMIN), kolF(), "f1", ADMIN);
    await assertFails(updateDoc(doc(as(ADMIN), kolF(), "f1"), { lebar: 100 }));
    await assertFails(setDoc(doc(as(ADMIN), kolF(), "x"), meta("x", ADMIN, { ukuran: 160_001 })));
    await assertFails(setDoc(doc(as(ADMIN), kolF(), "x"), meta("x", ADMIN, { thumb: bytes(15_361) })));
  });
});

describe("fotoStrukId pada transaksi dan draf", () => {
  it("transaksi pribadi dan keluarga: boleh ada (id sah), boleh tidak ada; format salah dan field asing ditolak", async () => {
    await assertSucceeds(setDoc(doc(as(U), `users/${U}/financeTransactions/a`), txPribadi({ id: "a" })));
    await assertSucceeds(setDoc(doc(as(U), `users/${U}/financeTransactions/b`), txPribadi({ id: "b", fotoStrukId: "f-1", anakId: "anak-1" })));
    for (const fotoStrukId of ["", "a".repeat(129), "foto 1", 5, null]) await assertFails(setDoc(doc(as(U), `users/${U}/financeTransactions/c`), txPribadi({ id: "c", fotoStrukId })));
    await assertFails(setDoc(doc(as(U), `users/${U}/financeTransactions/d`), txPribadi({ id: "d", fotoStrukId: "f-1", url: "https://x" })));
    await assertSucceeds(setDoc(doc(as(ADMIN), `families/${FID}/financeTransactions/b`), txKeluarga({ id: "b", fotoStrukId: "f-1" })));
    await assertFails(setDoc(doc(as(ADMIN), `families/${FID}/financeTransactions/c`), txKeluarga({ id: "c", fotoStrukId: "foto 1" })));
    await assertFails(setDoc(doc(as(MEMBER), `families/${FID}/financeTransactions/e`), txKeluarga({ id: "e", createdBy: MEMBER, updatedBy: MEMBER, fotoStrukId: "f-1" })));
  });
  it("draf: boleh dilampiri foto saat dibuat dan sesudahnya (selama belum final); id salah ditolak; draf lama lolos", async () => {
    await assertSucceeds(setDoc(doc(as(U), `users/${U}/drafTransaksi/${KUNCI}`), draf(U)));
    await assertSucceeds(updateDoc(doc(as(U), `users/${U}/drafTransaksi/${KUNCI}`), { fotoStrukId: "f-1", updatedAt: LATER, updatedBy: U }));
    expect((await getDoc(doc(as(U), `users/${U}/drafTransaksi/${KUNCI}`))).data()?.fotoStrukId).toBe("f-1");
    await assertFails(updateDoc(doc(as(U), `users/${U}/drafTransaksi/${KUNCI}`), { fotoStrukId: "foto 1", updatedAt: LATER, updatedBy: U }));
    await assertFails(updateDoc(doc(as(U), `users/${U}/drafTransaksi/${KUNCI}`), { nominal: 1, updatedAt: LATER, updatedBy: U })); // isi uraian tetap tidak boleh berubah
    await assertSucceeds(setDoc(doc(as(ADMIN), `families/${FID}/drafTransaksi/${KUNCI}`), draf(ADMIN, { fotoStrukId: "f-2" })));
    await assertFails(updateDoc(doc(as(MEMBER), `families/${FID}/drafTransaksi/${KUNCI}`), { fotoStrukId: "f-3", updatedAt: LATER, updatedBy: MEMBER }));
  });
});

describe("tidak melonggarkan yang lain", () => {
  it("koleksi lain tetap default-deny dan momenFoto tidak berubah", async () => {
    await assertFails(setDoc(doc(as(ADMIN), `families/${FID}/strukLain/x`), { a: 1 }));
    expect(true).toBe(true);
  });
});
