import React from "react";
import { AlertTriangle, ArrowLeft, RefreshCw } from "lucide-react";
import { LEBAR_DUA_KOLOM, READING_MAX } from "../../config/layout";
import { PageHeader } from "./PageHeader";
import { Kartu } from "./Kartu";
import { Tombol, TautanTombol } from "./Tombol";

/** Lebar isi halaman. "penuh" = ikut wadah AppShell; "baca" = 880px; "duaKolom" = baca, lalu 5xl di layar lebar; "sempit" = max-w-xl. */
export type LebarHalaman = "penuh" | "baca" | "duaKolom" | "sempit";
export type JarakHalaman = "4" | "5";

/** Kelas statis supaya Tailwind menemukannya saat build. */
const LEBAR: Record<LebarHalaman, string> = {
  penuh: "",
  baca: READING_MAX,
  duaKolom: `${READING_MAX} ${LEBAR_DUA_KOLOM}`,
  sempit: "max-w-xl"
};
const JARAK: Record<JarakHalaman, string> = { "4": "space-y-4", "5": "space-y-5" };

export interface GalatHalaman {
  /** Apa yang belum terjadi, mis. "Tagihan belum bisa dimuat." Jangan tampilkan err.message mentah. */
  pesan: string;
  /** Status data dan saran. Default: "Data Anda tetap aman. Periksa koneksi, lalu coba lagi." */
  bantuan?: string;
  /** Bila ada, muncul tombol "Coba lagi". */
  ulangi?: () => void;
}

type StatusHalaman =
  | { status?: "siap" | "memuat"; galat?: never }
  | { status: "galat"; galat: GalatHalaman };

type HalamanProps = StatusHalaman & {
  judul: string;
  subjudul?: React.ReactNode;
  /** Satu aksi sekunder di kanan judul (diteruskan ke PageHeader). */
  aksi?: React.ReactNode;
  lebar?: LebarHalaman;
  /** Jarak antar blok. Default "4" (DESIGN.md, Keputusan 7). */
  jarak?: JarakHalaman;
  /** Halaman induk: tampil sebagai tautan "kembali" di atas judul. Tersembunyi saat cetak. */
  induk?: { to: string; label: string };
  /** Isi saat status "memuat". Default: tiga blok KerangkaMemuat. */
  kerangka?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
};

/** Blok abu berdenyut sebagai pengganti isi saat memuat. Hanya blok yang bergerak, bukan akar halaman. */
export const KerangkaMemuat: React.FC<{ jumlah?: number }> = ({ jumlah = 3 }) => (
  <div aria-hidden="true" className="space-y-4">
    {Array.from({ length: jumlah }, (_, i) => (
      <div
        key={i}
        className="h-20 rounded-card border border-border bg-surface animate-pulse motion-reduce:animate-none"
      />
    ))}
  </div>
);

/**
 * Kerangka isi halaman Kula (DESIGN.md, Komponen · Halaman): pembungkus berjarak dan berlebar baku,
 * judul (PageHeader), tautan ke induk, dan keadaan memuat dan galat.
 * AppShell tetap memegang bar atas, navigasi, dan padding; Halaman hanya isinya.
 * Judul selalu tampil, juga saat memuat dan galat, supaya pengguna tahu sedang di mana.
 */
export const Halaman: React.FC<HalamanProps> = ({
  judul,
  subjudul,
  aksi,
  lebar = "penuh",
  jarak = "4",
  induk,
  kerangka,
  status = "siap",
  galat,
  className = "",
  children
}) => {
  const kelas = ["animate-fadeIn w-full", JARAK[jarak], LEBAR[lebar], className].filter(Boolean).join(" ");

  return (
    <div className={kelas} aria-busy={status === "memuat" || undefined}>
      {induk && (
        <div className="no-print">
          <TautanTombol to={induk.to} nada="sekunder" ikon={ArrowLeft} aria-label={`Kembali ke ${induk.label}`}>
            {induk.label}
          </TautanTombol>
        </div>
      )}
      <PageHeader title={judul} subtitle={status === "memuat" ? "Memuat…" : subjudul} action={status === "siap" ? aksi : undefined} />
      {status === "memuat" && (kerangka ?? <KerangkaMemuat />)}
      {status === "galat" && galat && (
        <Kartu as="div" role="alert" className="text-center flex flex-col items-center gap-3">
          <span className="w-12 h-12 rounded-full bg-danger-tint text-danger-text flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="font-display text-18 text-text">{galat.pesan}</p>
            <p className="text-13 text-text-2 max-w-sm mx-auto">
              {galat.bantuan ?? "Data Anda tetap aman. Periksa koneksi, lalu coba lagi."}
            </p>
          </div>
          {galat.ulangi && (
            <Tombol ikon={RefreshCw} onClick={galat.ulangi}>
              Coba lagi
            </Tombol>
          )}
        </Kartu>
      )}
      {status === "siap" && children}
    </div>
  );
};
