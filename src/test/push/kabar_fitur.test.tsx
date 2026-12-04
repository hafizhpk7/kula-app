import "@testing-library/jest-dom/vitest";
import React from "react";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

vi.mock("../../config/features", () => ({ FEATURES: { pushNotif: true, kabarFitur: true } }));
vi.mock("../../modules/push/konfig", () => ({ PUSH_WORKER_URL: "https://worker.example.invalid", VAPID_PUBLIC_KEY: "BAAA", pushDiaktifkan: () => true }));
const getIdToken = vi.hoisted(() => vi.fn().mockResolvedValue("token-uji"));
vi.mock("../../services/firebase", () => ({ auth: { currentUser: { getIdToken } } }));

import { sinkron } from "../../modules/push/klien";
import { bangunJadwal, sidikJadwal } from "../../modules/push/jadwal";
import { PENGATURAN_PUSH_AWAL, bacaPengaturanPush, simpanPengaturanPush, KUNCI_PENGATURAN_PUSH } from "../../modules/push/pengaturan";
import { PengaturanNotifikasi } from "../../modules/push/PengaturanNotifikasi";
import { VERSI_SEKARANG } from "../../modules/rilis/catatan";

describe("pengaturan kabar fitur baru", () => {
  beforeEach(() => localStorage.clear());

  it("bawaan mati; hanya nilai true yang dianggap menyala", () => {
    expect(PENGATURAN_PUSH_AWAL.kabarFiturBaru).toBe(false);
    expect(bacaPengaturanPush().kabarFiturBaru).toBe(false);
    localStorage.setItem(KUNCI_PENGATURAN_PUSH, JSON.stringify({ aktif: true, kabarFiturBaru: "ya" }));
    expect(bacaPengaturanPush().kabarFiturBaru).toBe(false);
    simpanPengaturanPush({ ...PENGATURAN_PUSH_AWAL, aktif: true, kabarFiturBaru: true });
    expect(bacaPengaturanPush().kabarFiturBaru).toBe(true);
  });

  it("sidik jadwal berubah bila pilihan kabar atau versi app berubah (hanya saat kabar menyala)", () => {
    const j = bangunJadwal({ pengingat: [], pengaturan: PENGATURAN_PUSH_AWAL, sekarang: new Date("2026-11-30T01:00:00Z"), tzMenit: 420 });
    const mati = sidikJadwal(j, PENGATURAN_PUSH_AWAL, 420, "1.0");
    expect(sidikJadwal(j, PENGATURAN_PUSH_AWAL, 420, "1.1")).toBe(mati);
    const nyala = { ...PENGATURAN_PUSH_AWAL, kabarFiturBaru: true };
    expect(sidikJadwal(j, nyala, 420, "1.0")).not.toBe(mati);
    expect(sidikJadwal(j, nyala, 420, "1.1")).not.toBe(sidikJadwal(j, nyala, 420, "1.0"));
  });
});

describe("klien: kabar ikut sinkron hanya bila dipilih", () => {
  let fetchSpy: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    localStorage.clear();
    fetchSpy = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchSpy);
    const sub = { endpoint: "https://fcm.googleapis.com/fcm/send/abc", unsubscribe: vi.fn() };
    Object.defineProperty(navigator, "serviceWorker", { value: { ready: Promise.resolve({ pushManager: { getSubscription: async () => sub, subscribe: async () => sub } }) }, configurable: true });
    (window as any).PushManager = function () {};
    (window as any).Notification = Object.assign(function () {}, { requestPermission: async () => "granted" });
    Object.defineProperty(window.Notification, "permission", { get: () => "granted", configurable: true });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("tanpa pilihan: isi pendaftaran tidak memuat kabar", async () => {
    simpanPengaturanPush({ ...PENGATURAN_PUSH_AWAL, aktif: true });
    expect(await sinkron(true)).toBe(true);
    const isi = JSON.parse(fetchSpy.mock.calls[0][1].body);
    expect(Object.keys(isi).sort()).toEqual(["endpoint", "jadwal", "tenang", "tz"]);
  });

  it("dengan pilihan: hanya menambah kabar=true dan versi app", async () => {
    simpanPengaturanPush({ ...PENGATURAN_PUSH_AWAL, aktif: true, kabarFiturBaru: true });
    expect(await sinkron(true)).toBe(true);
    const isi = JSON.parse(fetchSpy.mock.calls[0][1].body);
    expect(Object.keys(isi).sort()).toEqual(["endpoint", "jadwal", "kabar", "tenang", "tz", "versiApp"]);
    expect(isi.kabar).toBe(true);
    expect(isi.versiApp).toBe(VERSI_SEKARANG);
  });
});

describe("layar Pengaturan notifikasi", () => {
  beforeEach(() => {
    localStorage.clear();
    const sub = { endpoint: "https://fcm.googleapis.com/fcm/send/abc", unsubscribe: vi.fn() };
    Object.defineProperty(navigator, "serviceWorker", { value: { ready: Promise.resolve({ pushManager: { getSubscription: async () => sub, subscribe: async () => sub } }) }, configurable: true });
    (window as any).PushManager = function () {};
    (window as any).Notification = Object.assign(function () {}, { requestPermission: async () => "granted" });
    Object.defineProperty(window.Notification, "permission", { get: () => "granted", configurable: true });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 200 })));
    window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })) as never;
  });
  afterEach(() => vi.unstubAllGlobals());

  it("Fitur baru tidak dicentang bawaan; mencentang menyimpan pilihan", async () => {
    simpanPengaturanPush({ ...PENGATURAN_PUSH_AWAL, aktif: true });
    render(<PengaturanNotifikasi />);
    const kotak = screen.getByRole("checkbox", { name: /Fitur baru/ });
    expect(kotak).not.toBeChecked();
    expect(screen.getByText(/Satu notifikasi setiap kali Kula punya fitur baru/)).toBeInTheDocument();
    fireEvent.click(kotak);
    expect(bacaPengaturanPush().kabarFiturBaru).toBe(true);
    await waitFor(() => expect(kotak).toBeChecked());
  });
});

// ---------- service worker (public/push-sw.js) ----------
interface OpsiSw {
  daftar?: unknown;
  kabar?: unknown;
  versiServer?: string | null;
  fetchGagal?: boolean;
  tanpaFetch?: boolean;
}
function muatSw(o: OpsiSw = {}) {
  const tampil: { judul: string; opsi: Record<string, any> }[] = [];
  const handler: Record<string, (e: unknown) => void> = {};
  const tulis: Record<string, unknown> = {};
  const url: string[] = [];
  const dibuka: string[] = [];
  const nilai: Record<string, unknown> = { daftar: o.daftar, kabar: o.kabar };
  const sandbox: Record<string, unknown> = {
    self: {
      addEventListener: (n: string, f: (e: unknown) => void) => (handler[n] = f),
      registration: { showNotification: (j: string, x: Record<string, any>) => { tampil.push({ judul: j, opsi: x }); return Promise.resolve(); } },
      clients: { matchAll: () => Promise.resolve([]), openWindow: (u: string) => { dibuka.push(u); return Promise.resolve(); } }
    },
    indexedDB: {
      open: () => {
        const r: Record<string, any> = {
          result: {
            createObjectStore() {},
            close() {},
            transaction: () => {
              const t: Record<string, any> = {
                objectStore: () => ({
                  get: (k: string) => { const g: Record<string, any> = {}; setTimeout(() => g.onsuccess?.(), 0); Object.defineProperty(g, "result", { get: () => nilai[k] }); return g; },
                  put: (v: unknown, k: string) => { tulis[k] = v; nilai[k] = v; setTimeout(() => t.oncomplete?.(), 0); }
                })
              };
              return t;
            }
          }
        };
        setTimeout(() => r.onsuccess?.(), 0);
        return r;
      }
    },
    module: { exports: {} as Record<string, any> },
    Date, Array, Math
  };
  if (!o.tanpaFetch) {
    sandbox.fetch = (u: string) => {
      url.push(u);
      if (o.fetchGagal) return Promise.reject(new Error("jaringan"));
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ versi: o.versiServer ?? null }) });
    };
  }
  vm.runInNewContext(readFileSync("public/push-sw.js", "utf8"), sandbox);
  const dorong = async () => {
    let janji: Promise<unknown> | undefined;
    handler.push({ waitUntil: (p: Promise<unknown>) => (janji = p) });
    await janji;
  };
  return { tampil, handler, tulis, url, dibuka, dorong, ekspor: (sandbox.module as { exports: { susunTeks: (d: unknown, s: Date, k?: boolean) => string; UMUM: string; KABAR: string } }).exports };
}

const INFO = { aktif: true, url: "https://worker.example.invalid", dilihat: "1.0" };
const SEKARANG_LOKAL = new Date(2026, 10, 30, 8, 0);

describe("push-sw.js: kabar fitur baru", () => {
  it("susunTeks: kabar saja, digabung dengan pengingat, dan tanpa kabar tetap seperti semula", () => {
    const { ekspor } = muatSw();
    expect(ekspor.susunTeks([], SEKARANG_LOKAL, true)).toBe(ekspor.KABAR);
    expect(ekspor.susunTeks([{ jenis: "imunisasi", tanggal: "2026-12-01" }], SEKARANG_LOKAL, true)).toBe("Ada jadwal imunisasi besok. Ada juga fitur baru di Kula.");
    expect(ekspor.susunTeks([{ jenis: "imunisasi", tanggal: "2026-12-01" }], SEKARANG_LOKAL, false)).toBe("Ada jadwal imunisasi besok.");
    expect(ekspor.susunTeks([], SEKARANG_LOKAL)).toBe(ekspor.UMUM);
  });

  it("versi di Worker lebih baru dari yang dilihat: notifikasi kabar, tujuan Riwayat pembaruan, versi disimpan", async () => {
    const sw = muatSw({ kabar: INFO, versiServer: "1.1" });
    await sw.dorong();
    expect(sw.url).toEqual(["https://worker.example.invalid/kabar"]);
    expect(sw.tampil).toHaveLength(1);
    expect(sw.tampil[0].opsi.body).toBe(sw.ekspor.KABAR);
    expect(sw.tampil[0].opsi.tag).toBe("kula-kabar");
    expect(sw.tampil[0].opsi.data).toEqual({ ke: "/#/pembaruan" });
    expect(sw.tulis.kabar).toEqual({ aktif: true, url: INFO.url, dilihat: "1.1" });
  });

  it("versi sama dengan yang dilihat: pengingat biasa, tanpa kabar", async () => {
    const sw = muatSw({ kabar: INFO, versiServer: "1.0", daftar: [{ jenis: "kpsp", tanggal: "2026-12-01" }] });
    await sw.dorong();
    expect(sw.tampil[0].opsi.body).not.toContain("fitur baru");
    expect(sw.tampil[0].opsi.tag).toBe("kula-pengingat");
    expect(sw.tulis.kabar).toBeUndefined();
  });

  it("tidak memilih kabar: Worker tidak ditanya sama sekali", async () => {
    for (const kabar of [undefined, null, { ...INFO, aktif: false }, [{ jenis: "x" }]]) {
      const sw = muatSw({ kabar, versiServer: "9.9" });
      await sw.dorong();
      expect(sw.url).toEqual([]);
      expect(sw.tampil).toHaveLength(1);
      expect(sw.tampil[0].opsi.body).not.toContain("fitur baru");
    }
  });

  it("jaringan gagal, Worker belum mengumumkan, atau tanpa fetch: tetap menampilkan pengingat", async () => {
    for (const o of [{ fetchGagal: true }, { versiServer: null }, { tanpaFetch: true }]) {
      const sw = muatSw({ kabar: INFO, ...o });
      await sw.dorong();
      expect(sw.tampil).toHaveLength(1);
      expect(sw.tampil[0].opsi.body).not.toContain("fitur baru");
    }
  });

  it("ketukan pada notifikasi kabar membuka Riwayat pembaruan; yang biasa tetap seperti semula", () => {
    const sw = muatSw();
    let janji: unknown;
    sw.handler.notificationclick({ notification: { close() {}, data: { ke: "/#/pembaruan" } }, waitUntil: (p: unknown) => (janji = p) });
    expect(sw.dibuka).toEqual(["/#/pembaruan"]);
    sw.handler.notificationclick({ notification: { close() {}, data: { ke: "https://jahat.example" } }, waitUntil: (p: unknown) => (janji = p) });
    expect(sw.dibuka).toEqual(["/#/pembaruan"]);
    void janji;
  });
});
