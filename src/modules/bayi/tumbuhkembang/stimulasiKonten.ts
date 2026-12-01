import { DomainPerkembangan } from "./konten";
import aktivitasJson from "./content/stimulasi/aktivitas.json";
import catatanJson from "./content/stimulasi/catatan-keselamatan.json";

export interface SumberKeselamatan {
  dokumen: string;
  halamanPdf: number;
  kutipan: string;
}

export interface AktivitasStimulasi {
  id: string;
  umurMinBulan: number;
  umurMaxBulan: number;
  domain: DomainPerkembangan;
  judul: string;
  /** 2-4 langkah, salinan setia ringkas dari sumber. */
  langkah: string[];
  bahan: string[];
  tujuan: string;
  /** WAJIB, tidak kosong (divalidasi saat build). */
  keselamatan: string[];
  /** "aktivitas": sumber menulis keselamatan untuk aktivitas ini. "umum": kalimat umum dari sumber. */
  keselamatanDariSumber: "aktivitas" | "umum";
  keselamatanSumber?: SumberKeselamatan[];
  sumber: string;
  halamanPdf: number[];
  versi: string;
  perluReview: boolean;
  catatanReview?: string;
}

/** Semua aktivitas, urut id supaya pemilihan harian stabil. */
export const AKTIVITAS_STIMULASI: readonly AktivitasStimulasi[] = [...(aktivitasJson as unknown as AktivitasStimulasi[])].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

export function aktivitasDenganId(id: string): AktivitasStimulasi | undefined {
  return AKTIVITAS_STIMULASI.find((a) => a.id === id);
}

export interface ButirCatatanKeselamatan {
  /** Kutipan setia dari sumber, tidak diubah. */
  teks: string;
  sumber: string;
  halamanPdf: number;
}

/**
 * Catatan keselamatan: bukan aktivitas (tidak masuk kartu harian, tidak bisa dicoba atau disembunyikan).
 * Isinya hanya kutipan dari sumber, dengan sumber dan halamannya.
 */
export interface CatatanKeselamatan {
  id: string;
  judul: string;
  umurMinBulan: number;
  umurMaxBulan: number;
  butir: ButirCatatanKeselamatan[];
  sumber: string;
  versi: string;
  perluReview: boolean;
}

export const CATATAN_KESELAMATAN: readonly CatatanKeselamatan[] = catatanJson as unknown as CatatanKeselamatan[];

export function catatanKeselamatanUntukUmur(umurBulan: number | null): CatatanKeselamatan[] {
  if (umurBulan === null) return [];
  return CATATAN_KESELAMATAN.filter((c) => umurBulan >= c.umurMinBulan && umurBulan <= c.umurMaxBulan);
}
