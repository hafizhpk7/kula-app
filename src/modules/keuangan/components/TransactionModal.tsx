import React, { useEffect, useRef, useState } from "react";
import { useRadioGroup } from "../../../hooks/useRadioGroup";
import { Link } from "react-router-dom";
import { Trash2, ChevronDown } from "lucide-react";
import { useFinance } from "../state/FinanceContext";
import { FEATURES } from "../../../config/features";
import { useToast } from "../../../components/common/Toast";
import type { FotoSiap } from "../../bayi/public";
import { FotoStrukField } from "./FotoStrukField";
import { useDaftarAnak } from "../../bayi/public";
import { NAMA_ANAK_HILANG } from "../utils/biayaAnak";
import { LedgerEntry, TxType } from "../types";
import { getActiveCategories } from "../utils/categories";
import { formatRupiahInput, parseRupiahInput } from "../utils/currency";
import { formatDayHeader, todayLocal } from "../utils/dates";
import {
  dompetTerakhir,
  kategoriTerakhirDaftar,
  simpanDompetTerakhir,
  simpanKategoriTerakhir,
  urutkanTerakhirDulu
} from "../utils/kategoriTerakhir";
import { FieldError, ariaField } from "../../../components/common/FieldError";
import { BottomSheet } from "../../../components/common/BottomSheet";

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialEntry?: LedgerEntry | null;
}

/**
 * Lembar catat/ubah transaksi. Urutan: jenis → nominal → kategori (chip) → Simpan.
 * Tanggal, dompet, dan catatan dilipat di satu baris ringkas (default: hari ini, dompet utama).
 */
export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  initialEntry
}) => {
  const grup1 = useRadioGroup();
  const grup2 = useRadioGroup();
  const { config, addTransaction, updateTransaction, deleteTransaction, layananStruk, simpanFotoStruk, hapusFotoStruk } = useFinance();
  const toast = useToast();

  const isEdit = !!initialEntry;
  const [type, setType] = useState<TxType>("expense");
  const [amountStr, setAmountStr] = useState<string>("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [walletId, setWalletId] = useState<string>("default");
  const [date, setDate] = useState<string>(todayLocal());
  const [note, setNote] = useState<string>("");
  const [anakId, setAnakId] = useState<string>("");
  // Foto struk (L1): foto baru menunggu Simpan; fotoLepas = foto yang sudah tersimpan dilepas saat Simpan
  const [fotoBaru, setFotoBaru] = useState<FotoSiap | null>(null);
  const [fotoLepas, setFotoLepas] = useState(false);
  const [fotoSibuk, setFotoSibuk] = useState(false);
  const daftarAnak = useDaftarAnak();
  const [detailOpen, setDetailOpen] = useState(false);

  const [errors, setErrors] = useState<{
    amount?: string;
    categoryId?: string;
    walletId?: string;
    date?: string;
    note?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);

  const amountInputRef = useRef<HTMLInputElement>(null);
  const chipPertamaRef = useRef<HTMLButtonElement>(null);

  // Sync state when modal opens or initialEntry changes
  useEffect(() => {
    if (isOpen) {
      setErrors({});
      setSubmitting(false);

      if (initialEntry) {
        setType(initialEntry.type);
        setAmountStr(formatRupiahInput(initialEntry.amount));
        setCategoryId(initialEntry.categoryId);
        setWalletId(initialEntry.walletId || "default");
        setDate(initialEntry.date);
        setNote(initialEntry.note || "");
        setAnakId(initialEntry.anakId || "");
        setFotoBaru(null);
        setFotoLepas(false);
        setDetailOpen(Boolean(initialEntry.note));
      } else {
        setType("expense");
        setAnakId("");
        setFotoBaru(null);
        setFotoLepas(false);
        setAmountStr("");
        // Tanpa pra-pilih: lupa memilih tidak boleh diam-diam tersimpan di kategori yang salah
        setCategoryId("");
        // Dompet bawaan: yang terakhir dipakai di perangkat ini, asal masih ada dan tidak diarsipkan
        const wTerakhir = dompetTerakhir();
        const wAda = wTerakhir ? config.wallets?.[wTerakhir] : undefined;
        setWalletId(wAda && !wAda.archived ? wAda.id : "default");
        setDate(todayLocal());
        setNote("");
        setDetailOpen(false);
      }

      setTimeout(() => {
        amountInputRef.current?.focus();
      }, 50);
    }
  }, [isOpen, initialEntry, config]);

  // Detail yang error harus kelihatan
  useEffect(() => {
    if (errors.date || errors.walletId || errors.note) setDetailOpen(true);
  }, [errors]);

  const handleTypeChange = (newType: TxType) => {
    setType(newType);
    const activeCats = getActiveCategories(config, newType);
    if (!activeCats.some((c) => c.id === categoryId)) {
      setCategoryId("");
    }
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const num = parseRupiahInput(e.target.value);
    setAmountStr(num === null ? "" : formatRupiahInput(num));
    setErrors((prev) => ({ ...prev, amount: undefined }));
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (submitting) return;

    const numAmount = parseRupiahInput(amountStr) || 0;
    const payload: { type: TxType; amount: number; categoryId: string; walletId: string; date: string; note: string; anakId?: string; fotoStrukId?: string } = { type, amount: numAmount, categoryId, walletId, date, note };
    // Kunci anakId hanya dikirim bila pilihan anak tampil; tanpa itu label yang sudah ada dipertahankan
    if (tampilAnak) payload.anakId = type === "expense" ? anakId : "";

    setSubmitting(true);
    // Foto struk (L1): foto baru disimpan dulu; kalau gagal, transaksi tetap disimpan tanpa foto (dengan pesan)
    const fotoLama = initialEntry?.fotoStrukId;
    let fotoTersimpan: string | undefined;
    if (tampilFoto) {
      if (fotoBaru) {
        const r = await simpanFotoStruk(fotoBaru);
        if (r.ok) fotoTersimpan = fotoBaru.id;
        else if (r.pesan) toast?.showToast(r.pesan);
      }
      payload.fotoStrukId = fotoTersimpan ?? (fotoLepas || type !== "expense" ? "" : fotoLama ?? "");
    }
    const res =
      isEdit && initialEntry
        ? await updateTransaction(initialEntry.id, payload)
        : await addTransaction(payload);
    setSubmitting(false);

    if (tampilFoto) {
      // Foto yang tidak lagi dipakai dihapus: yang baru bila transaksi gagal, yang lama bila diganti atau dilepas
      if (!res.ok && fotoTersimpan) void hapusFotoStruk(fotoTersimpan);
      if (res.ok && fotoLama && payload.fotoStrukId !== fotoLama) void hapusFotoStruk(fotoLama);
    }

    if (res.ok) {
      simpanKategoriTerakhir(type, categoryId);
      simpanDompetTerakhir(walletId);
      onClose();
    } else if (res.errors) {
      // Kolom kosong bukan "nol": pesannya harus bilang isi, bukan soal angka
      const errs = { ...res.errors };
      if (errs.amount && !amountStr.trim()) errs.amount = "Isi nominal dulu.";
      setErrors(errs);
      if (res.errors.amount) amountInputRef.current?.focus();
      else if (res.errors.categoryId) chipPertamaRef.current?.focus();
    }
  };

  const handleDelete = async () => {
    if (!initialEntry) return;
    await deleteTransaction(initialEntry.id);
    onClose();
  };

  // Tiga kategori terakhir dipakai ada di depan; hanya yang paling akhir diberi tanda "Terakhir"
  const idsTerakhir = isEdit ? [] : kategoriTerakhirDaftar(type);
  const idTerakhir = idsTerakhir[0];
  const activeCategories = urutkanTerakhirDulu(getActiveCategories(config, type), idsTerakhir);
  const tampilFoto = FEATURES.fotoStruk && Boolean(layananStruk);
  const tampilAnak = FEATURES.biayaAnak && (daftarAnak.length > 0 || Boolean(anakId));
  const wallets = Object.values(config.wallets || {}).filter((w) => !w.archived || w.id === walletId);
  const walletName = config.wallets?.[walletId]?.name ?? "Dompet";
  const tanggalLabel = date === todayLocal() ? "Hari ini" : formatDayHeader(date);

  const inputCls = (err?: string) =>
    `w-full px-3 py-2 text-[14px] rounded-control border bg-surface text-text min-h-[44px] ${
      err ? "border-danger" : "border-border hover:border-border-strong"
    }`;

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? "Ubah transaksi" : "Catat transaksi"}
      titleId="modal-title"
      closeLabel="Tutup modal"
      footer={
        <div className="flex items-center gap-2">
          {isEdit && (
            <button
              type="button"
              onClick={handleDelete}
              className="px-3.5 rounded-full bg-danger-tint hover:bg-danger/20 text-danger-text font-medium text-[14px] transition cursor-pointer min-h-[48px] flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              <span>Hapus</span>
            </button>
          )}
          <button
            type="submit"
            form="tx-form"
            disabled={submitting || fotoSibuk}
            className="flex-1 rounded-full bg-primary hover:bg-primary-hover text-primary-fg font-semibold text-[15px] transition cursor-pointer min-h-[48px] disabled:opacity-50"
          >
            Simpan
          </button>
        </div>
      }
    >
      <form id="tx-form" onSubmit={handleSubmit} className="space-y-5">
        {/* Jenis */}
        <div
          className="flex bg-surface-sunken p-1 rounded-full border border-border"
          role="radiogroup" {...grup1}
          aria-label="Jenis transaksi"
        >
          {(
            [
              { id: "expense", label: "Pengeluaran", sign: "−", aktif: "text-danger-text" },
              { id: "income", label: "Pemasukan", sign: "+", aktif: "text-primary-text" }
            ] as const
          ).map((j) => (
            <button
              key={j.id}
              type="button"
              role="radio"
              aria-checked={type === j.id}
              onClick={() => handleTypeChange(j.id)}
              className={`flex-1 py-2 text-[14px] font-semibold rounded-full transition cursor-pointer min-h-[44px] ${
                type === j.id ? `bg-surface border border-border shadow-2xs ${j.aktif}` : "text-text-2 hover:text-text"
              }`}
            >
              {j.sign} {j.label}
            </button>
          ))}
        </div>

        {/* Nominal: besar dan fokus otomatis */}
        <div className="space-y-1">
          <label htmlFor="tx-amount" className="text-[13px] font-medium text-text-2">
            Nominal
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[20px] font-semibold text-text-2">
              Rp
            </span>
            <input
              id="tx-amount"
              ref={amountInputRef}
              type="text"
              inputMode="numeric"
              value={amountStr}
              onChange={handleAmountChange}
              placeholder="Contoh: 50.000"
              {...ariaField("tx-amount", errors.amount)}
              className={`w-full pl-14 pr-4 py-3 text-[28px] font-semibold font-tabular rounded-control border bg-surface text-text min-h-[64px] ${
                errors.amount ? "border-danger" : "border-border hover:border-border-strong"
              }`}
            />
          </div>
          <FieldError id="tx-amount">{errors.amount}</FieldError>
        </div>

        {/* Kategori sebagai chip */}
        <div className="space-y-2">
          <p id="tx-category-label" className="text-[13px] font-medium text-text-2">
            Kategori
          </p>
          <div className="flex flex-wrap gap-2" role="radiogroup" {...grup2} aria-labelledby="tx-category-label" {...ariaField("tx-category", errors.categoryId)}>
            {activeCategories.map((cat, i) => {
              const dipilih = categoryId === cat.id;
              const terakhir = cat.id === idTerakhir && i === 0;
              return (
                <button
                  key={cat.id}
                  ref={i === 0 ? chipPertamaRef : undefined}
                  type="button"
                  role="radio"
                  aria-checked={dipilih}
                  onClick={() => {
                    setCategoryId(cat.id);
                    setErrors((prev) => ({ ...prev, categoryId: undefined }));
                  }}
                  className={`px-3.5 py-2 rounded-full text-[13px] font-medium border transition cursor-pointer min-h-[44px] ${
                    dipilih
                      ? "bg-mod-uang text-mod-uang-fg border-mod-uang"
                      : "bg-surface text-text border-border hover:border-border-strong"
                  }`}
                >
                  {cat.name}
                  {terakhir && <span className="ml-1.5 text-[12px] font-normal opacity-70">Terakhir</span>}
                </button>
              );
            })}
          </div>
          <FieldError id="tx-category">{errors.categoryId}</FieldError>
        </div>

        {/* Untuk anak (K7), opsional */}
        {tampilAnak && type === "expense" && (
          <div className="space-y-1">
            <label htmlFor="tx-anak" className="text-[13px] font-medium text-text">
              Untuk anak
            </label>
            <select id="tx-anak" value={anakId} onChange={(e) => setAnakId(e.target.value)} className={inputCls(undefined)}>
              <option value="">Biaya bersama (tanpa label)</option>
              {daftarAnak.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nama}
                </option>
              ))}
              {anakId && !daftarAnak.some((a) => a.id === anakId) && <option value={anakId}>{NAMA_ANAK_HILANG}</option>}
            </select>
          </div>
        )}

        {/* Foto struk (L1), opsional */}
        {tampilFoto && type === "expense" && layananStruk && (
          <FotoStrukField
            idAwal="tx-foto"
            onSibuk={setFotoSibuk}
            layanan={layananStruk}
            fotoId={fotoLepas ? undefined : initialEntry?.fotoStrukId}
            baru={fotoBaru}
            onPilih={(f) => {
              setFotoBaru(f);
              setFotoLepas(false);
            }}
            onLepas={() => {
              setFotoBaru(null);
              setFotoLepas(true);
            }}
          />
        )}

        {/* Detail lain: tanggal, dompet, catatan */}
        <div className="rounded-control border border-border">
          <button
            type="button"
            aria-expanded={detailOpen}
            onClick={() => setDetailOpen((v) => !v)}
            className="w-full flex items-center gap-2 px-3.5 py-3 text-left text-[14px] text-text cursor-pointer min-h-[48px]"
          >
            <span className="flex-1 truncate">
              {tanggalLabel} · {walletName}
              {note ? ` · ${note}` : ""}
            </span>
            <span className="text-[13px] font-medium text-primary-text">{detailOpen ? "Tutup" : "Ubah"}</span>
            <ChevronDown className={`w-4 h-4 text-text-2 transition-transform ${detailOpen ? "rotate-180" : ""}`} />
          </button>

          {detailOpen && (
            <div className="px-3.5 pb-3.5 space-y-3">
              <div className="space-y-1">
                <label htmlFor="tx-date" className="text-[13px] font-medium text-text">
                  Tanggal
                </label>
                <input
                  id="tx-date"
                  type="date"
                  value={date}
                  max={todayLocal()}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setErrors((prev) => ({ ...prev, date: undefined }));
                  }}
                  {...ariaField("tx-date", errors.date)}
                  className={inputCls(errors.date)}
                />
                <FieldError id="tx-date">{errors.date}</FieldError>
              </div>

              <div className="space-y-1">
                <label htmlFor="tx-wallet" className="text-[13px] font-medium text-text">
                  Dompet
                </label>
                <select
                  id="tx-wallet"
                  value={walletId}
                  onChange={(e) => {
                    setWalletId(e.target.value);
                    setErrors((prev) => ({ ...prev, walletId: undefined }));
                  }}
                  {...ariaField("tx-wallet", errors.walletId)}
                  className={inputCls(errors.walletId)}
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} {w.archived ? "(Diarsipkan)" : ""}
                    </option>
                  ))}
                </select>
                <FieldError id="tx-wallet">{errors.walletId}</FieldError>
                <Link
                  to="/keuangan-keluarga/pengaturan"
                  onClick={onClose}
                  className="inline-block text-[12px] text-primary-text font-medium hover:underline"
                >
                  Kelola dompet
                </Link>
              </div>

              <div className="space-y-1">
                <label htmlFor="tx-note" className="text-[13px] font-medium text-text">
                  Catatan (opsional)
                </label>
                <input
                  id="tx-note"
                  type="text"
                  maxLength={500}
                  value={note}
                  onChange={(e) => {
                    setNote(e.target.value);
                    setErrors((prev) => ({ ...prev, note: undefined }));
                  }}
                  placeholder="Contoh: Belanja mingguan di pasar"
                  {...ariaField("tx-note", errors.note)}
                  className={inputCls(errors.note)}
                />
                <FieldError id="tx-note">{errors.note}</FieldError>
              </div>
            </div>
          )}
        </div>
      </form>
    </BottomSheet>
  );
};
