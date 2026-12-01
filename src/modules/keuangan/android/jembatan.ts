import { MasukanDraf } from "../draf/bangun";
import { buatBatchId, keMasukanDraf, periksaDuplikat, RiwayatTangkap, uraikanNotifikasi } from "../tangkap";
import { TemplatPenyedia } from "../types";
import type { ButirAntrean, PluginNotifikasiKeuangan } from "./plugin";

/**
 * Menyalurkan antrean notifikasi dari plugin native ke Perlu dicek (NA1, docs/keuangan/ANDROID-PENDAMPING.md bagian 3).
 * Memakai ulang pengurai K4 apa adanya. Fungsi ini tidak punya penyimpanan, log, atau jaringan sendiri: plugin dan `tambahDraf` disuntikkan.
 *
 * Urutan yang melindungi data: butir dibaca TANPA dihapus, diurai di memori, hasilnya disimpan lewat `tambahDraf`, dan baru
 * sesudah itu butir dihapus dari antrean. Kalau penyimpanan gagal (offline, galat server), tidak ada yang dihapus dan semuanya
 * dicoba lagi pada pemanggilan berikutnya (antrean native membuang yang lebih tua dari 24 jam).
 */
export interface RingkasanAntrean {
  /** Butir yang dibaca dari antrean. */
  dibaca: number;
  /** Draf baru yang masuk ke Perlu dicek. */
  draf: number;
  /** Sudah ada di Perlu dicek (kunci duplikat K2), jadi dilewati. */
  duplikat: number;
  /** Dibuang pengurai: OTP, promo, saldo, gagal, pengingat, bukan transaksi, tidak dikenali. */
  dibuang: number;
  /** Pembayaran "diproses": tidak menjadi draf, tunggu notifikasi berhasil. */
  tunggu: number;
  /** Kemungkinan pindah dana antar dompet sendiri: butuh pilihan arah, tidak otomatis menjadi draf. */
  butuhArah: number;
  /** Ditolak validasi draf (nominal atau tanggal tidak sah). */
  tidakSah: number;
}

export interface MasukanSalur {
  plugin: Pick<PluginNotifikasiKeuangan, "ambilAntrean" | "hapusButir">;
  templat?: TemplatPenyedia[];
  tambahDraf: (masukan: MasukanDraf[]) => Promise<{ baru: number; duplikat: number; tidakSah: number }>;
  sekarang?: Date;
}

const KOSONG: RingkasanAntrean = { dibaca: 0, draf: 0, duplikat: 0, dibuang: 0, tunggu: 0, butuhArah: 0, tidakSah: 0 };

/** Waktu notifikasi yang masuk akal (bukan di masa depan jauh dan bukan 0); selain itu pengurai memakai waktu sekarang. */
function waktuAman(ms: number, sekarang: Date): number | undefined {
  if (!Number.isFinite(ms) || ms <= 0) return undefined;
  if (ms > sekarang.getTime() + 5 * 60_000) return undefined;
  return ms;
}

export async function salurkanAntrean({ plugin, templat, tambahDraf, sekarang = new Date() }: MasukanSalur): Promise<RingkasanAntrean> {
  const { butir } = await plugin.ambilAntrean();
  if (!Array.isArray(butir) || butir.length === 0) return { ...KOSONG };

  const r: RingkasanAntrean = { ...KOSONG, dibaca: butir.length };
  const riwayat: RiwayatTangkap = new Map();
  const batch = buatBatchId("android", sekarang);
  const masukan: MasukanDraf[] = [];
  const idSelesai: string[] = [];

  // Urut dari yang terlama supaya notifikasi pertama yang menang pada duplikat
  const urut = [...butir].sort((a: ButirAntrean, b: ButirAntrean) => a.waktu - b.waktu);
  for (const b of urut) {
    const waktu = waktuAman(b.waktu, sekarang);
    const mentah = uraikanNotifikasi({ judul: b.judul, isi: b.isi, ...(waktu !== undefined ? { waktu } : {}) }, { templat });
    const h = await periksaDuplikat(mentah, riwayat, b.id, sekarang);
    idSelesai.push(b.id);
    if (h.tindakan === "abaikan") r.dibuang++;
    else if (h.tindakan === "tunggu") r.tunggu++;
    else if (h.tindakan === "duplikat") r.duplikat++;
    else if (h.draf.arah === "pindah") r.butuhArah++;
    else {
      const m = keMasukanDraf(h.draf, { sumber: "android", batchId: batch, penyedia: b.label, sekarang });
      if (m) masukan.push(m);
      else r.tidakSah++;
    }
  }

  if (masukan.length > 0) {
    const hasil = await tambahDraf(masukan); // melempar bila gagal: tidak ada yang dihapus
    r.draf = hasil.baru;
    r.duplikat += hasil.duplikat;
    r.tidakSah += hasil.tidakSah;
  }
  await plugin.hapusButir({ id: idSelesai });
  return r;
}
