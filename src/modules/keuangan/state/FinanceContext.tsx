import { createContext, useContext } from "react";
import { AturanKategori, Category, DrafTransaksi, FinanceConfig, LedgerEntry, RecurringRule, SavingsGoal, TemplatPenyedia, Transaction, TxType } from "../types";
import type { MasukanNotif, PenandaanAjar } from "../tangkap";
import type { LayananStruk } from "../struk/layanan";
import type { FotoSiap } from "../../bayi/public";
import { MasukanDraf } from "../draf/bangun";
import { TagihanItem } from "../utils/tagihan";

export interface FinanceContextType {
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
  config: FinanceConfig;
  loading: boolean;
  error: Error | null;
  entries: LedgerEntry[];
  savingsGoals: SavingsGoal[];
  recurringRules: RecurringRule[];
  pendingClaims: { count: number; total: number };
  skippedVaccineWithoutDate: number;

  addTransaction: (input: {
    type: TxType;
    amount: number;
    categoryId: string;
    walletId?: string;
    date: string;
    note?: string;
    /** K7: id anak tujuan biaya (opsional). */
    anakId?: string;
    fotoStrukId?: string;
  }) => Promise<{ ok: boolean; errors?: any }>;

  updateTransaction: (
    id: string,
    input: {
      type: TxType;
      amount: number;
      categoryId: string;
      walletId?: string;
      date: string;
      note?: string;
      /** Kunci ada tetapi kosong = hapus label anak; kunci tidak ada = pertahankan. */
      anakId?: string;
      fotoStrukId?: string;
    }
  ) => Promise<{ ok: boolean; errors?: any }>;

  deleteTransaction: (id: string) => Promise<void>;

  saveBudget: (categoryId: string, amount: number | null) => Promise<void>;
  addCategory: (name: string, type: TxType) => Promise<{ ok: boolean; error?: string }>;
  renameCategory: (id: string, name: string) => Promise<{ ok: boolean; error?: string }>;
  setCategoryArchived: (id: string, archived: boolean) => Promise<void>;
  setIncludeVaccineCosts: (enabled: boolean) => Promise<void>;

  addWallet: (name: string) => Promise<{ ok: boolean; error?: string }>;
  renameWallet: (id: string, name: string) => Promise<{ ok: boolean; error?: string }>;
  setWalletArchived: (id: string, archived: boolean) => Promise<void>;

  upsertSavingsGoal: (goal: SavingsGoal) => Promise<{ ok: boolean; errors?: any }>;
  deleteSavingsGoal: (id: string) => Promise<void>;
  adjustSavingsGoal: (id: string, delta: number) => Promise<void>;

  upsertRecurringRule: (rule: RecurringRule) => Promise<{ ok: boolean; errors?: any }>;
  deleteRecurringRule: (id: string) => Promise<void>;

  deleteAllFinanceData: () => Promise<void>;

  // ---- Foto struk (L1). null / tidak dipakai bila flag fotoStruk mati. ----
  layananStruk: LayananStruk | null;
  /** Simpan foto yang sudah diperkecil. Gagal (penuh, kuota habis, jaringan) mengembalikan pesan; transaksi tetap boleh disimpan tanpa foto. */
  simpanFotoStruk: (f: FotoSiap) => Promise<{ ok: boolean; pesan?: string }>;
  hapusFotoStruk: (id: string) => Promise<void>;
  /** Lampirkan (id) atau lepas (null) foto pada draf; `lama` = id yang diganti, dihapus bila berbeda. */
  ubahFotoDraf: (drafId: string, fotoId: string | null, lama?: string) => Promise<boolean>;

  // ---- Laporan (K6) ----
  laporanSumber: {
    /** Langganan transaksi manual untuk rentang tanggal (yyyy-MM-dd) di luar jendela Ringkasan. */
    berlangganan: (range: { from: string; to: string }, onData: (txs: Transaction[]) => void, onError: (e: Error) => void) => () => void;
    /** Transaksi + biaya vaksin (bila disertakan di pengaturan) untuk rentang itu. */
    gabungVaksin: (txs: Transaction[], range: { from: string; to: string }) => LedgerEntry[];
  };

  // ---- Perlu dicek (K2). Kosong dan tidak berlangganan bila flag drafTransaksi mati. ----
  /** Draf berstatus "baru". */
  draf: DrafTransaksi[];
  aturanKategori: AturanKategori[];
  /** Ajari Kula (K4b). Kosong dan tanpa langganan bila flag tangkapTeks mati. */
  templatPenyedia: TemplatPenyedia[];
  /** Buat templat dari satu contoh yang ditandai (diuji dulu terhadap contoh itu). Teks contoh tidak disimpan. */
  simpanTemplat: (nama: string, contoh: MasukanNotif, tanda: PenandaanAjar) => Promise<{ ok: boolean; galat?: string }>;
  ubahNamaTemplat: (id: string, nama: string) => Promise<void>;
  hapusTemplat: (id: string) => Promise<void>;
  /** Keluarga: hanya admin yang boleh mengubah draf; anggota biasa hanya melihat. */
  bolehUbahDraf: boolean;
  /** Pintu masuk bersama untuk CSV (K3), pengurai teks (K4), dan Android (NA): hanya hasil uraian. */
  tambahDraf: (masukan: MasukanDraf[]) => Promise<{ baru: number; duplikat: number; tidakSah: number }>;
  konfirmasiDraf: (id: string, categoryId: string, walletId?: string, anakId?: string) => Promise<{ ok: boolean; error?: string }>;
  konfirmasiBanyak: (item: { id: string; categoryId: string; anakId?: string }[]) => Promise<{ berhasil: number; gagal: number }>;
  buangDraf: (ids: string[]) => Promise<void>;
  ubahKategoriUsulan: (id: string, categoryId: string) => Promise<void>;
  ubahKategoriAturan: (id: string, categoryId: string) => Promise<void>;
  hapusAturanKategori: (id: string) => Promise<void>;

  // ---- Tagihan (K5). Kosong dan tanpa langganan tambahan bila flag tagihan mati. ----
  /** Tagihan yang belum dibayar: terlewat (maks 60 hari), hari ini, dan 30 hari ke depan. */
  tagihan: TagihanItem[];
  /** Keluarga: hanya admin yang boleh menandai dibayar. */
  bolehUbahTagihan: boolean;
  /** Buat transaksi `rec:<aturan>:<tanggal>` untuk tagihan itu. Idempoten. */
  tandaiTagihanDibayar: (item: TagihanItem) => Promise<{ ok: boolean }>;

  migrationDecision: "none" | "auto-upload" | "prompt";
  uploadGuestDataToCloud: () => Promise<void>;
  clearGuestData: () => Promise<void>;
}

export const FinanceContext = createContext<FinanceContextType | null>(null);

export function useFinance(): FinanceContextType {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error("useFinance must be used within a FinanceProvider");
  }
  return ctx;
}
