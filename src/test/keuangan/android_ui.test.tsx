import "@testing-library/jest-dom/vitest";
import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import App from "../../App";
import { LOCAL_FINANCE_STORAGE_KEY } from "../../modules/keuangan/repository/LocalRepository";
import { DrafTransaksi } from "../../modules/keuangan/types";

// NA2: layar Pendamping Android dan penyaluran otomatis (flag androidPendamping + drafTransaksi menyala). Plugin native diganti tiruan; teks SINTETIS.

vi.mock("../../config/features", () => ({
  FEATURES: { tumbuhKembang: false, revisiBayi: false, fotoMomen: false, animasiTumbuh: false, mpasi: false, resep: false, asisten: false, drafTransaksi: true, tagihan: false, imporCsv: false, tangkapTeks: false, androidPendamping: true }
}));

const fake = vi.hoisted(() => {
  const s = {
    native: true,
    akses: false,
    daftar: [] as { paket: string; label: string }[],
    antrean: [] as { id: string; paket: string; label: string; judul: string; isi: string; waktu: number }[],
    panggilan: [] as string[],
    tolakDaftar: false,
    pendengar: [] as (() => void)[]
  };
  const plugin = {
    statusAkses: async () => ({ diizinkan: s.akses }),
    bukaPengaturanAkses: async () => void s.panggilan.push("bukaPengaturan"),
    ambilDaftarIzin: async () => ({ paket: s.daftar.map((x) => ({ ...x })) }),
    setDaftarIzin: async (a: { paket: { paket: string; label: string }[] }) => {
      s.panggilan.push("setDaftarIzin");
      if (s.tolakDaftar) throw new Error("Daftar tidak sah.");
      const baru = new Set(a.paket.map((x) => x.paket));
      s.antrean = s.antrean.filter((b) => baru.has(b.paket));
      s.daftar = a.paket;
    },
    ambilAntrean: async () => ({ butir: s.antrean.map((b) => ({ ...b })) }),
    hapusButir: async (a: { id: string[] }) => void (s.antrean = s.antrean.filter((b) => !a.id.includes(b.id))),
    jumlahAntrean: async () => ({ jumlah: s.antrean.length }),
    matikan: async () => {
      s.panggilan.push("matikan");
      s.daftar = [];
      s.antrean = [];
    },
    addListener: async (_n: string, fn: () => void) => {
      s.pendengar.push(fn);
      return { remove: async () => void (s.pendengar = s.pendengar.filter((x) => x !== fn)) };
    }
  };
  return { s, plugin };
});
vi.mock("../../modules/keuangan/android/plugin", () => ({ NotifikasiKeuangan: fake.plugin, adalahAppPendamping: () => fake.s.native }));
vi.mock("../../services/firebase", () => ({
  saveStateToCloud: vi.fn().mockResolvedValue(undefined),
  subscribeToCloudState: vi.fn().mockImplementation(() => () => {})
}));
const authTamu = vi.hoisted(() => ({
  value: {
    user: null as null, loading: false, isGuest: true, cloudSyncStatus: "synced" as const, lastSyncTime: null as string | null,
    setCloudSyncStatus: () => {}, markSynced: () => {}, signInWithGoogle: () => {}, signInWithEmail: () => {}, signUpWithEmail: () => {},
    continueAsGuest: () => {}, signOut: () => {}
  }
}));
vi.mock("../../context/AuthContext", () => ({ useAuth: () => authTamu.value, AuthProvider: ({ children }: { children: React.ReactNode }) => children }));
const keluarga = vi.hoisted(() => ({ status: "none" as string, canEditFinance: false }));
vi.mock("../../shell/family/context/FamilyContext", async (importOriginal) => {
  const asli = await importOriginal<typeof import("../../shell/family/context/FamilyContext")>();
  return { ...asli, useFamily: () => ({ ...asli.useFamily(), status: keluarga.status as never, canEditFinance: keluarga.status === "active" ? keluarga.canEditFinance : false }) };
});


const blob = () => JSON.parse(localStorage.getItem(LOCAL_FINANCE_STORAGE_KEY) ?? "{}");
const drafTersimpan = (): DrafTransaksi[] => blob().drafTransaksi ?? [];
const NOW = Date.now();
const butir = (id: string, judul: string, isi: string, paket = "com.contoh.dompet") => ({ id, paket, label: "Dompet Uji", judul, isi, waktu: NOW });

function buka(hash = "#/keuangan-keluarga/android") {
  window.location.hash = hash;
  return render(<App />);
}

let konsol: ReturnType<typeof vi.spyOn>[] = [];
beforeEach(() => {
  localStorage.clear();
  keluarga.status = "none";
  keluarga.canEditFinance = false;
  Object.assign(fake.s, { native: true, akses: false, daftar: [], antrean: [], panggilan: [], tolakDaftar: false, pendengar: [] });
  window.location.hash = "#/";
  konsol = (["log", "info", "warn", "error", "debug"] as const).map((k) => vi.spyOn(console, k).mockImplementation(() => {}));
  vi.stubGlobal("fetch", vi.fn());
});
afterEach(() => {
  konsol.forEach((s) => s.mockRestore());
  vi.unstubAllGlobals();
});

describe("Pendamping Android: onboarding dan daftar izin", () => {
  it("bukan app pendamping: penjelasan dan tautan Tempel teks, tanpa kontrol", async () => {
    fake.s.native = false;
    buka();
    expect(await screen.findByText(/hanya ada di app pendamping Android/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tempel teks" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Nama paket aplikasi")).toBeNull();
  });

  it("akses belum menyala: langkah-langkah dan tombol membuka pengaturan; sudah menyala: status", async () => {
    buka();
    expect(await screen.findByText(/Akses notifikasi belum menyala/)).toBeInTheDocument();
    expect(screen.getByText(/izinkan\s+pengaturan terbatas/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Buka pengaturan Akses notifikasi" }));
    await waitFor(() => expect(fake.s.panggilan).toContain("bukaPengaturan"));
  });

  it("akses menyala: status terbaca", async () => {
    fake.s.akses = true;
    buka();
    expect(await screen.findByText(/Akses notifikasi sudah menyala untuk Kula/)).toBeInTheDocument();
  });

  it("daftar kosong di awal; tambah paket yang sah, ditolak yang tidak sah, ganda, dan hapus", async () => {
    buka();
    expect(await screen.findByText(/Selama daftar kosong, Kula tidak membaca notifikasi apa pun/)).toBeInTheDocument();
    const isi = (p: string, l: string) => {
      fireEvent.change(screen.getByLabelText("Nama paket aplikasi"), { target: { value: p } });
      fireEvent.change(screen.getByLabelText("Label"), { target: { value: l } });
      fireEvent.click(screen.getByRole("button", { name: "Tambah ke daftar" }));
    };
    isi("bukan paket", "X");
    expect(await screen.findByText(/Nama paket tidak sah/)).toBeInTheDocument();
    expect(fake.s.daftar).toEqual([]);
    isi("com.contoh.dompet", "Dompet Uji");
    await waitFor(() => expect(fake.s.daftar).toEqual([{ paket: "com.contoh.dompet", label: "Dompet Uji" }]));
    expect(await screen.findByText("Dompet Uji")).toBeInTheDocument();
    isi("com.contoh.dompet", "Lagi");
    expect(await screen.findByText(/sudah ada di daftar/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hapus Dompet Uji" }));
    await waitFor(() => expect(fake.s.daftar).toEqual([]));
  });

  it("plugin menolak daftar: pesan galat tampil dan daftar tidak berubah", async () => {
    fake.s.tolakDaftar = true;
    buka();
    fireEvent.change(await screen.findByLabelText("Nama paket aplikasi"), { target: { value: "com.contoh.dompet" } });
    fireEvent.change(screen.getByLabelText("Label"), { target: { value: "Dompet Uji" } });
    fireEvent.click(screen.getByRole("button", { name: "Tambah ke daftar" }));
    expect(await screen.findByText("Daftar tidak sah.")).toBeInTheDocument();
    expect(screen.queryByText("Dompet Uji")).toBeNull();
  });

  it("nama paket penyedia tidak ditebak di UI (hanya contoh bentuk)", async () => {
    buka();
    const el = await screen.findByLabelText("Nama paket aplikasi");
    expect(el).toHaveAttribute("placeholder", "nama.perusahaan.aplikasi");
    expect(document.body.textContent).not.toMatch(/com\.(gojek|ovo|dana|shopee|bca|bri|bni|mandiri)/i);
  });
});

describe("Pendamping Android: antrean ke Perlu dicek", () => {
  const antreanCampur = () => [
    butir("a1", "Pembayaran berhasil", "Kamu bayar Rp50.000 ke Toko Contoh."),
    butir("a2", "Top up berhasil", "Top up Rp 200.000 dari Bank Contoh berhasil."),
    butir("a3", "Promo spesial", "Cashback 50% hingga Rp 25.000 untuk pembayaran pertama kamu hari ini!")
  ];

  it("Proses sekarang: draf android masuk Perlu dicek (bukan transaksi), promo dibuang, top up menunggu keputusan", async () => {
    fake.s.daftar = [{ paket: "com.contoh.dompet", label: "Dompet Uji" }];
    fake.s.antrean = antreanCampur();
    window.location.hash = "#/keuangan-keluarga/pengaturan";
    buka();
    fireEvent.click(await screen.findByRole("button", { name: "Proses sekarang" }));
    expect(await screen.findByText(/1 draf baru masuk/)).toBeInTheDocument();
    const draf = drafTersimpan();
    expect(draf).toHaveLength(1);
    expect(draf[0]).toMatchObject({ sumber: "android", nominal: 50000, jenis: "keluar", penyedia: "Dompet Uji", status: "baru" });
    expect(blob().transactions ?? []).toEqual([]);
    expect(await screen.findByText(/Kemungkinan pindah dana antar dompet sendiri/)).toBeInTheDocument();
    expect(fake.s.antrean.map((b) => b.id)).toEqual(["a2"]); // hanya yang menunggu keputusan tersisa
  });

  it("keputusan pindah dana: catat sebagai pemasukan menjadi draf lalu hilang dari antrean; abaikan menghapus tanpa draf", async () => {
    fake.s.daftar = [{ paket: "com.contoh.dompet", label: "Dompet Uji" }];
    fake.s.antrean = [antreanCampur()[1], butir("a4", "Transfer Berhasil", "Transfer ke GOPAY TOPUP Rp200.000 berhasil.")];
    buka();
    fireEvent.click(await screen.findByRole("button", { name: "Proses sekarang" }));
    fireEvent.click((await screen.findAllByRole("button", { name: "Catat sebagai pemasukan" }))[0]);
    await waitFor(() => expect(drafTersimpan()).toHaveLength(1));
    expect(drafTersimpan()[0]).toMatchObject({ jenis: "masuk", nominal: 200000, sumber: "android" });
    fireEvent.click(await screen.findByRole("button", { name: "Abaikan" }));
    await waitFor(() => expect(fake.s.antrean).toEqual([]));
    expect(drafTersimpan()).toHaveLength(1);
  });

  it("OTP: tidak ada draf, tidak tampil di layar, tidak masuk konsol atau penyimpanan", async () => {
    fake.s.daftar = [{ paket: "com.contoh.dompet", label: "Dompet Uji" }];
    fake.s.antrean = [butir("o1", "Kode verifikasi", "Kode OTP kamu 482913. Jangan bagikan ke siapa pun.")];
    buka();
    fireEvent.click(await screen.findByRole("button", { name: "Proses sekarang" }));
    await waitFor(() => expect(fake.s.antrean).toEqual([]));
    expect(drafTersimpan()).toHaveLength(0);
    expect(document.body.textContent).not.toContain("482913");
    expect(JSON.stringify({ ...localStorage })).not.toContain("482913");
    const log = konsol.flatMap((s) => s.mock.calls).map((c) => c.map(String).join(" ")).join("\n");
    expect(log).not.toContain("482913");
  });

  it("penyaluran otomatis saat Keuangan dibuka (tanpa membuka layar Pendamping)", async () => {
    fake.s.daftar = [{ paket: "com.contoh.dompet", label: "Dompet Uji" }];
    fake.s.antrean = [butir("a1", "Pembayaran berhasil", "Kamu bayar Rp50.000 ke Toko Contoh.")];
    buka("#/keuangan-keluarga/ringkasan");
    await waitFor(() => expect(drafTersimpan()).toHaveLength(1));
    expect(fake.s.antrean).toEqual([]);
  });

  it("plugin memberi tahu ada butir baru: diproses otomatis", async () => {
    fake.s.daftar = [{ paket: "com.contoh.dompet", label: "Dompet Uji" }];
    buka("#/keuangan-keluarga/ringkasan");
    await waitFor(() => expect(fake.s.pendengar.length).toBeGreaterThan(0));
    fake.s.antrean = [butir("a9", "Pembayaran berhasil", "Kamu bayar Rp77.000 ke Toko Baru.")];
    fake.s.pendengar.forEach((f) => f());
    await waitFor(() => expect(drafTersimpan()).toHaveLength(1));
    expect(drafTersimpan()[0].nominal).toBe(77000);
  });

  it("di luar app pendamping: tidak ada penyaluran otomatis dan tidak menyentuh plugin", async () => {
    fake.s.native = false;
    fake.s.antrean = [butir("a1", "Pembayaran berhasil", "Kamu bayar Rp50.000 ke Toko Contoh.")];
    buka("#/keuangan-keluarga/ringkasan");
    await screen.findByRole("heading", { level: 1, name: "Ringkasan" });
    expect(drafTersimpan()).toHaveLength(0);
    expect(fake.s.pendengar).toEqual([]);
  });
});

describe("Pendamping Android: matikan, tautan, dan peran", () => {
  it("matikan sepenuhnya: konfirmasi dulu, lalu antrean dan daftar dikosongkan", async () => {
    fake.s.daftar = [{ paket: "com.contoh.dompet", label: "Dompet Uji" }];
    fake.s.antrean = [butir("a1", "Pembayaran berhasil", "Kamu bayar Rp50.000 ke Toko Contoh.")];
    buka();
    fireEvent.click(await screen.findByRole("button", { name: "Matikan pembacaan notifikasi" }));
    expect(fake.s.panggilan).not.toContain("matikan");
    expect(screen.getByText(/Yakin\?/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ya, matikan" }));
    await waitFor(() => expect(fake.s.panggilan).toContain("matikan"));
    expect(fake.s.daftar).toEqual([]);
    expect(await screen.findByText(/Selama daftar kosong/)).toBeInTheDocument();
  });

  it("batal mematikan tidak mengubah apa pun", async () => {
    fake.s.daftar = [{ paket: "com.contoh.dompet", label: "Dompet Uji" }];
    buka();
    fireEvent.click(await screen.findByRole("button", { name: "Matikan pembacaan notifikasi" }));
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(fake.s.panggilan).not.toContain("matikan");
    expect(fake.s.daftar).toHaveLength(1);
  });

  it("tautan di Pengaturan Keuangan hanya di app pendamping", async () => {
    buka("#/keuangan-keluarga/pengaturan");
    expect(await screen.findByRole("link", { name: /Pendamping Android/ })).toHaveAttribute("href", "#/keuangan-keluarga/android");
  });

  it("anggota keluarga non-admin: kontrol dinonaktifkan atau tidak tampil, dan tidak ada penyaluran otomatis", async () => {
    keluarga.status = "active";
    keluarga.canEditFinance = false;
    fake.s.daftar = [{ paket: "com.contoh.dompet", label: "Dompet Uji" }];
    fake.s.antrean = [butir("a1", "Pembayaran berhasil", "Kamu bayar Rp50.000 ke Toko Contoh.")];
    buka();
    await waitFor(() => expect(screen.getByText(/Hanya admin keluarga yang bisa mengelola/)).toBeInTheDocument());
    expect(screen.queryByLabelText("Nama paket aplikasi")).toBeNull();
    expect(screen.getByRole("button", { name: "Proses sekarang" })).toBeDisabled();
    expect(fake.s.antrean).toHaveLength(1);
  });
});
