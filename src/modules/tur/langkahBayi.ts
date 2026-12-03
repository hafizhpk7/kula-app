export interface LangkahTur {
  id: string;
  judul: string;
  isi: string;
  /** Selektor elemen yang disorot. Tanpa target: kartu saja. */
  target?: string;
}

/** Target di nav bawah: ada dua nav (HP dan sidebar), jadi ambil yang terlihat. */
export const TARGET_LAINNYA = 'a[href$="/bayi/lainnya"]';

/** Lima langkah tur Bayi. Teks hanya menyebut hal yang ada di layar saat itu. */
export function langkahTurBayi(o: { tumbuhKembang: boolean; bantuan: boolean }): LangkahTur[] {
  return [
    {
      id: "anak",
      judul: "Ini kartu anak Anda",
      isi: "Di sini ada nama, umur, dan kapan ulang bulan berikutnya.",
      target: '[data-tur="anak"]'
    },
    {
      id: "hari-ini",
      judul: "Mulai dari Hari ini",
      isi: "Yang perlu dikerjakan hari ini muncul di sini. Ketuk tombol di bawahnya untuk langsung mengerjakan.",
      target: '[data-tur="hari-ini"]'
    },
    {
      id: "ubin",
      judul: "Semua fitur ada di ubin ini",
      isi: "Ketuk satu ubin untuk membukanya. Fitur lainnya ada di Lainnya.",
      target: '[data-tur="ubin"]'
    },
    {
      id: "ringkas",
      judul: "Ringkasan cepat",
      isi: `Dua kartu ini menunjukkan kemajuan imunisasi dan ${o.tumbuhKembang ? "momen terakhir" : "biaya vaksin"}. Ketuk kartunya untuk membuka.`,
      target: '[data-tur="ringkas"]'
    },
    {
      id: "lainnya",
      judul: "Butuh panduan? Buka Lainnya",
      isi: o.bantuan
        ? "Di Lainnya ada Pengaturan Bayi dan Bantuan. Panduan tiap fitur dan tombol untuk mengulang tur ini ada di Bantuan."
        : "Di Lainnya ada semua fitur dan Pengaturan Bayi.",
      target: TARGET_LAINNYA
    }
  ];
}
