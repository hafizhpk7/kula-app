import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { bangunJadwal, HORIZON_MENIT, MAKS_BUTIR, sidikJadwal } from "../../modules/push/jadwal";
import { PENGATURAN_PUSH_AWAL, bacaPengaturanPush, simpanPengaturanPush, KUNCI_PENGATURAN_PUSH } from "../../modules/push/pengaturan";
import { bacaSemuaPengingat, terbitkanPengingat } from "../../modules/push/sumber";
import { adalahIOS } from "../../modules/push/platform";

const WIB = 420;
const SEKARANG = new Date("2026-11-30T01:00:00Z"); // 08:00 WIB

describe("bangunJadwal", () => {
  it("imunisasi H-7 dan H-1 pada jam pengingat setempat, dalam menit epoch UTC", () => {
    const j = bangunJadwal({ pengingat: [{ jenis: "imunisasi", tanggal: "2026-12-10" }], pengaturan: PENGATURAN_PUSH_AWAL, sekarang: SEKARANG, tzMenit: WIB });
    // 2026-12-03 08:00 WIB = 01:00 UTC; 2026-12-09 08:00 WIB
    expect(j.map((x) => new Date(x.kirimPada * 60000).toISOString())).toEqual(["2026-12-03T01:00:00.000Z", "2026-12-09T01:00:00.000Z"]);
    expect(j.every((x) => x.jenis === "imunisasi")).toBe(true);
  });
  it("tagihan H-3 dan hari-H; yang sudah lewat tidak ikut", () => {
    const j = bangunJadwal({ pengingat: [{ jenis: "tagihan", tanggal: "2026-12-02" }], pengaturan: PENGATURAN_PUSH_AWAL, sekarang: SEKARANG, tzMenit: WIB });
    // H-3 = 2026-11-29 08:00 WIB sudah lewat; hari-H 2026-12-02 ikut
    expect(j).toHaveLength(1);
    expect(new Date(j[0].kirimPada * 60000).toISOString()).toBe("2026-12-02T01:00:00.000Z");
  });
  it("jenis yang dimatikan tidak ikut; jam pengingat berpengaruh; zona waktu berpengaruh", () => {
    const p = { ...PENGATURAN_PUSH_AWAL, jenis: { ...PENGATURAN_PUSH_AWAL.jenis, kpsp: false }, jamPengingat: 9 * 60 };
    const j = bangunJadwal({ pengingat: [{ jenis: "kpsp", tanggal: "2026-12-10" }, { jenis: "imunisasi", tanggal: "2026-12-10" }], pengaturan: p, sekarang: SEKARANG, tzMenit: 480 });
    expect(j.every((x) => x.jenis === "imunisasi")).toBe(true);
    expect(new Date(j[0].kirimPada * 60000).toISOString()).toBe("2026-12-03T01:00:00.000Z"); // 09:00 WITA = 01:00 UTC
  });
  it("di luar 45 hari, tanggal rusak, duplikat, dan batas jumlah", () => {
    const j = bangunJadwal({ pengingat: [{ jenis: "kpsp", tanggal: "2027-06-01" }, { jenis: "kpsp", tanggal: "bukan" }, { jenis: "kpsp", tanggal: "2026-12-20" }, { jenis: "kpsp", tanggal: "2026-12-20" }], pengaturan: PENGATURAN_PUSH_AWAL, sekarang: SEKARANG, tzMenit: WIB });
    expect(j).toHaveLength(2);
    const banyak = Array.from({ length: 300 }, (_, i) => ({ jenis: "tagihan" as const, tanggal: `2026-12-${String((i % 28) + 1).padStart(2, "0")}` }));
    expect(bangunJadwal({ pengingat: banyak, pengaturan: PENGATURAN_PUSH_AWAL, sekarang: SEKARANG, tzMenit: WIB }).length).toBeLessThanOrEqual(MAKS_BUTIR);
    expect(HORIZON_MENIT).toBe(45 * 1440);
  });
  it("sidik berubah bila jadwal, jam tenang, atau zona berubah", () => {
    const j = bangunJadwal({ pengingat: [{ jenis: "kpsp", tanggal: "2026-12-20" }], pengaturan: PENGATURAN_PUSH_AWAL, sekarang: SEKARANG, tzMenit: WIB });
    const a = sidikJadwal(j, PENGATURAN_PUSH_AWAL, WIB);
    expect(sidikJadwal(j, PENGATURAN_PUSH_AWAL, WIB)).toBe(a);
    expect(sidikJadwal(j, { ...PENGATURAN_PUSH_AWAL, tenangMulai: 1200 }, WIB)).not.toBe(a);
    expect(sidikJadwal(j, PENGATURAN_PUSH_AWAL, 480)).not.toBe(a);
    expect(sidikJadwal([], PENGATURAN_PUSH_AWAL, WIB)).not.toBe(a);
  });
  it("keluaran hanya jenis dan waktu (tidak ada id, judul, atau nama)", () => {
    const j = bangunJadwal({ pengingat: [{ jenis: "kpsp", tanggal: "2026-12-20", judul: "Budi: skrining", id: "x" } as never], pengaturan: PENGATURAN_PUSH_AWAL, sekarang: SEKARANG, tzMenit: WIB });
    expect(JSON.stringify(j)).not.toMatch(/Budi|"id"|judul/);
    expect(Object.keys(j[0]).sort()).toEqual(["jenis", "kirimPada"]);
  });
});

describe("pengaturan dan sumber pengingat", () => {
  beforeEach(() => localStorage.clear());
  it("pengaturan rusak jatuh ke bawaan; yang disimpan dibaca kembali", () => {
    localStorage.setItem(KUNCI_PENGATURAN_PUSH, "{rusak");
    expect(bacaPengaturanPush()).toEqual(PENGATURAN_PUSH_AWAL);
    simpanPengaturanPush({ ...PENGATURAN_PUSH_AWAL, aktif: true, jamPengingat: 600 });
    expect(bacaPengaturanPush()).toMatchObject({ aktif: true, jamPengingat: 600 });
    localStorage.setItem(KUNCI_PENGATURAN_PUSH, JSON.stringify({ aktif: true, jamPengingat: 99999 }));
    expect(bacaPengaturanPush().jamPengingat).toBe(PENGATURAN_PUSH_AWAL.jamPengingat);
  });
  it("sumber digabung, entri rusak dibuang, dan perubahan memicu event", () => {
    let event = 0;
    window.addEventListener("kula-pengingat-berubah", () => event++);
    terbitkanPengingat("bayi", [{ jenis: "kpsp", tanggal: "2026-12-20" }]);
    terbitkanPengingat("keuangan", [{ jenis: "tagihan", tanggal: "2026-12-02" }]);
    terbitkanPengingat("keuangan", [{ jenis: "tagihan", tanggal: "2026-12-02" }]); // sama: tanpa event
    expect(event).toBe(2);
    localStorage.setItem("kula-pengingat-bayi", JSON.stringify([{ jenis: "kpsp", tanggal: "2026-12-20" }, { jenis: "nama", tanggal: "x" }, null]));
    expect(bacaSemuaPengingat()).toEqual([{ jenis: "kpsp", tanggal: "2026-12-20" }, { jenis: "tagihan", tanggal: "2026-12-02" }]);
  });
  it("deteksi iOS termasuk iPadOS yang mengaku Mac", () => {
    expect(adalahIOS({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)", maxTouchPoints: 5 } as Navigator)).toBe(true);
    expect(adalahIOS({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", maxTouchPoints: 5 } as Navigator)).toBe(true);
    expect(adalahIOS({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", maxTouchPoints: 0 } as Navigator)).toBe(false);
    expect(adalahIOS({ userAgent: "Mozilla/5.0 (Linux; Android 14)", maxTouchPoints: 5 } as Navigator)).toBe(false);
  });
});

// ---------- service worker (public/push-sw.js) dimuat apa adanya di sandbox ----------
function muatSw(opsi: { idbGagal?: boolean; daftar?: unknown } = {}) {
  const dipanggil: { judul: string; opsi: Record<string, unknown> }[] = [];
  const handler: Record<string, (e: unknown) => void> = {};
  const sandbox: Record<string, unknown> = {
    self: {
      addEventListener: (n: string, f: (e: unknown) => void) => (handler[n] = f),
      registration: { showNotification: (judul: string, o: Record<string, unknown>) => { dipanggil.push({ judul, opsi: o }); return Promise.resolve(); } },
      clients: { matchAll: () => Promise.resolve([]), openWindow: () => Promise.resolve() }
    },
    indexedDB: {
      open: () => {
        if (opsi.idbGagal) throw new Error("idb");
        const r: Record<string, unknown> = { result: { createObjectStore() {}, close() {}, transaction: () => ({ objectStore: () => ({ get: () => { const g: Record<string, unknown> = {}; setTimeout(() => (g.onsuccess as () => void)?.(), 0); Object.defineProperty(g, "result", { get: () => opsi.daftar }); return g; } }) }) } };
        setTimeout(() => (r.onsuccess as () => void)?.(), 0);
        return r;
      }
    },
    module: { exports: {} as Record<string, unknown> },
    Date, Array, Math
  };
  vm.runInNewContext(readFileSync("public/push-sw.js", "utf8"), sandbox);
  return { dipanggil, handler, ekspor: (sandbox.module as { exports: { susunTeks: (d: unknown, s: Date) => string; UMUM: string } }).exports };
}

describe("push-sw.js", () => {
  const SEKARANG_LOKAL = new Date(2026, 10, 30, 8, 0);
  it("teks umum per jenis, tanpa nama atau nominal; yang jauh (>7 hari) tidak ikut", () => {
    const { ekspor } = muatSw();
    expect(ekspor.susunTeks([{ jenis: "imunisasi", tanggal: "2026-12-01" }], SEKARANG_LOKAL)).toBe("Ada jadwal imunisasi besok.");
    expect(ekspor.susunTeks([{ jenis: "tagihan", tanggal: "2026-11-30" }, { jenis: "kpsp", tanggal: "2026-12-04" }], SEKARANG_LOKAL)).toBe("Ada skrining KPSP yang akan datang. Ada tagihan yang jatuh tempo hari ini.");
    expect(ekspor.susunTeks([{ jenis: "kpsp", tanggal: "2027-02-01" }], SEKARANG_LOKAL)).toBe(ekspor.UMUM);
    expect(ekspor.susunTeks([], SEKARANG_LOKAL)).toBe(ekspor.UMUM);
    expect(ekspor.susunTeks(null, SEKARANG_LOKAL)).toBe(ekspor.UMUM);
    expect(ekspor.susunTeks("sampah", SEKARANG_LOKAL)).toBe(ekspor.UMUM);
  });
  it("setiap push SELALU menampilkan notifikasi: dengan ringkasan, tanpa ringkasan, dan saat IndexedDB gagal", async () => {
    for (const opsi of [{ daftar: [{ jenis: "kpsp", tanggal: "2026-12-01" }] }, { daftar: null }, { idbGagal: true }]) {
      const { dipanggil, handler } = muatSw(opsi);
      let janji: Promise<unknown> | undefined;
      handler.push({ waitUntil: (p: Promise<unknown>) => (janji = p) });
      await janji;
      expect(dipanggil).toHaveLength(1);
      expect(dipanggil[0].judul).toBe("Kula");
      expect(typeof dipanggil[0].opsi.body).toBe("string");
      expect((dipanggil[0].opsi.body as string).length).toBeGreaterThan(5);
    }
  });
});
