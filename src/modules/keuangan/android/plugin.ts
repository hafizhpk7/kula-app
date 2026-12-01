import { Capacitor, PluginListenerHandle, registerPlugin } from "@capacitor/core";

/**
 * Antarmuka plugin native NotifikasiKeuangan (Java: android/app/src/main/java/app/kula/pendamping/NotifikasiKeuanganPlugin.java).
 * Hanya ada di app pendamping Android (Capacitor); di web, di iPhone, dan di tes, `adalahAppPendamping()` bernilai false.
 */
export interface ButirAntrean {
  /** Id butir di antrean native; dipakai untuk menghapus setelah diproses. */
  id: string;
  paket: string;
  /** Label penyedia yang diberikan pengguna di daftar izin. */
  label: string;
  judul: string;
  isi: string;
  /** Waktu notifikasi dikirim, milidetik epoch. */
  waktu: number;
}

export interface PaketIzin {
  paket: string;
  label: string;
}

export interface PluginNotifikasiKeuangan {
  /** Apakah pengguna sudah menyalakan Akses notifikasi untuk app ini di pengaturan sistem. */
  statusAkses(): Promise<{ diizinkan: boolean }>;
  bukaPengaturanAkses(): Promise<void>;
  ambilDaftarIzin(): Promise<{ paket: PaketIzin[] }>;
  /** Ganti seluruh daftar izin. Antrean milik paket yang dilepas ikut dihapus. Menolak bila ada paket atau label tidak sah. */
  setDaftarIzin(a: { paket: PaketIzin[] }): Promise<void>;
  /** Semua butir antrean. TIDAK menghapusnya; panggil hapusButir setelah hasilnya tersimpan. */
  ambilAntrean(): Promise<{ butir: ButirAntrean[] }>;
  hapusButir(a: { id: string[] }): Promise<void>;
  jumlahAntrean(): Promise<{ jumlah: number }>;
  /** Hapus antrean dan kosongkan daftar izin. */
  matikan(): Promise<void>;
  /** Diberitahukan saat ada butir baru (tanpa isinya). */
  addListener(nama: "antreanBerubah", fn: (d: { ada: boolean }) => void): Promise<PluginListenerHandle>;
}

export const NotifikasiKeuangan = registerPlugin<PluginNotifikasiKeuangan>("NotifikasiKeuangan");

/** true hanya di app Android Capacitor. */
export const adalahAppPendamping = (): boolean => {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
  } catch {
    return false;
  }
};
