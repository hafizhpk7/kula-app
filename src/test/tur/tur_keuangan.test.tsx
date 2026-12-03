import "@testing-library/jest-dom/vitest";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

vi.mock("../../config/features", async (asli) => {
  const m = await asli<typeof import("../../config/features")>();
  return { ...m, FEATURES: { ...m.FEATURES, tur: true, bantuan: true, revisiBayi: true } };
});

import { TurKeuangan } from "../../modules/tur/TurKeuangan";
import { langkahTurKeuangan } from "../../modules/tur/langkahKeuangan";
import { BantuanIsi } from "../../modules/bantuan/BantuanPage";

const KUNCI = "kula_tur_v1_keuangan";

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '<div id="root"></div>';
});

const pasang = (awal = "/keuangan-keluarga/ringkasan") =>
  render(
    <MemoryRouter initialEntries={[awal]}>
      <TurKeuangan />
    </MemoryRouter>
  );

describe("langkah tur Keuangan", () => {
  it("lima langkah dengan target nav dan tombol Catat; Bantuan hanya disebut bila ada", () => {
    const a = langkahTurKeuangan({ bantuan: true });
    expect(a).toHaveLength(5);
    expect(a.map((l) => l.id)).toEqual(["ringkasan", "catat", "transaksi", "anggaran", "tabungan"]);
    expect(a[4].isi).toContain("Bantuan");
    expect(langkahTurKeuangan({ bantuan: false })[4].isi).not.toContain("Bantuan");
  });
});

describe("tur Keuangan", () => {
  it("ajakan tampil; Mulai tur membuka dialog; Lewati tur menyimpan penanda keuangan saja", () => {
    pasang();
    expect(screen.getByText(/Mau saya tunjukkan isi modul Keuangan/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mulai tur" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Lewati tur" }));
    expect(Object.keys(localStorage)).toEqual([KUNCI]);
    expect(localStorage.getItem(KUNCI)).toBe("lewati");
    expect(screen.queryByText(/Mau saya tunjukkan/)).toBeNull();
  });

  it("selesai di langkah kelima menyimpan 'selesai'", () => {
    pasang();
    fireEvent.click(screen.getByRole("button", { name: "Mulai tur" }));
    for (let n = 0; n < 4; n++) fireEvent.click(screen.getByRole("button", { name: "Lanjut" }));
    fireEvent.click(screen.getByRole("button", { name: "Selesai" }));
    expect(localStorage.getItem(KUNCI)).toBe("selesai");
  });

  it("penanda Bayi tidak memengaruhi ajakan Keuangan", () => {
    localStorage.setItem("kula_tur_v1_bayi", "selesai");
    pasang();
    expect(screen.getByText(/Mau saya tunjukkan isi modul Keuangan/)).toBeInTheDocument();
  });

  it("?tur=1 membuka tur walau sudah selesai", () => {
    localStorage.setItem(KUNCI, "selesai");
    pasang("/keuangan-keluarga/ringkasan?tur=1");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});

describe("Bantuan: ulangi tur", () => {
  it("dua tombol Ulangi tur menuju layar masing-masing", () => {
    render(
      <MemoryRouter initialEntries={["/bantuan"]}>
        <BantuanIsi bendera={{ tumbuhKembang: true, revisiBayi: true, fotoMomen: false, drafTransaksi: false, imporCsv: false }} />
      </MemoryRouter>
    );
    expect(screen.getByRole("link", { name: "Ulangi tur Bayi" })).toHaveAttribute("href", "/bayi/beranda?tur=1");
    expect(screen.getByRole("link", { name: "Ulangi tur Keuangan" })).toHaveAttribute("href", "/keuangan-keluarga/ringkasan?tur=1");
  });
});
