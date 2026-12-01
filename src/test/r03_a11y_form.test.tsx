import "@testing-library/jest-dom/vitest";
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

// R0.3 (A11Y-3): form Bayi, Keluarga, dan Gabung memakai FieldError + aria-invalid + aria-describedby.

vi.mock("../services/firebase", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({
  collection: vi.fn(),
  doc: vi.fn(),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  limit: vi.fn(),
  query: vi.fn()
}));
vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({ user: null, isGuest: false })
}));
vi.mock("../components/common/Toast", () => ({
  useToast: () => ({ showToast: vi.fn() })
}));
vi.mock("../config/features", () => ({
  FEATURES: { tumbuhKembang: true, revisiBayi: false, fotoMomen: false, animasiTumbuh: false, mpasi: false, resep: false, asisten: false }
}));
vi.mock("../shell/family/context/FamilyContext", () => ({
  useFamily: () => ({ status: "none", actions: { createFamily: vi.fn(), joinFamily: vi.fn() } })
}));
vi.mock("../shell/components/AppShell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div>
}));
const previewInvite = vi.hoisted(() => vi.fn());
vi.mock("../shell/family/service/family", () => ({
  previewInvite,
  migratePersonalFinanceToFamily: vi.fn()
}));

import { OnboardingModal } from "../modules/bayi/components/OnboardingModal";
import { ProfileModal } from "../modules/bayi/components/ProfileModal";
import { CustomRowModal } from "../modules/bayi/components/CustomRowModal";
import { RenameSheet } from "../shell/family/components/RenameSheet";
import { CreateFamilySheet } from "../shell/family/components/CreateFamilySheet";
import { JoinPage } from "../shell/family/pages/JoinPage";

/** Kolom ditandai salah dan terhubung ke pesan `role="alert"` yang berisi teks yang diharapkan. */
function ekspekKolomSalah(kolom: HTMLElement, teks: RegExp) {
  expect(kolom).toHaveAttribute("aria-invalid", "true");
  const idPesan = kolom.getAttribute("aria-describedby")?.split(" ").find((i) => i.endsWith("-err"));
  expect(idPesan).toBeTruthy();
  const pesan = document.getElementById(idPesan!);
  expect(pesan).toHaveAttribute("role", "alert");
  expect(pesan).toHaveTextContent(teks);
}

describe("OnboardingModal", () => {
  it("nama kosong: pesan di bawah kolom, kolom aria-invalid dan difokuskan; mengetik menghapus galat", () => {
    render(<OnboardingModal isOpen onComplete={vi.fn()} />);
    const nama = screen.getByLabelText("Nama panggilan anak");
    expect(nama).not.toHaveAttribute("aria-invalid");
    fireEvent.change(nama, { target: { value: "   " } });
    fireEvent.submit(nama.closest("form")!);
    ekspekKolomSalah(nama, /Isi nama panggilan anak dulu/);
    expect(nama).toHaveFocus();
    fireEvent.change(nama, { target: { value: "Kayla" } });
    expect(nama).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("ProfileModal (tambah anak)", () => {
  const render_ = () =>
    render(
      <ProfileModal
        isOpen
        onClose={vi.fn()}
        profiles={[]}
        activeProfileId=""
        onSelectProfile={vi.fn()}
        onAddProfile={vi.fn()}
        initialMode="add"
      />
    );

  it("nama kosong: galat di kolom nama", () => {
    render_();
    const nama = screen.getByLabelText("Nama panggilan anak");
    fireEvent.submit(nama.closest("form")!);
    ekspekKolomSalah(nama, /Isi nama panggilan anak dulu/);
    expect(nama).toHaveFocus();
    // hanya satu pesan galat: tidak ada banner ganda
    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });

  it("usia kehamilan di luar rentang: galat di kolom usia, kolom nama tidak ditandai", () => {
    render_();
    const nama = screen.getByLabelText("Nama panggilan anak");
    fireEvent.change(nama, { target: { value: "Kayla" } });
    const usia = screen.getByLabelText(/Lahir di usia kehamilan/);
    fireEvent.change(usia, { target: { value: "3" } });
    fireEvent.submit(nama.closest("form")!);
    ekspekKolomSalah(usia, /antara/);
    // teks bantu tetap terhubung di samping pesan galat
    expect(usia.getAttribute("aria-describedby")).toContain("-bantu");
    expect(nama).not.toHaveAttribute("aria-invalid");
    fireEvent.change(usia, { target: { value: "34" } });
    expect(usia).not.toHaveAttribute("aria-invalid");
  });
});

describe("CustomRowModal", () => {
  it("nama vaksin kosong: galat di kolom, difokuskan", () => {
    render(<CustomRowModal isOpen onClose={vi.fn()} onSave={vi.fn()} />);
    const vaksin = screen.getByLabelText("Nama vaksin");
    fireEvent.change(vaksin, { target: { value: "  " } });
    fireEvent.submit(vaksin.closest("form")!);
    ekspekKolomSalah(vaksin, /Isi nama vaksin dulu/);
    expect(vaksin).toHaveFocus();
  });
});

describe("RenameSheet (Keluarga)", () => {
  it("validasi gagal: pesan inline (bukan toast), tidak memanggil simpan", () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <RenameSheet
        isOpen
        onClose={vi.fn()}
        title="Ubah nama keluarga"
        initialValue="Keluarga A"
        validate={(v) => (v.trim() ? null : "Nama keluarga wajib diisi")}
        onSave={onSave}
      />
    );
    const kolom = screen.getByRole("textbox", { name: "Ubah nama keluarga" });
    fireEvent.change(kolom, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    ekspekKolomSalah(kolom, /Nama keluarga wajib diisi/);
    expect(onSave).not.toHaveBeenCalled();
  });
});

describe("CreateFamilySheet (Keluarga)", () => {
  it("semua kolom salah: tiap kolom punya pesan sendiri, fokus ke yang pertama", () => {
    render(<CreateFamilySheet isOpen onClose={vi.fn()} />);
    const nama = screen.getByLabelText("Nama Keluarga");
    const hubungan = screen.getByLabelText("Hubungan Anda dalam keluarga");
    const tampil = screen.getByLabelText("Nama Tampilan");
    fireEvent.change(tampil, { target: { value: "" } });
    fireEvent.submit(document.getElementById("create-family-form")!);
    ekspekKolomSalah(nama, /Nama keluarga wajib diisi/);
    ekspekKolomSalah(hubungan, /Pilih hubungan/);
    ekspekKolomSalah(tampil, /./);
    expect(nama).toHaveFocus();
    fireEvent.change(nama, { target: { value: "Keluarga Uji" } });
    expect(nama).not.toHaveAttribute("aria-invalid");
    expect(hubungan).toHaveAttribute("aria-invalid", "true");
  });
});

describe("JoinPage (Gabung)", () => {
  it("kode tidak ditemukan: galat di bawah kolom kode, bukan banner terpisah", async () => {
    previewInvite.mockRejectedValueOnce(new Error("not-found"));
    render(
      <MemoryRouter>
        <JoinPage />
      </MemoryRouter>
    );
    const kode = screen.getByLabelText("Kode Undangan");
    fireEvent.change(kode, { target: { value: "ABCDE23456" } });
    fireEvent.click(screen.getByRole("button", { name: "Periksa" }));
    await waitFor(() => expect(kode).toHaveAttribute("aria-invalid", "true"));
    ekspekKolomSalah(kode, /./);
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    fireEvent.change(kode, { target: { value: "ABCDE2345" } });
    expect(kode).not.toHaveAttribute("aria-invalid");
  });
});
