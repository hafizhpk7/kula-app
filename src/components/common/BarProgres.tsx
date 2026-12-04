import React from "react";

export type NadaBar = "primer" | "peringatan" | "bahaya";
export type TinggiBar = "sm" | "md" | "lg";
/** "track" = alur biasa. "kaca" = bg-surface/70, hanya untuk bar di atas kartu sorot berlatar warna. */
export type LatarBar = "track" | "kaca";

/** Kelas statis supaya Tailwind menemukannya saat build. */
const TINGGI: Record<TinggiBar, string> = { sm: "h-2", md: "h-2.5", lg: "h-3" };
const LATAR: Record<LatarBar, string> = {
  track: "bg-track border border-field",
  kaca: "bg-surface/70 border border-field"
};
const ISI: Record<NadaBar, string> = {
  primer: "bg-primary",
  peringatan: "bg-warning-bar",
  bahaya: "bg-danger"
};

interface BarProgresProps {
  /** Nilai sekarang, dalam satuan yang sama dengan `maks`. Nilai di atas `maks` ditampilkan penuh dan dilaporkan sebagai `maks`. */
  nilai: number;
  /** Default 100 (persen). */
  maks?: number;
  /** Nama untuk pembaca layar, mis. "Anggaran Makan terpakai". Wajib. */
  label: string;
  nada?: NadaBar;
  tinggi?: TinggiBar;
  latar?: LatarBar;
  className?: string;
}

/**
 * Bar progres Kula (DESIGN.md, Pola · Bar progres). Hanya `<span>` sehingga sah di dalam tombol atau tautan.
 * Status tidak boleh hanya lewat warna: tulis persen dan keadaan ("93% · hampir habis") di dekat bar.
 * Tepi `border-field` (≥ 3:1) dan isi `warning-bar` (≥ 3:1 terhadap alur) menjaga kontras grafis.
 */
export const BarProgres: React.FC<BarProgresProps> = ({
  nilai,
  maks = 100,
  label,
  nada = "primer",
  tinggi = "md",
  latar = "track",
  className = ""
}) => {
  const aman = maks > 0 ? Math.min(Math.max(nilai, 0), maks) : 0;
  const lebar = maks > 0 ? (aman / maks) * 100 : 0;
  return (
    <span
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={maks}
      aria-valuenow={aman}
      aria-label={label}
      className={`block w-full ${TINGGI[tinggi]} ${LATAR[latar]} rounded-full overflow-hidden ${className}`.trim()}
    >
      <span className={`block h-full rounded-full transition-all duration-300 ${ISI[nada]}`} style={{ width: `${lebar}%` }} />
    </span>
  );
};
