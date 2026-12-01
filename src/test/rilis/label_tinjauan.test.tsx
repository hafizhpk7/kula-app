import "@testing-library/jest-dom/vitest";
import React from "react";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { Profile } from "../../types";
import { MpasiHalaman } from "../../modules/bayi/mpasi/components/MpasiHalaman";
import { KartuStimulasi } from "../../modules/bayi/tumbuhkembang/components/KartuStimulasi";
import { DisclaimerTumbuhKembang } from "../../modules/bayi/tumbuhkembang/components/DisclaimerTumbuhKembang";
import { SumberBatasan } from "../../modules/bayi/tumbuhkembang/components/SumberBatasan";
import { DISCLAIMER } from "../../modules/bayi/tumbuhkembang/logic/istilah";
import { PanduanReaksi } from "../../modules/bayi/mpasi/components/PanduanReaksi";
import { KONTEN_MPASI } from "../../modules/bayi/mpasi/logika";

// R0.4: label "menunggu tinjauan tenaga kesehatan" harus tetap tampil selama konten perluReview: true.

const AKAR = "src/modules/bayi/tumbuhkembang/content";
function berkasJson(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? berkasJson(p) : p.endsWith(".json") ? [p] : [];
  });
}
/** Berkas konten yang memuat bendera perluReview (di akar dokumen), beserta nilainya. */
const BENDERA = berkasJson(AKAR)
  .map((p) => ({ p, j: JSON.parse(readFileSync(p, "utf8")) as { perluReview?: unknown } }))
  .filter(({ j }) => "perluReview" in j)
  .map(({ p, j }) => ({ p, nilai: j.perluReview }));

const LABEL = /(menunggu tinjauan|belum ditinjau) tenaga kesehatan/i;

describe("bendera perluReview di berkas konten", () => {
  it("setiap berkas konten yang punya bendera memakai boolean, dan ada yang ditemukan", () => {
    expect(BENDERA.length).toBeGreaterThan(20); // KPSP 16, aturan, aturan pertumbuhan, stimulasi, mpasi, resep
    for (const b of BENDERA) expect(typeof b.nilai, b.p).toBe("boolean");
  });

  it("selama ada konten yang perluReview: true, teks sumber bersama menyatakan belum ditinjau", () => {
    const adaBelumDitinjau = BENDERA.some((b) => b.nilai === true);
    if (adaBelumDitinjau) expect(DISCLAIMER.sumber).toMatch(/belum ditinjau tenaga kesehatan/i);
  });
});

describe("label tinjauan tampil di layar yang memakai konten itu", () => {
  const insurance = { namaProduk: "", limitPerTahun: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, masaTungguBulan: 0, mekanisme: "", vaksinDikecualikan: "", catatan: "", checklist: [false, false, false, false] };
  const profil = (tanggalLahir: string): Profile => ({ id: "b1", panggilan: "Kiko", tanggalLahir, schedule: [], records: [], insurance } as Profile);

  it("disclaimer bersama Tumbuh kembang (KPSP, Ringkasan dokter, Lainnya)", () => {
    render(<DisclaimerTumbuhKembang />);
    expect(screen.getByText(LABEL)).toBeInTheDocument();
  });

  it("lembar 'Sumber dan batasan' (Milestone, Pertumbuhan, Stimulasi, Hub)", () => {
    render(<SumberBatasan />);
    fireEvent.click(screen.getByRole("button", { name: /Sumber dan batasan/ }));
    expect(screen.getByText(LABEL)).toBeInTheDocument();
  });

  it("MPASI: kartu sumber menyatakan menunggu tinjauan", () => {
    render(
      <MpasiHalaman
        profile={profil("2026-05-01")}
        peran={{ mode: "guest", isAdmin: false }}
        onSimpan={vi.fn(() => true)}
        onHapus={vi.fn()}
        catat={false}
        onTutupCatat={vi.fn()}
        sekarang={new Date(2026, 10, 24)}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /Sumber dan anjuran umum/ }));
    expect(screen.getAllByText(LABEL).length).toBeGreaterThan(0);
  });

  it("MPASI: panduan reaksi tidak biasa menyatakan menunggu tinjauan, dan label itu mengikuti perluReview", () => {
    const { unmount } = render(<PanduanReaksi />);
    expect(screen.getByText(LABEL)).toBeInTheDocument();
    unmount();
    const asli = KONTEN_MPASI.perluReview;
    try {
      KONTEN_MPASI.perluReview = false;
      render(<PanduanReaksi />);
      expect(screen.queryByText(LABEL)).not.toBeInTheDocument();
    } finally {
      KONTEN_MPASI.perluReview = asli;
    }
  });

  it("Stimulasi: kartu aktivitas tidak menampilkan label tinjauan (dihapus atas keputusan pemilik; data tetap perluReview)", () => {
    const store = new Map<string, string>();
    const penyimpanan = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } as unknown as Storage;
    render(
      <KartuStimulasi
        profile={{ ...profil("2026-01-01") }}
        peran={{ mode: "guest", isAdmin: false }}
        onSimpan={vi.fn(() => true)}
        onHapus={vi.fn()}
        sekarang={new Date(2026, 6, 13)}
        penyimpanan={penyimpanan}
      />
    );
    expect(screen.queryAllByText(LABEL)).toHaveLength(0);
  });
});
