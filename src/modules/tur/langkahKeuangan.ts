import type { LangkahTur } from "./langkahBayi";

/** Lima langkah tur Keuangan. Target ada di kerangka aplikasi (nav dan tombol Catat), jadi sama di semua layar. */
export function langkahTurKeuangan(o: { bantuan: boolean }): LangkahTur[] {
  return [
    {
      id: "ringkasan",
      judul: "Mulai dari Ringkasan",
      isi: "Pilih bulan di bagian atas. Di sini ada sisa anggaran, transaksi terbaru, dan pengeluaran per kategori.",
      target: 'a[href$="/keuangan-keluarga/ringkasan"]'
    },
    {
      id: "catat",
      judul: "Catat transaksi dari sini",
      isi: "Pilih Pengeluaran atau Pemasukan, isi jumlah, pilih kategori, lalu ketuk Simpan.",
      target: 'button[aria-label="Catat transaksi"]'
    },
    {
      id: "transaksi",
      judul: "Semua catatan ada di Transaksi",
      isi: "Cari, saring, atau ketuk satu baris untuk mengubahnya.",
      target: 'a[href$="/keuangan-keluarga/transaksi"]'
    },
    {
      id: "anggaran",
      judul: "Tetapkan batas di Anggaran",
      isi: "Beri batas untuk kategori pengeluaran supaya kelihatan kapan hampir habis.",
      target: 'a[href$="/keuangan-keluarga/anggaran"]'
    },
    {
      id: "tabungan",
      judul: "Kumpulkan target di Tabungan",
      isi: `Tambah target, misalnya Dana darurat, lalu setor sedikit demi sedikit.${o.bantuan ? " Panduan mencatat transaksi ada di Bantuan." : ""}`,
      target: 'a[href$="/keuangan-keluarga/tabungan"]'
    }
  ];
}
