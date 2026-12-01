import "@testing-library/jest-dom/vitest";
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Profile } from "../../types";
import { KartuStimulasi } from "../../modules/bayi/tumbuhkembang/components/KartuStimulasi";
import { CATATAN_KESELAMATAN, catatanKeselamatanUntukUmur } from "../../modules/bayi/tumbuhkembang/stimulasiKonten";

const SEKARANG = new Date(2026, 6, 13); // 13 Juli 2026
const profil = (tanggalLahir: string): Profile => ({
  id: "b1",
  panggilan: "Kiko",
  tanggalLahir,
  schedule: [],
  records: [],
  insurance: { namaProduk: "", limitPerTahun: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, masaTungguBulan: 0, mekanisme: "", vaksinDikecualikan: "", catatan: "", checklist: [false, false, false, false] }
});
const palsu = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } as unknown as Storage;
};
const tampil = (tanggalLahir: string) =>
  render(<KartuStimulasi profile={profil(tanggalLahir)} peran={{ mode: "guest", isAdmin: false }} onSimpan={vi.fn(() => true)} onHapus={vi.fn()} sekarang={SEKARANG} penyimpanan={palsu()} />);

describe("catatan keselamatan: konten", () => {
  it("satu catatan 'sentuhan aman', 36-72 bulan, perluReview, tiap butir bersumber dengan halaman", () => {
    expect(CATATAN_KESELAMATAN).toHaveLength(1);
    const c = CATATAN_KESELAMATAN[0];
    expect([c.id, c.umurMinBulan, c.umurMaxBulan, c.perluReview]).toEqual(["sentuhan-aman", 36, 72, true]);
    expect(c.butir).toHaveLength(6);
    for (const b of c.butir) {
      expect(b.teks.length).toBeGreaterThan(30);
      expect(b.sumber.length).toBeGreaterThan(0);
      expect(Number.isInteger(b.halamanPdf)).toBe(true);
    }
    expect([...new Set(c.butir.map((b) => `${b.sumber}:${b.halamanPdf}`))].sort()).toEqual(["Buku KIA 2024:47", "Pedoman SDIDTK 2022 (Kemenkes):79", "Pedoman SDIDTK 2022 (Kemenkes):87"]);
  });

  it("tanpa label diagnosis, klaim berlebihan, atau tautan", () => {
    const teks = JSON.stringify(CATATAN_KESELAMATAN).toLowerCase();
    for (const k of ["terlambat", "abnormal", "gagal", "diagnosis", "autis", "gangguan", "dijamin", "terbukti", "http", "www."]) expect(teks, k).not.toContain(k);
  });

  it("hanya untuk umur 36-72 bulan; umur kosong atau di luar rentang tanpa catatan", () => {
    expect(catatanKeselamatanUntukUmur(35)).toEqual([]);
    expect(catatanKeselamatanUntukUmur(36)).toHaveLength(1);
    expect(catatanKeselamatanUntukUmur(72)).toHaveLength(1);
    expect(catatanKeselamatanUntukUmur(73)).toEqual([]);
    expect(catatanKeselamatanUntukUmur(null)).toEqual([]);
  });
});

describe("catatan keselamatan: kartu", () => {
  it("umur 38 bulan: catatan tampil tertutup, terbuka menampilkan kutipan, sumber, dan label tinjauan", () => {
    tampil("2023-05-01");
    const kotak = screen.getByTestId("catatan-keselamatan") as HTMLDetailsElement;
    expect(kotak.open).toBe(false);
    expect(screen.getByText(/Catatan keselamatan: sentuhan yang aman dan area pribadi/)).toBeInTheDocument();
    fireEvent.click(screen.getByText(/Catatan keselamatan:/));
    for (const b of CATATAN_KESELAMATAN[0].butir) expect(screen.getByText(b.teks)).toBeInTheDocument();
    expect(screen.getAllByText(/Buku KIA 2024, halaman PDF 47/).length).toBeGreaterThan(0);
    expect(within(kotak).getByText(/menunggu tinjauan tenaga kesehatan/)).toBeInTheDocument();
    expect(within(kotak).getByText(/bukan aktivitas dan bukan penilaian/)).toBeInTheDocument();
  });

  it("bukan aktivitas: tidak ada tombol 'Sudah dicoba' atau sembunyikan khusus catatan, dan tidak ada di umur 6 bulan", () => {
    const { unmount } = tampil("2026-01-01");
    expect(screen.queryByTestId("catatan-keselamatan")).not.toBeInTheDocument();
    unmount();
    tampil("2023-05-01");
    expect(screen.getAllByRole("button", { name: "Sudah dicoba" })).toHaveLength(1);
  });

  it("umur 74 bulan: aktivitas belum tersedia dan tanpa catatan; pesan menyebut batas 72 bulan", () => {
    tampil("2020-05-01");
    expect(screen.getByText("Aktivitas untuk umur ini belum tersedia.")).toBeInTheDocument();
    expect(screen.getByText(/untuk umur 0 sampai 72 bulan/)).toBeInTheDocument();
    expect(screen.queryByTestId("catatan-keselamatan")).not.toBeInTheDocument();
  });
});

describe("catatan keselamatan: validasi build", () => {
  const jalankan = (ubah: (d: Record<string, unknown>[]) => void) => {
    const dir = mkdtempSync(join(tmpdir(), "kula-konten-"));
    cpSync("src/modules/bayi/tumbuhkembang/content", dir, { recursive: true });
    const berkas = join(dir, "stimulasi", "catatan-keselamatan.json");
    const d = JSON.parse(readFileSync(berkas, "utf8"));
    ubah(d);
    writeFileSync(berkas, JSON.stringify(d));
    try {
      execFileSync("node", ["scripts/validasi-konten.mjs"], { env: { ...process.env, KULA_KONTEN_DIR: dir }, stdio: "pipe" });
      return "";
    } catch (e) {
      return String((e as { stderr?: Buffer }).stderr ?? "");
    }
  };
  it("lolos bila utuh; gagal bila butir tanpa sumber, halaman, atau perluReview", () => {
    expect(jalankan(() => {})).toBe("");
    expect(jalankan((d) => { (d[0].butir as Record<string, unknown>[])[0].sumber = ""; })).toMatch(/sumber kosong/);
    expect(jalankan((d) => { delete (d[0].butir as Record<string, unknown>[])[0].halamanPdf; })).toMatch(/halamanPdf/);
    expect(jalankan((d) => { delete d[0].perluReview; })).toMatch(/perluReview/);
  });
});
