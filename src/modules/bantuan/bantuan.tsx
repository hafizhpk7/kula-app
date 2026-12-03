import React from "react";
import { FEATURES } from "../../config/features";
import type { BenderaBantuan } from "./artikel";

/** Bendera aktif saat ini, dibaca dari FEATURES. Dipisah supaya test bisa memberi bendera sendiri. */
export const benderaBantuan: BenderaBantuan = {
  tumbuhKembang: FEATURES.tumbuhKembang,
  revisiBayi: FEATURES.revisiBayi,
  fotoMomen: FEATURES.fotoMomen,
  drafTransaksi: FEATURES.drafTransaksi,
  imporCsv: FEATURES.imporCsv
};

/** Teks dengan `**tebal**` menjadi <strong>. Tidak memakai innerHTML. */
export const Tebal: React.FC<{ teks: string }> = ({ teks }) => (
  <>
    {teks.split(/(\*\*[^*]+\*\*)/).map((b, i) =>
      b.startsWith("**") && b.endsWith("**") ? (
        <strong key={i} className="font-semibold text-text">
          {b.slice(2, -2)}
        </strong>
      ) : (
        <React.Fragment key={i}>{b}</React.Fragment>
      )
    )}
  </>
);
