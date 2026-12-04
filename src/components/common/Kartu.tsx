import React, { useId } from "react";

export type VarianKartu = "biasa" | "rapat" | "tanpaPadding" | "sorot";
export type JarakIsi = "2" | "3" | "4";

/** Varian "sorot" (latar warna modul) wajib menyebut modulnya. Default "biasa" (p-5); "rapat" = p-4; "tanpaPadding" untuk kartu berisi daftar berbaris. */
type VarianDanModul =
  | { varian?: Exclude<VarianKartu, "sorot">; modul?: never }
  | { varian: "sorot"; modul: "uang" | "bayi" };

type KartuProps = React.HTMLAttributes<HTMLElement> & VarianDanModul & {
  /** Elemen pembungkus. Default "section"; "li" untuk kartu di dalam daftar. */
  as?: "section" | "div" | "article" | "li";
  /** Jarak vertikal antar anak (space-y-N). Default tanpa jarak. */
  jarakIsi?: JarakIsi;
  /** Judul kartu (h2, font-display 16px). Bila ada, kartu otomatis diberi aria-labelledby ke judul ini. */
  judul?: React.ReactNode;
  /** Elemen di kanan judul, mis. tautan "Lihat semua". Hanya tampil bila ada judul. */
  aksiJudul?: React.ReactNode;
  /** Tingkat judul. Default 2. */
  tingkatJudul?: 2 | 3;
};

const DASAR = "rounded-card border border-border shadow-[var(--shadow-card)]";

/** Kelas statis supaya Tailwind menemukannya saat build. */
const VARIAN: Record<Exclude<VarianKartu, "sorot">, string> = {
  biasa: "bg-surface p-5",
  rapat: "bg-surface p-4",
  tanpaPadding: "bg-surface overflow-hidden"
};
const SOROT: Record<"uang" | "bayi", string> = {
  uang: "bg-mod-uang-tint p-5 relative overflow-hidden",
  bayi: "bg-mod-bayi-tint p-5 relative overflow-hidden"
};
const JARAK: Record<JarakIsi, string> = { "2": "space-y-2", "3": "space-y-3", "4": "space-y-4" };

/** Gaya kartu tanpa komponen, untuk elemen yang tidak bisa memakai <Kartu> (mis. tombol yang berbentuk kartu). */
export function kelasKartu(varian: VarianKartu = "biasa", modul: "uang" | "bayi" = "uang"): string {
  return `${DASAR} ${varian === "sorot" ? SOROT[modul] : VARIAN[varian]}`;
}

/**
 * Permukaan kartu standar Kula (DESIGN.md, Pola · Kartu).
 *
 * `className` ditempel di belakang kelas bawaan, tanpa penggabung kelas: jangan kirim padding
 * atau warna latar yang bertentangan dengan varian. Untuk padding lain, pakai `tanpaPadding`
 * dan beri padding di anak.
 */
export const Kartu: React.FC<KartuProps> = ({
  as: Elemen = "section",
  varian = "biasa",
  modul,
  jarakIsi,
  judul,
  aksiJudul,
  tingkatJudul = 2,
  className = "",
  children,
  ...rest
}) => {
  const idJudul = useId();
  const Judul = tingkatJudul === 3 ? "h3" : "h2";
  const kelas = [kelasKartu(varian, modul ?? "uang"), jarakIsi ? JARAK[jarakIsi] : "", className].filter(Boolean).join(" ");

  const kepala = judul ? (
    aksiJudul ? (
      <div className="flex items-center justify-between gap-3">
        <Judul id={idJudul} className="font-display text-16 text-text">
          {judul}
        </Judul>
        {aksiJudul}
      </div>
    ) : (
      <Judul id={idJudul} className="font-display text-16 text-text">
        {judul}
      </Judul>
    )
  ) : null;

  return (
    <Elemen className={kelas} aria-labelledby={judul ? idJudul : undefined} {...rest}>
      {kepala}
      {children}
    </Elemen>
  );
};
