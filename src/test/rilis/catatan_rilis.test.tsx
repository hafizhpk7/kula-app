import "@testing-library/jest-dom/vitest";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const flags = vi.hoisted(() => ({ tur: false }));
vi.mock("../../config/features", async (asli) => {
  const m = await asli<typeof import("../../config/features")>();
  return {
    ...m,
    FEATURES: {
      ...m.FEATURES,
      catatanRilis: true,
      bantuan: true,
      tumbuhKembang: true,
      fotoMomen: true,
      imporCsv: true,
      drafTransaksi: true,
      revisiBayi: true,
      get tur() {
        return flags.tur;
      }
    }
  };
});

import { CATATAN, VERSI_SEKARANG, butirTersedia, rilisBaruSejak, type BenderaRilis } from "../../modules/rilis/catatan";
import { bacaVersiDilihat, simpanVersiDilihat } from "../../modules/rilis/penanda";
import { IsiRilis, PengingatRilis } from "../../modules/rilis/PengingatRilis";
import { RiwayatIsi } from "../../modules/rilis/RiwayatPage";

const NYALA: BenderaRilis = { tumbuhKembang: true, revisiBayi: true, fotoMomen: true, drafTransaksi: true, imporCsv: true, bantuan: true, tur: true, kabarFitur: true };
const MATI: BenderaRilis = { tumbuhKembang: false, revisiBayi: false, fotoMomen: false, drafTransaksi: false, imporCsv: false, bantuan: false, tur: false, kabarFitur: false };

beforeEach(() => {
  localStorage.clear();
  flags.tur = false;
});

const pasang = (awal = "/") =>
  render(
    <MemoryRouter initialEntries={[awal]}>
      <PengingatRilis />
    </MemoryRouter>
  );

describe("data catatan rilis", () => {
  it("versi unik, tanggal sah, terbaru di depan, VERSI_SEKARANG = entri pertama", () => {
    expect(new Set(CATATAN.map((r) => r.versi)).size).toBe(CATATAN.length);
    for (const r of CATATAN) expect(r.tanggal).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const tgl = CATATAN.map((r) => r.tanggal);
    expect([...tgl].sort().reverse()).toEqual(tgl);
    expect(VERSI_SEKARANG).toBe(CATATAN[0].versi);
  });

  it("butir mengikuti flag", () => {
    // Diubah sengaja: entri teratas kini 1.1; butir 1.0 diperiksa lewat CATATAN[1].
    const r11 = CATATAN[0];
    const r10 = CATATAN[1];
    expect(r11.versi).toBe("1.1");
    expect(r10.versi).toBe("1.0");
    for (const r of [r11, r10]) expect(butirTersedia(r, MATI)).toEqual([]);
    expect(butirTersedia(r10, NYALA).map((b) => b.id)).toEqual(["momen-foto", "impor-csv", "bantuan"]);
    expect(butirTersedia(r10, { ...NYALA, imporCsv: false }).map((b) => b.id)).not.toContain("impor-csv");
    expect(butirTersedia(r11, NYALA).map((b) => b.id)).toEqual(["tur", "kabar-fitur"]);
    expect(butirTersedia(r11, { ...NYALA, tur: false }).map((b) => b.id)).toEqual(["kabar-fitur"]);
    expect(butirTersedia(r11, { ...NYALA, bantuan: false }).map((b) => b.id)).toEqual(["kabar-fitur"]);
    expect(butirTersedia(r11, { ...NYALA, kabarFitur: false }).map((b) => b.id)).toEqual(["tur"]);
  });

  it("rilisBaruSejak: kosong bila sudah terbaru, semua bila belum pernah atau versi asing", () => {
    const d = [{ versi: "3", tanggal: "2026-03-01", butir: [] }, { versi: "2", tanggal: "2026-02-01", butir: [] }, { versi: "1", tanggal: "2026-01-01", butir: [] }];
    expect(rilisBaruSejak("3", d)).toEqual([]);
    expect(rilisBaruSejak("1", d).map((r) => r.versi)).toEqual(["3", "2"]);
    expect(rilisBaruSejak(null, d)).toHaveLength(3);
    expect(rilisBaruSejak("zzz", d)).toHaveLength(3);
  });

  it("penyimpanan yang melempar galat tidak merusak", () => {
    const g = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("x");
    });
    const s = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("x");
    });
    expect(bacaVersiDilihat()).toBeNull();
    expect(() => simpanVersiDilihat("1.0")).not.toThrow();
    g.mockRestore();
    s.mockRestore();
  });
});

describe("lembar Baru di Kula", () => {
  it("muncul di Beranda Kula untuk pengguna yang belum melihat; Oke, mengerti menyimpan versi", () => {
    pasang("/");
    expect(screen.getByRole("dialog", { name: `Baru di Kula ${VERSI_SEKARANG}` })).toBeInTheDocument();
    expect(screen.getByText("Foto di Momen")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Lihat panduan foto Momen" })).toHaveAttribute("href", "/bantuan/momen-foto");
    fireEvent.click(screen.getByRole("button", { name: "Oke, mengerti" }));
    expect(localStorage.getItem("kula_rilis_dilihat_v1")).toBe(VERSI_SEKARANG);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("tidak muncul di halaman lain atau bila versi sudah dilihat", () => {
    pasang("/bayi/jadwal");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("sudah melihat versi terbaru: tidak muncul", () => {
    localStorage.setItem("kula_rilis_dilihat_v1", VERSI_SEKARANG);
    pasang("/bayi/beranda");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("ditunda selama ajakan tur Bayi belum dijawab", () => {
    flags.tur = true;
    pasang("/bayi/beranda");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(localStorage.getItem("kula_rilis_dilihat_v1")).toBeNull();
  });

  it("tur sudah dijawab: lembar muncul; Esc menutup dan menyimpan", () => {
    flags.tur = true;
    localStorage.setItem("kula_tur_v1_bayi", "lewati");
    pasang("/");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(localStorage.getItem("kula_rilis_dilihat_v1")).toBe(VERSI_SEKARANG);
  });

  it("memuat tautan Lihat riwayat pembaruan", () => {
    pasang("/");
    expect(screen.getByRole("link", { name: "Lihat riwayat pembaruan" })).toHaveAttribute("href", "/pembaruan");
  });

  it("butir tanpa panduan tersedia tidak menampilkan tautan panduan", () => {
    render(
      <MemoryRouter>
        <IsiRilis rilis={CATATAN} bendera={{ ...NYALA, bantuan: false }} onTutup={() => {}} />
      </MemoryRouter>
    );
    expect(screen.queryByRole("link", { name: /Lihat panduan/ })).toBeNull();
  });
});

describe("Riwayat pembaruan", () => {
  it("menampilkan rilis dengan butir yang tersedia; flag mati: tidak ada rilis kosong", () => {
    const { unmount } = render(<RiwayatIsi bendera={NYALA} />);
    expect(screen.getByRole("heading", { name: `Kula ${VERSI_SEKARANG}` })).toBeInTheDocument();
    unmount();
    render(<RiwayatIsi bendera={MATI} />);
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
  });
});
