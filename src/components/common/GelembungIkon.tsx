import React from "react";
import { WARNA, WarnaUbin } from "./UbinFitur";

export type UkuranGelembung = "9" | "10";

/** Kelas statis supaya Tailwind menemukannya saat build. */
const UKURAN: Record<UkuranGelembung, string> = { "9": "w-9 h-9", "10": "w-10 h-10" };

interface GelembungIkonProps {
  warna: WarnaUbin;
  ikon: React.ElementType;
  /** 9 = 36px, 10 = 40px (default). */
  ukuran?: UkuranGelembung;
}

/** Lingkaran berwarna ubin dengan ikon, untuk baris daftar dan judul bagian. Dekoratif: teks di sebelahnya yang memberi arti. */
export const GelembungIkon: React.FC<GelembungIkonProps> = ({ warna, ikon: Ikon, ukuran = "10" }) => (
  <span className={`${UKURAN[ukuran]} rounded-full flex items-center justify-center shrink-0 ${WARNA[warna]}`}>
    <Ikon className="w-5 h-5" aria-hidden="true" />
  </span>
);
