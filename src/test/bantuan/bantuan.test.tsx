import "@testing-library/jest-dom/vitest";
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ARTIKEL, artikelTersedia, cariPanduan, type BenderaBantuan } from "../../modules/bantuan/artikel";
import { BantuanIsi } from "../../modules/bantuan/BantuanPage";
import { ArtikelIsi } from "../../modules/bantuan/ArtikelPage";

vi.mock("../../shell/components/AccountMenu", () => ({ AccountMenu: () => null }));

const MATI: BenderaBantuan = { tumbuhKembang: false, revisiBayi: false, fotoMomen: false, drafTransaksi: false, imporCsv: false };
const NYALA: BenderaBantuan = { tumbuhKembang: true, revisiBayi: true, fotoMomen: true, drafTransaksi: true, imporCsv: true };
const ids = (b: BenderaBantuan) => artikelTersedia(b).map((a) => a.id);

const tampil = (b: BenderaBantuan, awal = "/bantuan") =>
  render(
    <MemoryRouter initialEntries={[awal]}>
      <Routes>
        <Route path="/bantuan" element={<BantuanIsi bendera={b} />} />
        <Route path="/bantuan/:id" element={<ArtikelIsi id="momen-foto" bendera={b} />} />
      </Routes>
    </MemoryRouter>
  );

describe("Bantuan: panduan mengikuti flag", () => {
  it("semua flag mati: hanya panduan yang tidak butuh flag", () => {
    expect(ids(MATI)).toEqual(["imunisasi", "transaksi"]);
  });

  it("semua flag menyala: semua panduan tersedia", () => {
    expect(ids(NYALA)).toEqual(ARTIKEL.map((a) => a.id));
  });

  it("impor butuh imporCsv dan drafTransaksi; foto butuh fotoMomen", () => {
    expect(ids({ ...NYALA, drafTransaksi: false })).not.toContain("impor-mutasi");
    expect(ids({ ...NYALA, imporCsv: false })).not.toContain("impor-mutasi");
    expect(ids({ ...NYALA, fotoMomen: false })).not.toContain("momen-foto");
    expect(ids({ ...NYALA, tumbuhKembang: false })).toEqual(["imunisasi", "transaksi", "impor-mutasi"]);
  });

  it("pencarian: semua kata cocok, abaikan huruf besar dan tanda", () => {
    const daftar = artikelTersedia(NYALA);
    expect(cariPanduan(daftar, "IMPOR").map((a) => a.id)).toContain("impor-mutasi");
    expect(cariPanduan(daftar, "transfer antar bank")).toEqual([]);
    expect(cariPanduan(daftar, "  ")).toHaveLength(daftar.length);
  });

  it("tidak ada kata flag atau teknis di teks panduan", () => {
    const semua = JSON.stringify(ARTIKEL.map(({ judul, ringkas, langkah, masalah }) => ({ judul, ringkas, langkah, masalah })));
    expect(semua).not.toMatch(/flag|feature|VITE_|firestore/i);
  });
});

describe("Bantuan: layar", () => {
  it("daftar dikelompokkan per modul dan memuat tautan ke tiap panduan", () => {
    tampil(NYALA);
    expect(screen.getByRole("heading", { level: 1, name: "Bantuan" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Panduan Bayi" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Panduan Keuangan" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Mencatat imunisasi" })).toHaveAttribute("href", "/bantuan/imunisasi");
  });

  it("flag mati: panduan fitur mati tidak tampil", () => {
    tampil(MATI);
    expect(screen.queryByRole("link", { name: /foto/i })).toBeNull();
    expect(screen.queryByRole("link", { name: /Mengimpor/ })).toBeNull();
    expect(screen.getByRole("link", { name: "Mencatat transaksi" })).toBeInTheDocument();
  });

  it("pencarian tanpa hasil: pesan, topik pilihan, dan tombol hapus", () => {
    tampil(NYALA);
    fireEvent.change(screen.getByRole("searchbox", { name: "Cari panduan" }), { target: { value: "transfer antar bank" } });
    expect(screen.getByRole("heading", { name: /Belum ada panduan untuk/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Mengimpor mutasi rekening" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hapus pencarian" }));
    expect(screen.getByRole("heading", { name: "Panduan Bayi" })).toBeInTheDocument();
  });

  it("artikel: langkah berurutan, nama tombol tebal, panduan terkait, tombol buka", () => {
    tampil(NYALA, "/bantuan/momen-foto");
    expect(screen.getByRole("heading", { level: 1, name: "Menyimpan momen dengan foto" })).toHaveFocus();
    const langkah = screen.getAllByRole("listitem").filter((li) => li.textContent?.includes("Langkah "));
    expect(langkah.length).toBeGreaterThanOrEqual(4);
    expect(screen.getByText("Tambah momen", { selector: "strong" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Membaca grafik pertumbuhan" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Buka Momen" })).toHaveAttribute("href", "/bayi/momen");
  });

  it("artikel yang flag-nya mati dialihkan ke daftar", () => {
    tampil({ ...NYALA, fotoMomen: false }, "/bantuan/momen-foto");
    expect(screen.getByRole("heading", { level: 1, name: "Bantuan" })).toBeInTheDocument();
  });
});
