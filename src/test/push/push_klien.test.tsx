import "@testing-library/jest-dom/vitest";
import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

vi.mock("../../config/features", () => ({ FEATURES: { pushNotif: true } }));
vi.mock("../../modules/push/konfig", () => ({ PUSH_WORKER_URL: "https://worker.example.invalid", VAPID_PUBLIC_KEY: "BAAA", pushDiaktifkan: () => true }));
const getIdToken = vi.hoisted(() => vi.fn().mockResolvedValue("token-uji"));
vi.mock("../../services/firebase", () => ({ auth: { currentUser: { getIdToken } } }));

import { aktifkan, matikan, sinkron, lepasSaatKeluar } from "../../modules/push/klien";
import { bacaPengaturanPush, KUNCI_PENGATURAN_PUSH } from "../../modules/push/pengaturan";
import { terbitkanPengingat } from "../../modules/push/sumber";
import { PengaturanNotifikasi } from "../../modules/push/PengaturanNotifikasi";

const SEKARANG = new Date("2026-11-30T01:00:00Z");
let fetchSpy: ReturnType<typeof vi.fn>;
let sub: { endpoint: string; unsubscribe: ReturnType<typeof vi.fn> } | null;
let subscribe: ReturnType<typeof vi.fn>;
let izin: NotificationPermission;
let minta: ReturnType<typeof vi.fn>;

function pasangPlatform(ua = "Mozilla/5.0 (Linux; Android 14)", standalone = false) {
  sub = null;
  subscribe = vi.fn(async () => (sub = { endpoint: "https://fcm.googleapis.com/fcm/send/abc", unsubscribe: vi.fn().mockResolvedValue(true) }));
  const reg = { pushManager: { getSubscription: vi.fn(async () => sub), subscribe } };
  Object.defineProperty(navigator, "serviceWorker", { value: { ready: Promise.resolve(reg) }, configurable: true });
  Object.defineProperty(navigator, "userAgent", { value: ua, configurable: true });
  Object.defineProperty(navigator, "standalone", { value: standalone, configurable: true });
  (window as any).PushManager = function () {};
  minta = vi.fn(async () => (izin = "granted"));
  (window as any).Notification = Object.assign(function () {}, { requestPermission: minta });
  Object.defineProperty(window.Notification, "permission", { get: () => izin, configurable: true });
}

beforeEach(() => {
  localStorage.clear();
  izin = "default";
  fetchSpy = vi.fn(async () => new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetchSpy);
  pasangPlatform();
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })) as never;
  getIdToken.mockClear();
});
afterEach(() => vi.unstubAllGlobals());

describe("klien push", () => {
  it("aktifkan: minta izin, berlangganan dengan userVisibleOnly, sinkron pertama berisi hanya endpoint, zona, jam tenang, jenis dan waktu", async () => {
    terbitkanPengingat("bayi", [{ jenis: "kpsp", tanggal: "2026-12-10" }]);
    terbitkanPengingat("keuangan", [{ jenis: "tagihan", tanggal: "2026-12-12" }]);
    expect(await aktifkan()).toBe("ok");
    expect(minta).toHaveBeenCalledTimes(1);
    expect(subscribe.mock.calls[0][0].userVisibleOnly).toBe(true);
    expect(bacaPengaturanPush().aktif).toBe(true);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe("https://worker.example.invalid/daftar");
    expect(init.method).toBe("POST");
    expect(init.headers.Authorization).toBe("Bearer token-uji");
    const isi = JSON.parse(init.body);
    expect(Object.keys(isi).sort()).toEqual(["endpoint", "jadwal", "tenang", "tz"]);
    expect(isi.jadwal.length).toBeGreaterThan(0);
    for (const j of isi.jadwal) expect(Object.keys(j).sort()).toEqual(["jenis", "kirimPada"]);
    expect(init.body).not.toMatch(/Budi|nominal|nama/i);
  });

  it("izin ditolak: tidak berlangganan dan tidak ada panggilan ke server", async () => {
    minta.mockImplementation(async () => (izin = "denied"));
    expect(await aktifkan()).toBe("ditolak");
    expect(subscribe).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(bacaPengaturanPush().aktif).toBe(false);
  });

  it("sinkron berikutnya dilewati bila jadwal sama dan belum 6 jam; berubah atau lewat 6 jam atau dipaksa: dikirim", async () => {
    terbitkanPengingat("bayi", [{ jenis: "kpsp", tanggal: "2026-12-10" }]);
    await aktifkan();
    fetchSpy.mockClear();
    expect(await sinkron(false, new Date(Date.now() + 60_000))).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
    terbitkanPengingat("bayi", [{ jenis: "kpsp", tanggal: "2026-12-11" }]);
    await sinkron(false, new Date(Date.now() + 60_000));
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    await sinkron(false, new Date(Date.now() + 7 * 3600_000));
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    await sinkron(true);
    expect(fetchSpy).toHaveBeenCalledTimes(3);
  });

  it("galat server atau jaringan ditelan (tidak melempar) dan sinkron dianggap gagal", async () => {
    terbitkanPengingat("bayi", [{ jenis: "kpsp", tanggal: "2026-12-10" }]);
    await aktifkan();
    fetchSpy.mockRejectedValueOnce(new Error("jaringan"));
    await expect(sinkron(true)).resolves.toBe(false);
    fetchSpy.mockResolvedValueOnce(new Response("{}", { status: 503 }));
    await expect(sinkron(true)).resolves.toBe(false);
    getIdToken.mockRejectedValueOnce(new Error("token"));
    await expect(sinkron(true)).resolves.toBe(false);
  });

  it("tanpa pengaturan aktif atau tanpa izin: tidak menyentuh server", async () => {
    expect(await sinkron(true)).toBe(false);
    localStorage.setItem(KUNCI_PENGATURAN_PUSH, JSON.stringify({ aktif: true }));
    izin = "denied";
    expect(await sinkron(true)).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("matikan: hapus di server, berhenti berlangganan, mematikan lokal walau server gagal", async () => {
    await aktifkan();
    fetchSpy.mockClear();
    fetchSpy.mockRejectedValueOnce(new Error("mati"));
    await matikan();
    const [, init] = fetchSpy.mock.calls[0];
    expect(init.method).toBe("DELETE");
    expect(JSON.parse(init.body)).toEqual({ endpoint: "https://fcm.googleapis.com/fcm/send/abc" });
    expect(sub!.unsubscribe).toHaveBeenCalled();
    expect(bacaPengaturanPush().aktif).toBe(false);
  });

  it("keluar dari akun melepas perangkat dan membersihkan pengingat lokal; tanpa aktif tidak melakukan apa pun", async () => {
    await lepasSaatKeluar();
    expect(fetchSpy).not.toHaveBeenCalled();
    terbitkanPengingat("bayi", [{ jenis: "kpsp", tanggal: "2026-12-10" }]);
    await aktifkan();
    fetchSpy.mockClear();
    await lepasSaatKeluar();
    expect(fetchSpy.mock.calls[0][1].method).toBe("DELETE");
    expect(localStorage.getItem("kula-pengingat-bayi")).toBeNull();
  });
});

describe("PengaturanNotifikasi", () => {
  it("Android: tombol Aktifkan, lalu kontrol per jenis, jam, dan Matikan", async () => {
    render(<PengaturanNotifikasi />);
    fireEvent.click(screen.getByRole("button", { name: "Aktifkan pengingat" }));
    expect(await screen.findByRole("button", { name: "Matikan pengingat" })).toBeInTheDocument();
    expect(minta).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("checkbox", { name: "Tagihan" }));
    expect(bacaPengaturanPush().jenis.tagihan).toBe(false);
    fireEvent.change(screen.getByLabelText("Jam pengingat"), { target: { value: "600" } });
    expect(bacaPengaturanPush().jamPengingat).toBe(600);
    fireEvent.click(screen.getByRole("button", { name: "Matikan pengingat" }));
    expect(await screen.findByRole("button", { name: "Aktifkan pengingat" })).toBeInTheDocument();
    expect(bacaPengaturanPush().aktif).toBe(false);
  });

  it("izin tidak diminta sebelum ketukan (tidak ada permintaan saat tampil)", () => {
    render(<PengaturanNotifikasi />);
    expect(minta).not.toHaveBeenCalled();
  });

  it("iPhone di Safari (belum terpasang): hanya ajakan Tambahkan ke Layar Utama, tanpa tombol aktifkan", () => {
    pasangPlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)", false);
    render(<PengaturanNotifikasi />);
    expect(screen.getByRole("group", { name: "Tambahkan Kula ke Layar Utama" })).toBeInTheDocument();
    expect(screen.getByText(/Tambah ke Layar Utama/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Aktifkan pengingat" })).toBeNull();
  });

  it("iPhone yang sudah terpasang: tombol Aktifkan tersedia", () => {
    pasangPlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)", true);
    render(<PengaturanNotifikasi />);
    expect(screen.getByRole("button", { name: "Aktifkan pengingat" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Tambahkan Kula ke Layar Utama" })).toBeNull();
  });

  it("izin ditolak di browser: penjelasan, bukan tombol", () => {
    izin = "denied";
    render(<PengaturanNotifikasi />);
    expect(screen.getByText(/Izin notifikasi untuk Kula sedang ditolak/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Aktifkan pengingat" })).toBeNull();
  });

  it("browser tanpa PushManager: penjelasan dengan alternatif .ics", () => {
    delete (window as any).PushManager;
    render(<PengaturanNotifikasi />);
    expect(screen.getByText(/belum mendukung pengingat push/)).toBeInTheDocument();
  });

  it("teks persetujuan menyebut apa yang tetap diketahui server", () => {
    render(<PengaturanNotifikasi />);
    expect(screen.getByText(/perangkat ini punya pengingat jenis tertentu pada waktu tertentu/)).toBeInTheDocument();
  });
});
