import React from "react";
import { Link, LinkProps } from "react-router-dom";

export type NadaTombol = "primer" | "sekunder" | "bahaya" | "modul";
export type UkuranTombol = "biasa" | "besar";

interface GayaDasar {
  /** "biasa" = 44px. "besar" = 48px: tombol primer/aksi utama dan tombol penuh di lembar atau dialog. */
  ukuran?: UkuranTombol;
  /** Lebar penuh. */
  penuh?: boolean;
  /** Ikon lucide di kiri label. */
  ikon?: React.ElementType;
}

/** nada "modul" (warna modul untuk aksi utama modul) wajib menyebut modulnya. Default nada "primer". */
export type GayaTombol = GayaDasar &
  ({ nada?: Exclude<NadaTombol, "modul">; modul?: never } | { nada: "modul"; modul: "uang" | "bayi" });

/** Kelas statis supaya Tailwind menemukannya saat build. */
const NADA: Record<Exclude<NadaTombol, "modul">, string> = {
  primer: "bg-primary text-primary-fg hover:bg-primary-hover font-semibold",
  sekunder: "border border-border-strong bg-surface text-text hover:bg-surface-sunken font-medium",
  bahaya: "bg-danger text-danger-fg hover:bg-danger/90 font-semibold"
};
const MODUL: Record<"uang" | "bayi", string> = {
  uang: "bg-mod-uang text-mod-uang-fg hover:brightness-95 font-semibold",
  bayi: "bg-mod-bayi text-mod-bayi-fg hover:brightness-95 font-semibold"
};
const UKURAN: Record<UkuranTombol, string> = {
  biasa: "min-h-[44px] px-5 text-14",
  besar: "min-h-[48px] px-5 text-15"
};
const DASAR =
  "inline-flex items-center justify-center gap-2 rounded-full transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

/** Kelas tombol tanpa komponen, untuk elemen yang tidak bisa memakai Tombol/TautanTombol (mis. <label> unggah berkas). */
export function kelasTombol(g: GayaTombol = {}): string {
  const { ukuran = "biasa", penuh = false } = g;
  const warna = g.nada === "modul" ? MODUL[g.modul] : NADA[g.nada ?? "primer"];
  return [DASAR, warna, UKURAN[ukuran], penuh ? "w-full" : ""].filter(Boolean).join(" ");
}

const IsiTombol: React.FC<{ ikon?: React.ElementType; children: React.ReactNode }> = ({ ikon: Ikon, children }) => (
  <>
    {Ikon && <Ikon className="w-4 h-4 shrink-0" aria-hidden="true" />}
    {children}
  </>
);

type TombolProps = GayaTombol &
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    /** Sedang memproses: nonaktif, aria-busy, dan label diganti `labelSibuk`. */
    sibuk?: boolean;
    /** Label saat sibuk, mis. "Menyimpan…". Default: label biasa. */
    labelSibuk?: string;
  };

/**
 * Tombol berteks Kula (DESIGN.md, Pola · Tombol). Untuk tombol yang isinya hanya ikon, pakai IconButton.
 * Label mengikuti GLOSSARY: tombol bahaya = kata kerja + objek ("Hapus keluarga"), tombol batal di dialog = "Batal".
 * Satu tombol primer atau modul per layar atau lembar.
 */
export const Tombol = React.forwardRef<HTMLButtonElement, TombolProps>(
  (
    { nada, modul, ukuran, penuh, ikon, sibuk = false, labelSibuk, type = "button", disabled, className = "", children, ...rest },
    ref
  ) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || sibuk}
      aria-busy={sibuk || undefined}
      className={`${kelasTombol({ nada, modul, ukuran, penuh } as GayaTombol)} ${className}`.trim()}
      {...rest}
    >
      <IsiTombol ikon={ikon}>{sibuk && labelSibuk ? labelSibuk : children}</IsiTombol>
    </button>
  )
);
Tombol.displayName = "Tombol";

type TautanTombolProps = GayaTombol & LinkProps;

/** Tautan react-router yang tampil sebagai tombol, dengan gaya yang sama dengan Tombol. */
export const TautanTombol = React.forwardRef<HTMLAnchorElement, TautanTombolProps>(
  ({ nada, modul, ukuran, penuh, ikon, className = "", children, ...rest }, ref) => (
    <Link ref={ref} className={`${kelasTombol({ nada, modul, ukuran, penuh } as GayaTombol)} ${className}`.trim()} {...rest}>
      <IsiTombol ikon={ikon}>{children}</IsiTombol>
    </Link>
  )
);
TautanTombol.displayName = "TautanTombol";
