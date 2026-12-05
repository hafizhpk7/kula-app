import React from "react";

export type NadaBanner = "info" | "peringatan" | "bahaya" | "primer";

/** Kelas statis supaya Tailwind menemukannya saat build. */
const NADA: Record<NadaBanner, { kotak: string; ikon: string }> = {
  info: { kotak: "bg-info-tint border-info/30 text-text", ikon: "text-info" },
  peringatan: { kotak: "bg-warning-tint border-warning/30 text-text", ikon: "text-warning-text" },
  bahaya: { kotak: "bg-danger-tint border-danger/30 text-danger-text", ikon: "" },
  primer: { kotak: "bg-primary-tint border-primary/30 text-text", ikon: "text-primary-text" }
};

interface BannerProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "role"> {
  nada: NadaBanner;
  /** Ikon lucide di kiri; dekoratif (aria-hidden). Status tetap harus tertulis di teks. */
  ikon?: React.ElementType;
  /** Satu aksi di kanan, mis. tautan "Periksa". */
  aksi?: React.ReactNode;
  /** "alert" untuk galat yang harus dibacakan segera, "status" untuk kabar yang tidak mendesak. Default tanpa peran. */
  peran?: "alert" | "status";
}

/**
 * Pemberitahuan satu blok di dalam halaman (DESIGN.md, Pola · Banner). Satu bentuk: `rounded-control`, `p-3.5`, latar tint penuh.
 * Bukan untuk lencana kecil (pakai lencana) dan bukan untuk dialog konfirmasi.
 */
export const Banner: React.FC<BannerProps> = ({ nada, ikon: Ikon, aksi, peran, className = "", children, ...rest }) => {
  const gaya = NADA[nada];
  return (
    <div
      role={peran}
      className={`flex items-start gap-2.5 p-3.5 rounded-control border text-13 ${gaya.kotak} ${className}`.trim()}
      {...rest}
    >
      {Ikon && <Ikon className={`w-4 h-4 mt-0.5 shrink-0 ${gaya.ikon}`.trim()} aria-hidden="true" />}
      <div className="min-w-0 flex-1">{children}</div>
      {aksi && <div className="shrink-0 self-center">{aksi}</div>}
    </div>
  );
};
