import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { adalahAppPendamping, putuskanPindah, salurkanAntrean } from "../../modules/keuangan/android";
import type { ButirAntrean } from "../../modules/keuangan/android";
import { alasanMasukanTidakSah, MasukanDraf } from "../../modules/keuangan/draf/bangun";
import { idAturan } from "../../modules/keuangan/draf/aturan";
import { idTemplat, buatTemplat } from "../../modules/keuangan/tangkap";
import type { TemplatPenyedia } from "../../modules/keuangan/types";

// Jembatan plugin native ke Perlu dicek (NA1). Plugin dan penyimpanan diganti tiruan; fixture SINTETIS yang sama dengan K4a.
const data = JSON.parse(readFileSync("docs/keuangan/contoh-notif/notif-sintetis.json", "utf8"));
const kasus: any[] = data.kasus;
const SEKARANG = new Date("2026-11-26T06:00:00Z");

class PluginTiruan {
  antrean: ButirAntrean[] = [];
  dihapus: string[] = [];
  async ambilAntrean() {
    return { butir: this.antrean.map((b) => ({ ...b })) };
  }
  async hapusButir(a: { id: string[] }) {
    this.dihapus.push(...a.id);
    this.antrean = this.antrean.filter((b) => !a.id.includes(b.id));
  }
}

const butir = (id: string, judul: string, isi: string, waktu: Date | null = SEKARANG, label = "Dompet Uji"): ButirAntrean => ({ id, paket: "com.contoh.dompet", label, judul, isi, waktu: waktu ? waktu.getTime() : 0 });

function tambahDrafTiruan() {
  const simpan: MasukanDraf[] = [];
  const fn = vi.fn(async (m: MasukanDraf[]) => {
    simpan.push(...m);
    return { baru: m.length, duplikat: 0, tidakSah: 0 };
  });
  return { fn, simpan };
}

let konsol: ReturnType<typeof vi.spyOn>[] = [];
beforeEach(() => {
  konsol = (["log", "info", "warn", "error", "debug"] as const).map((k) => vi.spyOn(console, k).mockImplementation(() => {}));
});
afterEach(() => konsol.forEach((s) => s.mockRestore()));

describe("salurkanAntrean: seluruh fixture", () => {
  it("setiap kasus catat (bukan pindah) menjadi draf android yang sah dengan arah, nominal, dan merchant sesuai harapan", async () => {
    const p = new PluginTiruan();
    const harapan = new Map<string, any>();
    // Satu per satu (waktu berbeda hari) supaya tidak saling menjadi duplikat
    const t = tambahDrafTiruan();
    for (const k of kasus) {
      if (k.harapan.tindakan !== "catat" || k.harapan.arah === "pindah") continue;
      p.antrean = [butir(k.id, k.judul, k.isi, null)];
      await salurkanAntrean({ plugin: p, tambahDraf: t.fn, sekarang: SEKARANG });
      harapan.set(k.id, k.harapan);
    }
    expect(t.simpan).toHaveLength(harapan.size);
    const ids = [...harapan.keys()];
    t.simpan.forEach((m, i) => {
      const h = harapan.get(ids[i]);
      expect(m.sumber, ids[i]).toBe("android");
      expect(m.jenis, ids[i]).toBe(h.arah === "masuk" ? "masuk" : "keluar");
      expect(m.nominal, ids[i]).toBe(h.nominal);
      expect(m.merchant, ids[i]).toBe(h.merchant);
      expect(m.penyedia).toBe("Dompet Uji");
      expect(alasanMasukanTidakSah(m), ids[i]).toBeNull();
      expect(m.batchId?.startsWith("android-")).toBe(true);
    });
    expect(p.antrean).toEqual([]); // semua sudah dihapus dari antrean
  });

  it("kasus yang harus diabaikan atau menunggu tidak menjadi draf, tetapi tetap dihapus dari antrean", async () => {
    const p = new PluginTiruan();
    p.antrean = kasus.filter((k) => k.harapan.tindakan === "abaikan" || k.harapan.tindakan === "tunggu").map((k) => butir(k.id, k.judul, k.isi, null));
    const t = tambahDrafTiruan();
    const r = await salurkanAntrean({ plugin: p, tambahDraf: t.fn, sekarang: SEKARANG });
    expect(t.fn).not.toHaveBeenCalled();
    expect(r.draf).toBe(0);
    expect(r.dibuang + r.tunggu).toBe(r.dibaca);
    expect(r.tunggu).toBe(1);
    expect(p.antrean).toEqual([]);
  });

  it("OTP tidak meninggalkan jejak: tidak ada di draf, antrean, ringkasan, atau konsol", async () => {
    const p = new PluginTiruan();
    p.antrean = [butir("o1", "Kode verifikasi", "Kode OTP kamu 482913. Jangan bagikan ke siapa pun."), butir("o2", "Verifikasi masuk", "482913 adalah kode DANA kamu. Berlaku 5 menit.")];
    const t = tambahDrafTiruan();
    const r = await salurkanAntrean({ plugin: p, tambahDraf: t.fn, sekarang: SEKARANG });
    expect(r).toMatchObject({ dibaca: 2, draf: 0, dibuang: 2 });
    expect(JSON.stringify({ r, simpan: t.simpan, antrean: p.antrean })).not.toContain("482913");
    const log = konsol.flatMap((s) => s.mock.calls).map((c) => c.map(String).join(" ")).join("\n");
    expect(log).not.toContain("482913");
    expect(p.antrean).toEqual([]);
  });

  it("top up (kemungkinan pindah dana) tidak menjadi draf otomatis dan TETAP di antrean sampai pengguna memutuskan", async () => {
    const p = new PluginTiruan();
    p.antrean = [butir("t1", "Top up berhasil", "Top up Rp 200.000 dari Bank Contoh berhasil."), butir("t2", "Pembayaran berhasil", "Kamu bayar Rp50.000 ke Toko Contoh.")];
    const t = tambahDrafTiruan();
    const r = await salurkanAntrean({ plugin: p, tambahDraf: t.fn, sekarang: SEKARANG });
    expect(r).toMatchObject({ butuhArah: 1, draf: 1 });
    expect(r.pindah).toHaveLength(1);
    expect(r.pindah[0]).toMatchObject({ id: "t1", label: "Dompet Uji", draf: { nominal: 200000, arah: "pindah", tanda: "mungkin-pindah-dana" } });
    expect(p.antrean.map((b) => b.id)).toEqual(["t1"]); // hanya yang diputuskan yang dihapus
    expect(t.simpan).toHaveLength(1);
  });

  it("keputusan pindah dana: catat sebagai pengeluaran atau pemasukan menjadi draf lalu butir dihapus; abaikan hanya menghapus", async () => {
    const p = new PluginTiruan();
    p.antrean = [butir("t1", "Top up berhasil", "Top up Rp 200.000 dari Bank Contoh berhasil."), butir("t3", "Transfer Berhasil", "Transfer ke GOPAY TOPUP Rp200.000 berhasil.")];
    const t = tambahDrafTiruan();
    const r = await salurkanAntrean({ plugin: p, tambahDraf: t.fn, sekarang: SEKARANG });
    expect(r.pindah).toHaveLength(2);
    await putuskanPindah(r.pindah[0], "masuk", { plugin: p, tambahDraf: t.fn, sekarang: SEKARANG });
    expect(t.simpan).toHaveLength(1);
    expect(t.simpan[0]).toMatchObject({ jenis: "masuk", nominal: 200000, sumber: "android", penyedia: "Dompet Uji" });
    expect(alasanMasukanTidakSah(t.simpan[0])).toBeNull();
    await putuskanPindah(r.pindah[1], null, { plugin: p, tambahDraf: t.fn, sekarang: SEKARANG });
    expect(t.simpan).toHaveLength(1);
    expect(p.antrean).toEqual([]);
  });

  it("keputusan pindah dana: penyimpanan gagal = butir tidak dihapus", async () => {
    const p = new PluginTiruan();
    p.antrean = [butir("t1", "Top up berhasil", "Top up Rp 200.000 dari Bank Contoh berhasil.")];
    const r = await salurkanAntrean({ plugin: p, tambahDraf: async () => ({ baru: 0, duplikat: 0, tidakSah: 0 }), sekarang: SEKARANG });
    await expect(putuskanPindah(r.pindah[0], "keluar", { plugin: p, tambahDraf: async () => { throw new Error("offline"); }, sekarang: SEKARANG })).rejects.toThrow("offline");
    expect(p.antrean).toHaveLength(1);
  });

  it("struk kedua untuk pembayaran yang sama (dalam 10 menit) dihitung duplikat, bukan draf kedua", async () => {
    const p = new PluginTiruan();
    const a = kasus.find((k) => k.id === "gopay-bayar-makan-01");
    const b = kasus.find((k) => k.id === "gopay-struk-duplikat-01");
    p.antrean = [butir("a", a.judul, a.isi, new Date(a.waktu)), butir("b", b.judul, b.isi, new Date(b.waktu))];
    const t = tambahDrafTiruan();
    const r = await salurkanAntrean({ plugin: p, tambahDraf: t.fn, sekarang: new Date("2026-11-26T06:00:00Z") });
    expect(r).toMatchObject({ dibaca: 2, draf: 1, duplikat: 1 });
    expect(t.simpan).toHaveLength(1);
  });

  it("butir diurut dari yang terlama, jadi notifikasi pertama yang menang pada duplikat", async () => {
    const p = new PluginTiruan();
    const a = kasus.find((k) => k.id === "gopay-bayar-makan-01");
    const b = kasus.find((k) => k.id === "gopay-struk-duplikat-01");
    p.antrean = [butir("baru", b.judul, b.isi, new Date(b.waktu)), butir("lama", a.judul, a.isi, new Date(a.waktu))];
    const t = tambahDrafTiruan();
    await salurkanAntrean({ plugin: p, tambahDraf: t.fn, sekarang: SEKARANG });
    expect(t.simpan[0].jam).toBe("12:31");
  });
});

describe("salurkanAntrean: keandalan", () => {
  it("penyimpanan gagal: melempar, dan TIDAK ada butir yang dihapus (dicoba lagi nanti)", async () => {
    const p = new PluginTiruan();
    p.antrean = [butir("x1", "Pembayaran berhasil", "Kamu bayar Rp50.000 ke Toko Contoh.")];
    const gagal = vi.fn(async () => {
      throw new Error("offline");
    });
    await expect(salurkanAntrean({ plugin: p, tambahDraf: gagal, sekarang: SEKARANG })).rejects.toThrow("offline");
    expect(p.dihapus).toEqual([]);
    expect(p.antrean).toHaveLength(1);
  });

  it("antrean kosong: tidak memanggil penyimpanan dan tidak menghapus apa pun", async () => {
    const p = new PluginTiruan();
    const t = tambahDrafTiruan();
    expect(await salurkanAntrean({ plugin: p, tambahDraf: t.fn, sekarang: SEKARANG })).toMatchObject({ dibaca: 0, draf: 0 });
    expect(t.fn).not.toHaveBeenCalled();
    expect(p.dihapus).toEqual([]);
  });

  it("hasil dari penyimpanan (duplikat K2, tidak sah) ikut dihitung", async () => {
    const p = new PluginTiruan();
    p.antrean = [butir("x1", "Pembayaran berhasil", "Kamu bayar Rp50.000 ke Toko Contoh.")];
    const r = await salurkanAntrean({ plugin: p, tambahDraf: async () => ({ baru: 0, duplikat: 1, tidakSah: 0 }), sekarang: SEKARANG });
    expect(r).toMatchObject({ draf: 0, duplikat: 1 });
    expect(p.antrean).toEqual([]);
  });

  it("waktu notifikasi tidak masuk akal (0 atau jauh di masa depan) diganti waktu sekarang, tanpa jam", async () => {
    const p = new PluginTiruan();
    p.antrean = [butir("w1", "Pembayaran berhasil", "Kamu bayar Rp50.000 ke Toko Contoh.", null), butir("w2", "Pembayaran berhasil", "Kamu bayar Rp51.000 ke Toko Contoh.", new Date("2030-01-01T00:00:00Z"))];
    const t = tambahDrafTiruan();
    await salurkanAntrean({ plugin: p, tambahDraf: t.fn, sekarang: SEKARANG });
    expect(t.simpan.map((m) => [m.tanggal, m.jam])).toEqual([["2026-11-26", undefined], ["2026-11-26", undefined]]);
  });

  it("masukan sangat banyak (200 butir) diproses wajar", async () => {
    const p = new PluginTiruan();
    p.antrean = Array.from({ length: 200 }, (_, i) => butir(`b${i}`, "Pembayaran berhasil", `Kamu bayar Rp${(i + 1) * 1000} ke Toko ${i}.`, new Date(SEKARANG.getTime() - i * 3_600_000)));
    const t = tambahDrafTiruan();
    const t0 = performance.now();
    const r = await salurkanAntrean({ plugin: p, tambahDraf: t.fn, sekarang: SEKARANG });
    expect(r.draf).toBe(200);
    expect(performance.now() - t0).toBeLessThan(2000);
  });

  it("templat Ajari Kula dipakai untuk notifikasi dari penyedia yang diajarkan", async () => {
    const c = data.ajariKula[0];
    const hasil = buatTemplat("FiktifPay", c.contohAjar, { nominal: c.pengguna_menandai.nominal, merchant: c.pengguna_menandai.merchant, arah: "keluar" });
    if (!hasil.ok) throw new Error(hasil.galat);
    const templat: TemplatPenyedia = { ...hasil.templat, id: await idTemplat(hasil.templat), terverifikasi: 0, createdAt: "x", updatedAt: "x", createdBy: "tamu", updatedBy: "tamu" };
    const p = new PluginTiruan();
    p.antrean = [butir("u1", c.contohUji[0].judul, c.contohUji[0].isi)];
    const t = tambahDrafTiruan();
    await salurkanAntrean({ plugin: p, tambahDraf: t.fn, templat: [templat], sekarang: SEKARANG });
    expect(t.simpan[0]).toMatchObject({ nominal: 18500, merchant: "Toko Roti Fiktif", jenis: "keluar", batchId: `tpl-${templat.id}` });
  });
});

describe("modul android", () => {
  it("di web dan di tes: bukan app pendamping", () => {
    expect(adalahAppPendamping()).toBe(false);
  });
  it("jembatan tidak mengimpor penyimpanan, jaringan, atau log (dependensinya disuntikkan)", () => {
    const src = readFileSync("src/modules/keuangan/android/jembatan.ts", "utf8");
    expect(src).not.toMatch(/localStorage|sessionStorage|indexedDB|console\.|fetch\(|firebase/);
  });
  it("tidak ada nama paket aplikasi penyedia yang ditebak di kode atau fixture Android", () => {
    const src = readFileSync("src/modules/keuangan/android/plugin.ts", "utf8") + readFileSync("src/modules/keuangan/android/jembatan.ts", "utf8");
    expect(src).not.toMatch(/com\.(gojek|ovo|dana|shopee|bca|bri|bni|mandiri|jago|seabank|linkaja)/i);
    expect(idAturan("keluar", "x")).toBe("keluar:x"); // memastikan impor aturan K2 tetap utuh
  });
});
