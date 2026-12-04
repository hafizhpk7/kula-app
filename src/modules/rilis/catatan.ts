import { BellRing, Compass, FileUp, HelpCircle, Sparkles } from "lucide-react";
import type { ElementType } from "react";
import type { WarnaUbin } from "../../components/common/UbinFitur";
import type { BenderaBantuan } from "../bantuan/artikel";

/**
 * Catatan rilis, diisi manual. Terbaru di paling atas. Tiap rilis baru: tambah satu entri di depan,
 * dengan `versi` yang belum pernah dipakai. Hanya tulis perubahan yang terlihat oleh pengguna.
 * Butir untuk fitur yang flag-nya mati tidak tampil (lihat `butuh`).
 */

export interface BenderaRilis extends BenderaBantuan {
  bantuan: boolean;
  tur: boolean;
  /** Kabar fitur baru lewat notifikasi: butuh flag kabarFitur dan push yang sudah dikonfigurasi. */
  kabarFitur: boolean;
}

export interface ButirRilis {
  id: string;
  judul: string;
  isi: string;
  ikon: ElementType;
  warna: WarnaUbin;
  /** Id panduan Bantuan; tautan hanya tampil bila panduannya tersedia. */
  panduan?: { id: string; label: string };
  butuh?: (b: BenderaRilis) => boolean;
}

export interface Rilis {
  versi: string;
  /** yyyy-MM-dd */
  tanggal: string;
  butir: ButirRilis[];
}

export const CATATAN: Rilis[] = [
  {
    versi: "1.1",
    tanggal: "2026-12-04",
    butir: [
      {
        id: "tur",
        judul: "Tur singkat",
        isi: "Lima langkah untuk mengenal modul. Bisa diulang kapan saja dari Bantuan.",
        ikon: Compass,
        warna: "hijau",
        butuh: (b) => b.tur && b.bantuan
      },
      {
        id: "kabar-fitur",
        judul: "Kabar fitur baru",
        isi: "Aktifkan di Pengaturan, bagian Pengingat di HP, untuk mendapat satu notifikasi setiap Kula punya fitur baru.",
        ikon: BellRing,
        warna: "toska",
        butuh: (b) => b.kabarFitur
      }
    ]
  },
  {
    versi: "1.0",
    tanggal: "2026-12-03",
    butir: [
      {
        id: "momen-foto",
        judul: "Foto di Momen",
        isi: "Simpan satu foto di setiap momen, dari kamera atau galeri.",
        ikon: Sparkles,
        warna: "coral",
        panduan: { id: "momen-foto", label: "Lihat panduan foto Momen" },
        butuh: (b) => b.tumbuhKembang && b.fotoMomen
      },
      {
        id: "impor-csv",
        judul: "Impor mutasi rekening",
        isi: "Masukkan banyak transaksi sekaligus dari berkas CSV. Anda cek dulu sebelum disimpan.",
        ikon: FileUp,
        warna: "kuning",
        panduan: { id: "impor-mutasi", label: "Lihat panduan impor" },
        butuh: (b) => b.imporCsv && b.drafTransaksi
      },
      {
        id: "bantuan",
        judul: "Bantuan",
        isi: "Panduan tiap fitur ada di Bantuan, lengkap dengan pencarian.",
        ikon: HelpCircle,
        warna: "langit",
        butuh: (b) => b.bantuan
      }
    ]
  }
];

export const VERSI_SEKARANG = CATATAN[0].versi;

export function butirTersedia(r: Rilis, b: BenderaRilis): ButirRilis[] {
  return r.butir.filter((x) => !x.butuh || x.butuh(b));
}

/** Rilis yang lebih baru dari versi yang terakhir dilihat. Versi tak dikenal atau kosong: semua rilis. */
export function rilisBaruSejak(versiDilihat: string | null, daftar: Rilis[] = CATATAN): Rilis[] {
  const n = daftar.findIndex((r) => r.versi === versiDilihat);
  return n < 0 ? daftar : daftar.slice(0, n);
}
