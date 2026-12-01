/**
 * Tes aturan Firestore untuk users/{uid}/appData/current, dokumen yang dipakai bersama oleh mode pribadi
 * (profiles berisi data anak) dan mode keluarga (hanya preferensi). Jalur transaksi savePreferences
 * (FamilyBayiRepository) harus lolos: update tanpa menyentuh `profiles`, dan create dengan `profiles: []`.
 * Dijalankan dengan emulator: `npm run test:rules` (butuh Java).
 */
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { assertFails, assertSucceeds, initializeTestEnvironment, RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, runTransaction, setDoc } from "firebase/firestore";

const U = "u1";
const NOW = "2026-11-20T08:00:00.000Z";
const path = (uid = U) => `users/${uid}/appData/current`;

let env: RulesTestEnvironment;
const as = (uid: string) => env.authenticatedContext(uid).firestore();

const profilPribadi = [{ id: "child-1", panggilan: "Kiko", tanggalLahir: "2026-05-14" }];

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: "demo-growbang", firestore: { rules: readFileSync("firestore.rules", "utf8") } });
});
afterAll(async () => {
  await env.cleanup();
});
beforeEach(async () => {
  await env.clearFirestore();
});

/** Persis isi transaksi di FamilyBayiRepository.savePreferences. */
async function savePreferences(uid: string, activeProfileId: string, paymentMode: string) {
  const db = as(uid);
  const ref = doc(db, path(uid));
  await runTransaction(db, async (txn) => {
    const snap = await txn.get(ref);
    const updatedAt = NOW;
    if (snap.exists()) {
      txn.update(ref, { activeProfileId, paymentMode, updatedAt });
    } else {
      txn.set(ref, { ownerId: uid, schemaVersion: 1, profiles: [], activeProfileId, paymentMode, updatedAt });
    }
  });
}

describe("appData/current: savePreferences mode keluarga", () => {
  it("dokumen pribadi sudah ada: preferensi berubah dan profiles tetap utuh", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), path()), {
        ownerId: U,
        schemaVersion: 1,
        profiles: profilPribadi,
        activeProfileId: "child-1",
        paymentMode: "HYBRID",
        updatedAt: NOW
      });
    });
    await assertSucceeds(savePreferences(U, "child-1", "FULL_BPJS"));
    const d = (await getDoc(doc(as(U), path()))).data()!;
    expect(d.paymentMode).toBe("FULL_BPJS");
    expect(d.profiles).toEqual(profilPribadi);
    expect(d.ownerId).toBe(U);
  });

  it("pengguna keluarga tanpa dokumen: dibuat dengan profiles kosong", async () => {
    await assertSucceeds(savePreferences(U, "child-9", "HYBRID"));
    const d = (await getDoc(doc(as(U), path()))).data()!;
    expect(d.profiles).toEqual([]);
    expect(d.activeProfileId).toBe("child-9");
  });

  it("paymentMode di luar tiga nilai ditolak, dan akun lain tidak bisa menulis dokumen ini", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), path()), { ownerId: U, schemaVersion: 1, profiles: profilPribadi, updatedAt: NOW });
    });
    await assertFails(savePreferences(U, "child-1", "GRATIS"));
    await assertFails(setDoc(doc(as("u2"), path()), { ownerId: "u2", schemaVersion: 1, profiles: [], updatedAt: NOW }));
    await assertFails(getDoc(doc(as("u2"), path())));
  });
});
