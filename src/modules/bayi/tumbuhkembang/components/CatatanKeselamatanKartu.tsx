import React from "react";
import { ShieldAlert } from "lucide-react";
import { CatatanKeselamatan } from "../stimulasiKonten";

interface Props {
  catatan: CatatanKeselamatan;
}

/** Kutipan dari sumber, bukan aktivitas. Tertutup secara bawaan supaya tidak menghadang kartu harian. */
export const CatatanKeselamatanKartu: React.FC<Props> = ({ catatan }) => (
  <details className="bg-surface rounded-card border border-border shadow-[var(--shadow-card)] p-4" data-testid="catatan-keselamatan">
    <summary className="text-[14px] font-semibold text-text cursor-pointer min-h-[44px] flex items-center gap-2">
      <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>Catatan keselamatan: {catatan.judul.toLowerCase()}</span>
    </summary>
    <div className="space-y-3 mt-2">
      <p className="text-[12px] text-text-2 leading-relaxed">
        Kutipan dari {catatan.sumber}. Ini catatan, bukan aktivitas dan bukan penilaian.
        {catatan.perluReview && " Isi ini menunggu tinjauan tenaga kesehatan."}
      </p>
      <ul className="space-y-2">
        {catatan.butir.map((b) => (
          <li key={`${b.sumber}-${b.halamanPdf}-${b.teks.slice(0, 24)}`} className="space-y-0.5">
            <p className="text-[14px] text-text leading-relaxed break-words">{b.teks}</p>
            <p className="text-[12px] text-text-2">
              {b.sumber}, halaman PDF {b.halamanPdf}
            </p>
          </li>
        ))}
      </ul>
    </div>
  </details>
);
