import "@testing-library/jest-dom/vitest";
import React from "react";
import { describe, it, expect, vi } from "vitest";
import fs from "fs";
import path from "path";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Plus } from "lucide-react";
import { Kartu, kelasKartu } from "../components/common/Kartu";
import { Tombol, TautanTombol, kelasTombol } from "../components/common/Tombol";
import { Field, Isian, Pilihan, IsianPanjang, bantuanId } from "../components/common/Field";
import { errId } from "../components/common/FieldError";
import { Halaman } from "../components/common/Halaman";

describe("Kartu (DS2)", () => {
  it("varian memberi padding dan latar yang benar", () => {
    expect(kelasKartu("biasa")).toContain("p-5");
    expect(kelasKartu("biasa")).toContain("bg-surface");
    expect(kelasKartu("rapat")).toContain("p-4");
    expect(kelasKartu("tanpaPadding")).not.toMatch(/\bp-\d/);
    expect(kelasKartu("tanpaPadding")).toContain("overflow-hidden");
    expect(kelasKartu("sorot", "uang")).toContain("bg-mod-uang-tint");
    expect(kelasKartu("sorot", "bayi")).toContain("bg-mod-bayi-tint");
    for (const v of ["biasa", "rapat", "tanpaPadding", "sorot"] as const) {
      expect(kelasKartu(v)).toContain("rounded-card");
      expect(kelasKartu(v)).toContain("shadow-[var(--shadow-card)]");
    }
  });

  it("judul jadi h2 dan nama wilayah kartu", () => {
    render(
      <Kartu judul="Terbaru" aksiJudul={<a href="#x">Lihat semua</a>}>
        isi
      </Kartu>
    );
    const wilayah = screen.getByRole("region", { name: "Terbaru" });
    expect(screen.getByRole("heading", { level: 2, name: "Terbaru" })).toBeInTheDocument();
    expect(wilayah).toContainElement(screen.getByRole("link", { name: "Lihat semua" }));
  });

  it("aksiJudul tidak tampil tanpa judul, dan tanpa judul tidak ada aria-labelledby otomatis", () => {
    const { container } = render(<Kartu aksiJudul={<a href="#x">Lihat semua</a>}>isi</Kartu>);
    expect(screen.queryByRole("link")).toBeNull();
    expect(container.firstElementChild).not.toHaveAttribute("aria-labelledby");
  });

  it("as, jarakIsi, tingkatJudul, dan className diteruskan", () => {
    render(
      <ul>
        <Kartu as="li" varian="rapat" jarakIsi="3" judul="Dompet" tingkatJudul={3} className="print:border-0" data-testid="k">
          isi
        </Kartu>
      </ul>
    );
    const k = screen.getByTestId("k");
    expect(k.tagName).toBe("LI");
    expect(k.className).toContain("space-y-3");
    expect(k.className).toContain("print:border-0");
    expect(screen.getByRole("heading", { level: 3, name: "Dompet" })).toBeInTheDocument();
  });
});

describe("Tombol dan TautanTombol (DS2)", () => {
  it("default type button, nada primer, ukuran 44px", () => {
    const klik = vi.fn();
    render(<Tombol onClick={klik}>Simpan</Tombol>);
    const t = screen.getByRole("button", { name: "Simpan" });
    expect(t).toHaveAttribute("type", "button");
    expect(t.className).toContain("bg-primary");
    expect(t.className).toContain("min-h-[44px]");
    fireEvent.click(t);
    expect(klik).toHaveBeenCalledTimes(1);
  });

  it("type submit tetap bisa", () => {
    render(<Tombol type="submit">Kirim</Tombol>);
    expect(screen.getByRole("button", { name: "Kirim" })).toHaveAttribute("type", "submit");
  });

  it("sibuk: nonaktif, aria-busy, label sibuk, dan tidak memanggil onClick", () => {
    const klik = vi.fn();
    render(
      <Tombol sibuk labelSibuk="Menyimpan…" onClick={klik}>
        Simpan
      </Tombol>
    );
    const t = screen.getByRole("button", { name: "Menyimpan…" });
    expect(t).toBeDisabled();
    expect(t).toHaveAttribute("aria-busy", "true");
    fireEvent.click(t);
    expect(klik).not.toHaveBeenCalled();
  });

  it("bahaya memakai danger-fg (bukan text-white), besar = 48px, penuh = w-full", () => {
    render(
      <Tombol nada="bahaya" ukuran="besar" penuh>
        Hapus keluarga
      </Tombol>
    );
    const t = screen.getByRole("button", { name: "Hapus keluarga" });
    expect(t.className).toContain("text-danger-fg");
    expect(t.className).not.toContain("text-white");
    expect(t.className).toContain("min-h-[48px]");
    expect(t.className).toContain("w-full");
  });

  it("nada modul dan sekunder", () => {
    expect(kelasTombol({ nada: "modul", modul: "uang" })).toContain("bg-mod-uang");
    expect(kelasTombol({ nada: "modul", modul: "bayi" })).toContain("text-mod-bayi-fg");
    expect(kelasTombol({ nada: "sekunder" })).toContain("border-border-strong");
    // @ts-expect-error nada "modul" wajib menyebut modul
    kelasTombol({ nada: "modul" });
  });

  it("ikon tersembunyi dari pembaca layar", () => {
    render(<Tombol ikon={Plus}>Catat</Tombol>);
    const svg = screen.getByRole("button", { name: "Catat" }).querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });

  it("TautanTombol merender tautan dengan href dan gaya tombol", () => {
    render(
      <MemoryRouter>
        <TautanTombol to="/keuangan-keluarga/laporan" nada="sekunder">
          Laporan
        </TautanTombol>
      </MemoryRouter>
    );
    const a = screen.getByRole("link", { name: "Laporan" });
    expect(a).toHaveAttribute("href", "/keuangan-keluarga/laporan");
    expect(a.className).toContain("rounded-full");
    expect(a.className).toContain("min-h-[44px]");
  });
});

describe("Field (DS2)", () => {
  it("label terhubung ke kontrol", () => {
    render(
      <Field id="tx-note" label="Catatan">
        <Isian />
      </Field>
    );
    const isian = screen.getByLabelText("Catatan");
    expect(isian.tagName).toBe("INPUT");
    expect(isian).toHaveAttribute("id", "tx-note");
    expect(isian).not.toHaveAttribute("aria-invalid");
    expect(isian.className).not.toContain("border-danger");
    expect(isian.className).toContain("min-h-[44px]");
  });

  it("galat: aria-invalid, aria-describedby, dan role alert", () => {
    render(
      <Field id="tx-amount" label="Nominal" bantuan="Tanpa titik" galat="Nominal belum diisi.">
        <Isian />
      </Field>
    );
    const isian = screen.getByLabelText("Nominal");
    expect(isian).toHaveAttribute("aria-invalid", "true");
    expect(isian.getAttribute("aria-describedby")?.split(" ")).toEqual([bantuanId("tx-amount"), errId("tx-amount")]);
    expect(screen.getByRole("alert")).toHaveTextContent("Nominal belum diisi.");
    expect(isian).toHaveAccessibleDescription("Tanpa titik Nominal belum diisi.");
    // aturan global aria-invalid kalah spesifisitas; batas merah lewat kelas
    expect(isian.className).toContain("border-danger");
  });

  it("aria-describedby milik kontrol digabung, bukan ditimpa", () => {
    render(
      <>
        <p id="info-lain">Info</p>
        <Field id="f1" label="Nama" bantuan="Nama panggilan">
          <Isian aria-describedby="info-lain" />
        </Field>
      </>
    );
    expect(screen.getByLabelText("Nama").getAttribute("aria-describedby")).toBe(`${bantuanId("f1")} info-lain`);
  });

  it("labelTersembunyi tetap memberi nama", () => {
    render(
      <Field id="cari" label="Cari transaksi" labelTersembunyi>
        <Isian type="search" latar="cekung" />
      </Field>
    );
    const isian = screen.getByRole("searchbox", { name: "Cari transaksi" });
    expect(isian.className).toContain("bg-surface-sunken");
    expect(screen.getByText("Cari transaksi")).toHaveClass("sr-only");
  });

  it("Pilihan dan IsianPanjang ikut konteks", () => {
    render(
      <>
        <Field id="kat" label="Kategori" galat="Pilih kategori.">
          <Pilihan>
            <option value="">-</option>
          </Pilihan>
        </Field>
        <Field id="cat" label="Isi">
          <IsianPanjang rows={3} />
        </Field>
      </>
    );
    expect(screen.getByLabelText("Kategori").tagName).toBe("SELECT");
    expect(screen.getByLabelText("Kategori")).toHaveAttribute("aria-invalid", "true");
    const ta = screen.getByLabelText("Isi");
    expect(ta.tagName).toBe("TEXTAREA");
    expect(ta.className).not.toContain("min-h-[44px]");
  });

  it("kontrol tanpa Field tetap jalan dengan aria-label sendiri", () => {
    render(<Isian aria-label="Kode undangan" />);
    expect(screen.getByRole("textbox", { name: "Kode undangan" })).not.toHaveAttribute("aria-invalid");
  });
});

describe("Token design system (DS2)", () => {
  const css = fs.readFileSync(path.resolve("src/index.css"), "utf-8");
  const blokGelap = css.slice(css.indexOf('[data-theme="dark"]'), css.indexOf("@theme"));
  const blokTerang = css.slice(0, css.indexOf('[data-theme="dark"]'));

  it("danger-fg ada di terang dan gelap, dan dipetakan ke utilitas", () => {
    expect(blokTerang).toMatch(/--danger-fg:\s*#FFFFFF/i);
    expect(blokGelap).toMatch(/--danger-fg:\s*#2A0F0A/i);
    expect(css).toContain("--color-danger-fg: var(--danger-fg)");
  });

  it("radius-badge dan skala teks ada", () => {
    expect(css).toMatch(/--radius-badge:\s*6px/);
    for (const n of [12, 13, 14, 15, 16, 18, 20, 26, 34]) expect(css).toContain(`--text-${n}: ${n}px`);
  });

  it("token dan utilitas tanpa pemakai sudah dihapus", () => {
    expect(css).not.toContain("card-elevated");
    expect(css).not.toContain("--accent-hover");
    expect(css).not.toContain("--chart-insurance");
  });
});

describe("Halaman (DS6)", () => {
  const dalamRouter = (ui: React.ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>);

  it("siap: judul h1, subjudul, aksi, isi; default jarak 4 dan lebar penuh", () => {
    const { container } = dalamRouter(
      <Halaman judul="Tagihan" subjudul="Bulan ini" aksi={<button>Ekspor</button>}>
        <p>isi</p>
      </Halaman>
    );
    expect(screen.getByRole("heading", { level: 1, name: "Tagihan" })).toBeInTheDocument();
    expect(screen.getByText("Bulan ini")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ekspor" })).toBeInTheDocument();
    expect(screen.getByText("isi")).toBeInTheDocument();
    const akar = container.firstElementChild as HTMLElement;
    expect(akar.className).toContain("space-y-4");
    expect(akar.className).not.toContain("max-w-");
    expect(akar).not.toHaveAttribute("aria-busy");
  });

  it("lebar dan jarak memetakan ke kelas", () => {
    const { container } = dalamRouter(
      <Halaman judul="A" lebar="duaKolom" jarak="5">
        x
      </Halaman>
    );
    const kelas = (container.firstElementChild as HTMLElement).className;
    expect(kelas).toContain("max-w-[880px]");
    expect(kelas).toContain("lg:max-w-5xl");
    expect(kelas).toContain("space-y-5");
  });

  it("induk: tautan kembali dengan nama yang jelas, tersembunyi saat cetak", () => {
    dalamRouter(
      <Halaman judul="Ringkasan dokter" induk={{ to: "/bayi/tumbuh-kembang", label: "Tumbuh kembang" }}>
        x
      </Halaman>
    );
    const a = screen.getByRole("link", { name: "Kembali ke Tumbuh kembang" });
    expect(a).toHaveAttribute("href", "/bayi/tumbuh-kembang");
    expect(a.className).toContain("min-h-[44px]");
    expect(a.parentElement).toHaveClass("no-print");
  });

  it("memuat: judul tetap tampil, isi dan aksi disembunyikan, aria-busy, hanya blok yang berdenyut", () => {
    const { container } = dalamRouter(
      <Halaman judul="Tagihan" status="memuat" aksi={<button>Ekspor</button>}>
        <p>isi</p>
      </Halaman>
    );
    expect(screen.getByRole("heading", { level: 1, name: "Tagihan" })).toBeInTheDocument();
    expect(screen.getByText("Memuat…")).toBeInTheDocument();
    expect(screen.queryByText("isi")).toBeNull();
    expect(screen.queryByRole("button", { name: "Ekspor" })).toBeNull();
    const akar = container.firstElementChild as HTMLElement;
    expect(akar).toHaveAttribute("aria-busy", "true");
    expect(akar.className).not.toContain("animate-pulse");
    expect(akar.querySelectorAll(".animate-pulse").length).toBe(3);
  });

  it("memuat memakai kerangka sendiri bila diberikan", () => {
    dalamRouter(
      <Halaman judul="A" status="memuat" kerangka={<p>kerangka khusus</p>}>
        x
      </Halaman>
    );
    expect(screen.getByText("kerangka khusus")).toBeInTheDocument();
  });

  it("galat: role alert, pesan, bantuan bawaan, dan Coba lagi memanggil ulangi", () => {
    const ulangi = vi.fn();
    dalamRouter(
      <Halaman judul="Tagihan" status="galat" galat={{ pesan: "Tagihan belum bisa dimuat.", ulangi }}>
        <p>isi</p>
      </Halaman>
    );
    expect(screen.getByRole("heading", { level: 1, name: "Tagihan" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Tagihan belum bisa dimuat.");
    expect(screen.getByRole("alert")).toHaveTextContent("Data Anda tetap aman.");
    expect(screen.queryByText("isi")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(ulangi).toHaveBeenCalledTimes(1);
  });

  it("galat tanpa ulangi tidak menampilkan tombol", () => {
    dalamRouter(
      <Halaman judul="A" status="galat" galat={{ pesan: "Gagal.", bantuan: "Hubungi kami." }}>
        x
      </Halaman>
    );
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("Hubungi kami.")).toBeInTheDocument();
  });
});
