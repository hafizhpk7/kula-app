import "@testing-library/jest-dom/vitest";
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";

// R0.3 (temuan data): "hari ini" memakai zona Asia/Jakarta, bukan UTC.
// 23:30 UTC tanggal 14 = 06:30 WIB tanggal 15. Dengan toISOString() tanggalnya mundur sehari.

import { OnboardingModal } from "../../modules/bayi/components/OnboardingModal";
import { ProfileModal } from "../../modules/bayi/components/ProfileModal";
import { RecordModal } from "../../modules/bayi/components/RecordModal";

describe("tanggal bawaan form Bayi di WIB dini hari", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-14T23:30:00.000Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("Profil anak (tambah): tanggal lahir bawaan = 15 Nov (WIB), bukan 14 Nov (UTC)", () => {
    render(
      <ProfileModal isOpen onClose={vi.fn()} profiles={[]} activeProfileId="" onSelectProfile={vi.fn()} onAddProfile={vi.fn()} initialMode="add" />
    );
    expect(screen.getByLabelText("Tanggal lahir")).toHaveValue("2026-11-15");
  });

  it("Onboarding: tanggal lahir bawaan = 180 hari sebelum 15 Nov WIB (19 Mei 2026)", () => {
    render(<OnboardingModal isOpen onComplete={vi.fn()} />);
    expect(screen.getByLabelText("Tanggal lahir")).toHaveValue("2026-05-19");
  });

  it("Catat imunisasi: tanggal diberikan bawaan = 15 Nov (WIB)", () => {
    const baris = { id: "r1", vaksin: "BCG", ref: "r1", tahun: 1, usia: "0 bln", bln: 0, status: "Wajib", gratis: "Ya", masuk: true, min: 0, max: 0, catatan: "" } as never;
    render(<RecordModal onClose={vi.fn()} row={baris} onSave={vi.fn()} />);
    const tgl = screen.getByLabelText("Tanggal diberikan") as HTMLInputElement;
    expect(tgl.value).toBe("2026-11-15");
  });
});
