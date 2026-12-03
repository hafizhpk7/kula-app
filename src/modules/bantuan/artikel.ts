import { CalendarCheck, FileUp, ListChecks, Ruler, Sparkles, Wallet } from "lucide-react";
import type { ElementType } from "react";
import type { WarnaUbin } from "../../components/common/UbinFitur";

/**
 * Panduan Bantuan. Isinya hanya cara memakai layar yang ada (dibaca dari UI), bukan isi medis atau keuangan.
 * Tanda `**teks**` menebalkan nama tombol atau layar. Panduan yang butuh flag baru tampil bila flagnya menyala.
 */

export type ModulBantuan = "bayi" | "keuangan";

/** Flag yang menentukan panduan mana yang boleh tampil. Selalu dibaca dari FEATURES oleh pemanggil. */
export interface BenderaBantuan {
  tumbuhKembang: boolean;
  revisiBayi: boolean;
  fotoMomen: boolean;
  drafTransaksi: boolean;
  imporCsv: boolean;
}

export interface Artikel {
  id: string;
  modul: ModulBantuan;
  judul: string;
  /** Satu kalimat di bawah judul. */
  ringkas: string;
  ikon: ElementType;
  warna: WarnaUbin;
  /** Label kecil di atas judul, mis. "Bayi, Momen". */
  jalur: string;
  /** Kata lain yang dicari orang. */
  kata: string[];
  langkah: string[];
  /** Pasangan "yang terjadi" dan "yang bisa dilakukan". */
  masalah: { judul: string; isi: string }[];
  /** Id panduan lain; yang tidak tersedia disaring. */
  terkait: string[];
  buka?: { label: string; to: string };
  butuh?: (b: BenderaBantuan) => boolean;
}

export const NAMA_MODUL: Record<ModulBantuan, string> = { bayi: "Bayi", keuangan: "Keuangan" };

export const ARTIKEL: Artikel[] = [
  {
    id: "imunisasi",
    modul: "bayi",
    judul: "Mencatat imunisasi",
    ringkas: "Tandai vaksin yang sudah diberikan, lengkap dengan tanggal dan tempatnya.",
    ikon: CalendarCheck,
    warna: "langit",
    jalur: "Bayi, Jadwal",
    kata: ["vaksin", "jadwal", "tandai", "selesai", "faskes", "puskesmas", "posyandu"],
    langkah: [
      "Buka **Jadwal**. Bila menu bawah memuat **Kunjungan**, buka itu.",
      "Ketuk **Tandai selesai**. Nama vaksin berikutnya tertera di tombol.",
      "Nyalakan **Status pemberian vaksin**, lalu isi **Tanggal diberikan** dan **Tempat faskes**.",
      "Buka **Detail lain** bila ingin mengisi biaya, merek atau nomor batch, dan catatan.",
      "Ketuk **Selesai**."
    ],
    masalah: [
      {
        judul: "Tombol Tandai selesai tidak ada",
        isi: "Layar menampilkan “Mode lihat saja”. Hanya admin keluarga yang bisa mengubah data Bayi. Minta admin keluarga mencatatnya."
      },
      {
        judul: "Vaksin yang ditandai bukan yang berikutnya",
        isi: "Tombol Tandai selesai selalu menunjuk vaksin yang paling mendesak. Untuk vaksin lain, ubah barisnya dari halaman **Jadwal**."
      }
    ],
    terkait: ["grafik-pertumbuhan"],
    buka: { label: "Buka Jadwal", to: "/bayi/jadwal" }
  },
  {
    id: "momen-foto",
    modul: "bayi",
    judul: "Menyimpan momen dengan foto",
    ringkas: "Simpan kejadian berharga anak, lengkap dengan satu foto dari kamera atau galeri.",
    ikon: Sparkles,
    warna: "coral",
    jalur: "Bayi, Momen",
    kata: ["foto", "kamera", "galeri", "momen", "jurnal", "kenangan", "gambar"],
    langkah: [
      "Buka **Momen** dari ubin di Beranda atau dari **Lainnya**, lalu ketuk **Tambah momen**.",
      "Isi judul, pilih tanggal, dan tulis catatan bila perlu.",
      "Di bagian foto, ketuk **Ambil foto** atau **Pilih dari galeri**.",
      "Ketuk **Simpan**."
    ],
    masalah: [
      {
        judul: "Kamera tidak terbuka",
        isi: "Izinkan kamera untuk Kula di pengaturan HP, atau ketuk **Pilih dari galeri**."
      },
      {
        judul: "Foto tidak bisa dibaca atau terlalu besar",
        isi: "Layar akan memberi tahu. Coba foto lain."
      },
      {
        judul: "Momen tersimpan sebagai draf di HP",
        isi: "Itu terjadi saat Anda offline atau batas harian layanan foto tercapai. Simpan lagi saat sudah tersambung atau besok."
      },
      {
        judul: "Foto sudah penuh",
        isi: "Satu keluarga punya batas jumlah foto, dan satu momen memuat satu foto. Hapus foto lama untuk menambah yang baru."
      }
    ],
    terkait: ["grafik-pertumbuhan"],
    buka: { label: "Buka Momen", to: "/bayi/momen" },
    butuh: (b) => b.tumbuhKembang && b.revisiBayi && b.fotoMomen
  },
  {
    id: "grafik-pertumbuhan",
    modul: "bayi",
    judul: "Membaca grafik pertumbuhan",
    ringkas: "Catat ukuran anak, lalu lihat posisinya di grafik.",
    ikon: Ruler,
    warna: "ungu",
    jalur: "Bayi, Pertumbuhan",
    kata: ["berat", "tinggi", "panjang", "lingkar kepala", "ukur", "grafik", "who", "permenkes", "kurva"],
    langkah: [
      "Buka **Pertumbuhan** dari ubin di Beranda atau dari **Lainnya**.",
      "Ketuk **Catat ukuran**. Isi berat, panjang atau tinggi, dan lingkar kepala.",
      "Pilih **Cara mengukur** (berdiri atau berbaring) sesuai cara Anda mengukur.",
      "Pilih grafik yang ingin dilihat dari tab **Pilih grafik**.",
      "Cek **Riwayat ukuran** di bawah grafik untuk semua catatan sebelumnya."
    ],
    masalah: [
      {
        judul: "Posisi dan grafik tidak tampil",
        isi: "Isi jenis kelamin di profil anak. Ukuran tetap bisa dicatat sebelum itu."
      },
      {
        judul: "Ukuran tidak bisa diubah",
        isi: "Layar menampilkan “Mode lihat saja”. Minta admin keluarga mengubahnya."
      }
    ],
    terkait: ["kpsp"],
    buka: { label: "Buka Pertumbuhan", to: "/bayi/pertumbuhan" },
    butuh: (b) => b.tumbuhKembang
  },
  {
    id: "kpsp",
    modul: "bayi",
    judul: "Mengisi skrining KPSP",
    ringkas: "Jawab pertanyaan KPSP satu per satu sesuai umur anak, lalu simpan hasilnya.",
    ikon: ListChecks,
    warna: "hijau",
    jalur: "Bayi, Milestone",
    kata: ["kpsp", "skrining", "perkembangan", "milestone", "kuesioner", "tonggak"],
    langkah: [
      "Buka **Milestone**. Saat KPSP sudah bisa diisi, ketuk **Mulai KPSP** di bagian atas. Bisa juga dari **Skrining KPSP dan riwayat**.",
      "Baca pengantar: alat dan bahan, serta cara menjawab. Ketuk **Mulai**.",
      "Jawab tiap butir dengan **Ya** atau **Tidak**.",
      "Lihat hasil di layar terakhir, lalu ketuk **Simpan hasil**. Ketuk **Ulangi** untuk menjawab dari awal."
    ],
    masalah: [
      {
        judul: "Tombol Mulai KPSP tidak aktif",
        isi: "Formulir KPSP tersedia untuk rentang umur tertentu. Layar menjelaskan kapan formulirnya bisa diisi."
      },
      {
        judul: "Hasil tidak bisa disimpan",
        isi: "Layar menampilkan “Mode lihat saja”. Minta admin keluarga menyimpannya."
      },
      {
        judul: "Arti hasil",
        isi: "Bantuan tidak menafsirkan hasil. Bicarakan dengan tenaga kesehatan."
      }
    ],
    terkait: ["grafik-pertumbuhan"],
    buka: { label: "Buka Milestone", to: "/bayi/milestone" },
    butuh: (b) => b.tumbuhKembang
  },
  {
    id: "transaksi",
    modul: "keuangan",
    judul: "Mencatat transaksi",
    ringkas: "Catat pengeluaran atau pemasukan keluarga, lalu temukan lagi di Transaksi.",
    ikon: Wallet,
    warna: "kuning",
    jalur: "Keuangan, Transaksi",
    kata: ["pengeluaran", "pemasukan", "catat", "uang", "belanja", "kategori", "dompet", "nominal"],
    langkah: [
      "Ketuk **Catat transaksi** (di HP tombolnya **Catat**).",
      "Pilih **Pengeluaran** atau **Pemasukan**.",
      "Isi jumlah dan pilih kategori.",
      "Isi tanggal, dompet, dan catatan bila perlu.",
      "Ketuk **Simpan**."
    ],
    masalah: [
      {
        judul: "Ingin mengubah transaksi",
        isi: "Buka **Transaksi**, ketuk barisnya, lalu ubah di lembar **Ubah transaksi**."
      },
      {
        judul: "Transaksi bertanda “Dari jadwal vaksin”",
        isi: "Ketuk **Buka di Biaya vaksin** untuk mengubahnya dari sana."
      },
      {
        judul: "Mencari transaksi lama",
        isi: "Di **Transaksi**, pakai kolom **Cari transaksi**, pilihan **Semua, Keluar, Masuk**, atau **Filter**."
      }
    ],
    terkait: ["impor-mutasi"],
    buka: { label: "Buka Transaksi", to: "/keuangan-keluarga/transaksi" }
  },
  {
    id: "impor-mutasi",
    modul: "keuangan",
    judul: "Mengimpor mutasi rekening",
    ringkas: "Masukkan banyak transaksi sekaligus dari berkas CSV. Anda cek dulu sebelum disimpan.",
    ikon: FileUp,
    warna: "kuning",
    jalur: "Keuangan, Impor CSV",
    kata: ["csv", "impor", "mutasi", "rekening", "bank", "e-wallet", "gopay", "bca", "berkas", "perlu dicek"],
    langkah: [
      "Buka **Perlu dicek**, lalu ketuk **Impor CSV**. Bisa juga dari **Pengaturan Keuangan**.",
      "Ketuk **Pilih berkas CSV** dan pilih berkas dari bank atau e-wallet.",
      "Isi nama bank atau e-wallet, misalnya BCA atau GoPay.",
      "Cek kolom tanggal, jumlah, dan keterangan. Ubah bila salah; pratinjau ikut berubah.",
      "Pilih arah (**Keluar** atau **Masuk**) untuk baris yang belum jelas.",
      "Ketuk tombol **Impor … ke Perlu dicek** (jumlah baris tertera di tombol), lalu buka **Perlu dicek** untuk memeriksa tiap draf."
    ],
    masalah: [
      {
        judul: "Tombol impor tidak aktif",
        isi: "Isi nama bank atau e-wallet, dan pilih arah untuk baris yang masih kosong."
      },
      {
        judul: "Baris bertanda “Mungkin pindah dana”",
        isi: "Baris itu tidak ikut diimpor kecuali Anda mencentangnya."
      },
      {
        judul: "Hanya admin keluarga yang bisa mengimpor",
        isi: "Layar menampilkan catatan itu bagi anggota lain. Minta admin keluarga mengimpornya."
      },
      {
        judul: "Tentang berkas Anda",
        isi: "Berkas diproses di perangkat ini, tidak diunggah."
      }
    ],
    terkait: ["transaksi"],
    buka: { label: "Buka Impor CSV", to: "/keuangan-keluarga/impor" },
    butuh: (b) => b.imporCsv && b.drafTransaksi
  }
];

export function artikelTersedia(b: BenderaBantuan): Artikel[] {
  return ARTIKEL.filter((a) => !a.butuh || a.butuh(b));
}

export function cariArtikel(b: BenderaBantuan, id: string): Artikel | undefined {
  return artikelTersedia(b).find((a) => a.id === id);
}

const rapikan = (s: string) => s.toLowerCase().replace(/\*\*/g, "").normalize("NFKD").replace(/[̀-ͯ]/g, "");

/** Semua kata pencarian harus ada di judul, ringkasan, kata kunci, atau langkah (huruf besar-kecil diabaikan). */
export function cariPanduan(daftar: Artikel[], kueri: string): Artikel[] {
  const kata = rapikan(kueri).split(/\s+/).filter(Boolean);
  if (kata.length === 0) return daftar;
  return daftar.filter((a) => {
    const jerami = rapikan([a.judul, a.ringkas, a.jalur, ...a.kata, ...a.langkah].join(" "));
    return kata.every((k) => jerami.includes(k));
  });
}
