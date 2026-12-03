import "@testing-library/jest-dom/vitest";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { Profile } from "../../types";

vi.mock("../../config/features", async (asli) => {
  const m = await asli<typeof import("../../config/features")>();
  return { ...m, FEATURES: { ...m.FEATURES, tur: true, bantuan: true, revisiBayi: true } };
});

import { Tur } from "../../modules/tur/Tur";
import { langkahTurBayi } from "../../modules/tur/langkahBayi";
import { bacaStatusTur, simpanStatusTur } from "../../modules/tur/penanda";
import { BerandaView } from "../../modules/bayi/beranda/BerandaView";

const KUNCI = "kula_tur_v1_bayi";

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '<div id="root"></div>';
});

const profil: Profile = {
  id: "b1",
  panggilan: "Kiko",
  tanggalLahir: "2026-01-15",
  schedule: [],
  records: [],
  insurance: { namaProduk: "", limitPerTahun: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, masaTungguBulan: 0, mekanisme: "", vaksinDikecualikan: "", catatan: "", checklist: [false, false, false, false] }
};

const beranda = (awal = "/bayi/beranda") =>
  render(
    <MemoryRouter initialEntries={[awal]}>
      <BerandaView profile={profil} paymentMode="HYBRID" tumbuhKembang={false} readOnly={false} onTandaiImunisasi={vi.fn()} onBuka={vi.fn()} sekarang={new Date(2026, 6, 20)} />
    </MemoryRouter>
  );

describe("penanda tur", () => {
  it("menyimpan dan membaca status; nilai asing diabaikan", () => {
    expect(bacaStatusTur("bayi")).toBeNull();
    simpanStatusTur("bayi", "selesai");
    expect(bacaStatusTur("bayi")).toBe("selesai");
    localStorage.setItem(KUNCI, "aneh");
    expect(bacaStatusTur("bayi")).toBeNull();
  });

  it("penyimpanan yang melempar galat tidak merusak", () => {
    const spy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("diblokir");
    });
    const set = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("diblokir");
    });
    expect(bacaStatusTur("bayi")).toBeNull();
    expect(() => simpanStatusTur("bayi", "lewati")).not.toThrow();
    spy.mockRestore();
    set.mockRestore();
  });
});

describe("langkah tur Bayi", () => {
  it("lima langkah; teks mengikuti flag", () => {
    const a = langkahTurBayi({ tumbuhKembang: true, bantuan: true });
    expect(a).toHaveLength(5);
    expect(a[3].isi).toContain("momen terakhir");
    expect(a[4].isi).toContain("Bantuan");
    const b = langkahTurBayi({ tumbuhKembang: false, bantuan: false });
    expect(b[3].isi).toContain("biaya vaksin");
    expect(b[4].isi).not.toContain("Bantuan");
  });
});

describe("kartu tur", () => {
  const langkah = langkahTurBayi({ tumbuhKembang: false, bantuan: true });

  it("dialog modal, fokus masuk ke kartu, Lanjut dan Kembali berpindah langkah", () => {
    render(<Tur langkah={langkah} onTutup={vi.fn()} />);
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveFocus();
    expect(screen.getByText("Langkah 1 dari 5")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Kembali" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Lanjut" }));
    expect(screen.getByText("Langkah 2 dari 5")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Kembali" }));
    expect(screen.getByText("Langkah 1 dari 5")).toBeInTheDocument();
  });

  it("langkah terakhir: tombol Selesai menutup dengan alasan selesai", () => {
    const tutup = vi.fn();
    render(<Tur langkah={langkah} onTutup={tutup} />);
    for (let n = 0; n < 4; n++) fireEvent.click(screen.getByRole("button", { name: "Lanjut" }));
    expect(screen.getByText("Langkah 5 dari 5")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Selesai" }));
    expect(tutup).toHaveBeenCalledWith("selesai");
  });

  it("Lewati tur dan Esc menutup dengan alasan lewati", () => {
    const tutup = vi.fn();
    render(<Tur langkah={langkah} onTutup={tutup} />);
    fireEvent.click(screen.getByRole("button", { name: "Lewati tur" }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(tutup).toHaveBeenCalledTimes(2);
    expect(tutup).toHaveBeenNthCalledWith(1, "lewati");
    expect(tutup).toHaveBeenNthCalledWith(2, "lewati");
  });

  it("Tab berputar di dalam kartu; halaman di belakang inert dan pulih saat tutup", () => {
    const { unmount } = render(<Tur langkah={langkah} onTutup={vi.fn()} />);
    expect(document.getElementById("root")).toHaveAttribute("inert");
    const lewati = screen.getByRole("button", { name: "Lewati tur" });
    const lanjut = screen.getByRole("button", { name: "Lanjut" });
    lanjut.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(lewati).toHaveFocus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(lanjut).toHaveFocus();
    unmount();
    expect(document.getElementById("root")).not.toHaveAttribute("inert");
  });
});

describe("Beranda dengan tur", () => {
  it("pengguna baru: ajakan tampil; Mulai tur membuka kartu; selesai menyimpan penanda dan ajakan hilang", () => {
    beranda();
    expect(screen.getByText(/Mau saya tunjukkan isi modul Bayi/)).toBeInTheDocument();
    expect(screen.getByText("Bisa diulang kapan saja dari Lainnya, lalu Bantuan.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mulai tur" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Lewati tur" }));
    expect(localStorage.getItem(KUNCI)).toBe("lewati");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByText(/Mau saya tunjukkan/)).toBeNull();
  });

  it("Nanti saja menyimpan penanda tanpa membuka tur", () => {
    beranda();
    fireEvent.click(screen.getByRole("button", { name: "Nanti saja" }));
    expect(localStorage.getItem(KUNCI)).toBe("lewati");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("sudah pernah selesai: tidak ada ajakan", () => {
    localStorage.setItem(KUNCI, "selesai");
    beranda();
    expect(screen.queryByText(/Mau saya tunjukkan/)).toBeNull();
  });

  it("?tur=1 membuka tur walau sudah selesai (ulangi dari Bantuan)", () => {
    localStorage.setItem(KUNCI, "selesai");
    beranda("/bayi/beranda?tur=1");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("mode baca-saja: tur tetap jalan dan hanya penanda yang ditulis", () => {
    render(
      <MemoryRouter>
        <BerandaView profile={profil} paymentMode="HYBRID" tumbuhKembang={false} readOnly={true} onTandaiImunisasi={vi.fn()} onBuka={vi.fn()} sekarang={new Date(2026, 6, 20)} />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole("button", { name: "Mulai tur" }));
    fireEvent.click(screen.getByRole("button", { name: "Lewati tur" }));
    expect(Object.keys(localStorage)).toEqual([KUNCI]);
  });
});
