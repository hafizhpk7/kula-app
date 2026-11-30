import type { BatasUkuran } from "../../bayi/public";

/**
 * Batas foto struk (L1, docs/keuangan/USULAN-L1.md). Lebih kecil daripada foto momen karena struk adalah teks, dan kuota Firestore
 * dibagi seluruh pengguna. Sama dengan firestore.rules (isValidStrukFoto dan isValidStrukFotoPenuh).
 */
export const BATAS_STRUK: BatasUkuran = { fotoByte: 160_000, thumbByte: 15_360, sisiFoto: 1280, sisiThumb: 240 };

/** Jumlah foto struk per keluarga (mode pribadi: per akun). Rules tidak bisa menghitung dokumen; dijaga di app. */
export const MAKS_FOTO_STRUK = 60;

export const NAMA_DB_STRUK = "kula-struk-foto";

export const bolehTambahStruk = (terpakai: number): boolean => terpakai + 1 <= MAKS_FOTO_STRUK;

export const PESAN_STRUK = {
  penuh: `Foto struk sudah ${MAKS_FOTO_STRUK}, batas untuk satu keluarga. Hapus foto lama untuk menambah yang baru. Transaksi tetap tersimpan tanpa foto.`,
  kuota: "Foto struk belum tersimpan karena batas harian layanan sudah tercapai. Transaksi tetap tersimpan tanpa foto.",
  gagal: "Foto struk belum tersimpan. Transaksi tetap tersimpan tanpa foto.",
  tidakTerbaca: "Foto ini tidak bisa dibaca. Coba foto lain.",
  terlaluBesar: "Foto ini terlalu besar untuk diperkecil. Coba foto lain.",
  tamu: "Foto hanya tersimpan di HP ini dan tidak ikut pindah saat kamu masuk akun.",
  privasi: "Tutup nomor kartu sebelum memotret. Foto tidak dibaca otomatis dan hanya bisa dilihat anggota keluarga."
} as const;
