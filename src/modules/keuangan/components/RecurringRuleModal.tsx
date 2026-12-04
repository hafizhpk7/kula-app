import { FEATURES } from "../../../config/features";
import React, { useEffect, useRef, useState } from "react";
import { useRadioGroup } from "../../../hooks/useRadioGroup";
import { judulFormulir } from "../../../config/copy";
import { Field, Isian, Pilihan } from "../../../components/common/Field";
import { BottomSheet } from "../../../components/common/BottomSheet";
import { RecurringFrequency, RecurringRule, TxType } from "../types";
import { getActiveCategories, resolveCategoryName } from "../utils/categories";
import { formatRupiahInput, parseRupiahInput } from "../utils/currency";
import { todayLocal } from "../utils/dates";
import { useFinance } from "../state/FinanceContext";
import { getDueOccurrences } from "../utils/recurring";
import { Tombol } from "../../../components/common/Tombol";

interface RecurringRuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialRule?: RecurringRule | null;
  onSave: (rule: RecurringRule) => Promise<{ ok: boolean; errors?: any }>;
}

export const RecurringRuleModal: React.FC<RecurringRuleModalProps> = ({
  isOpen,
  onClose,
  initialRule,
  onSave
}) => {
  const grup1 = useRadioGroup();
  const { config } = useFinance();
  const isEdit = !!initialRule;

  const [name, setName] = useState("");
  const [type, setType] = useState<TxType>("expense");
  const [amountStr, setAmountStr] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [walletId, setWalletId] = useState("default");
  const [frequency, setFrequency] = useState<RecurringFrequency>("monthly");
  const [startDate, setStartDate] = useState(todayLocal());
  const [dayOfMonth, setDayOfMonth] = useState<number>(1);
  const [dayOfWeek, setDayOfWeek] = useState<number>(1);
  const [active, setActive] = useState(true);
  // K5: false = tagihan (tidak dicatat otomatis). Hanya bermakna untuk pengeluaran, dan hanya ditawarkan bila flag tagihan menyala.
  const [catatOtomatis, setCatatOtomatis] = useState(true);

  const [errors, setErrors] = useState<{ name?: string; amount?: string; categoryId?: string; walletId?: string; startDate?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setErrors({});
      setSubmitting(false);

      if (initialRule) {
        setName(initialRule.name || "");
        setType(initialRule.type);
        setAmountStr(formatRupiahInput(initialRule.amount));
        setCategoryId(initialRule.categoryId);
        setWalletId(initialRule.walletId || "default");
        setFrequency(initialRule.frequency);
        setStartDate(initialRule.startDate || todayLocal());
        setDayOfMonth(initialRule.dayOfMonth || 1);
        setDayOfWeek(initialRule.dayOfWeek || 1);
        setActive(initialRule.active !== false);
        setCatatOtomatis(initialRule.catatOtomatis !== false);
      } else {
        setName("");
        setType("expense");
        setAmountStr("");
        const activeExp = getActiveCategories(config, "expense");
        setCategoryId(activeExp.length > 0 ? activeExp[0].id : "");
        setWalletId("default");
        setFrequency("monthly");
        const today = todayLocal();
        setStartDate(today);
        setDayOfMonth(parseInt(today.split("-")[2], 10));
        setDayOfWeek(1);
        setActive(true);
        setCatatOtomatis(true);
      }

      setTimeout(() => nameInputRef.current?.focus(), 50);
    }
  }, [isOpen, initialRule, config]);

  const activeCategories = getActiveCategories(config, type);

  // Preview due occurrences if start date is in the past
  const previewRule: RecurringRule = {
    id: initialRule?.id || "preview",
    name: name.trim() || undefined,
    type,
    amount: parseRupiahInput(amountStr) || 0,
    categoryId,
    walletId,
    frequency,
    active,
    startDate,
    dayOfMonth: frequency === "monthly" ? dayOfMonth : undefined,
    dayOfWeek: frequency === "weekly" ? dayOfWeek : undefined
  };
  const bisaTagihan = FEATURES.tagihan && type === "expense";
  const jadiTagihan = bisaTagihan && !catatOtomatis;
  // Tagihan tidak mencatat ke belakang, jadi tidak ada pratinjau pencatatan
  const duePreview = startDate < todayLocal() && !jadiTagihan ? getDueOccurrences(previewRule, todayLocal()) : [];
  // Dari tagihan kembali ke otomatis: yang belum ditandai dibayar langsung tercatat
  const kembaliKeOtomatis = bisaTagihan && catatOtomatis && initialRule?.catatOtomatis === false;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const amount = parseRupiahInput(amountStr) || 0;
    const ruleId = initialRule?.id || ("rule-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));

    const payload: RecurringRule = {
      id: ruleId,
      name: name.trim() ? name.trim() : undefined,
      type,
      amount,
      categoryId,
      walletId,
      frequency,
      active,
      startDate,
      dayOfMonth: frequency === "monthly" ? Number(dayOfMonth) : undefined,
      dayOfWeek: frequency === "weekly" ? Number(dayOfWeek) : undefined,
      ...(jadiTagihan ? { catatOtomatis: false } : {}),
      createdAt: initialRule?.createdAt,
      createdBy: initialRule?.createdBy
    };

    setSubmitting(true);
    const res = await onSave(payload);
    setSubmitting(false);

    if (res.ok) {
      onClose();
    } else if (res.errors) {
      setErrors(res.errors);
    }
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={judulFormulir(isEdit, "aturan berulang")}
      titleId="rule-title"
      footer={
        <div className="flex items-center gap-2">
          <Tombol nada="sekunder" ukuran="besar"
            onClick={onClose}
          >
            Batal
          </Tombol>
          <Tombol ukuran="besar"
            type="submit"
            form="rule-form"
            disabled={submitting} className="flex-1"
          >
            Simpan aturan
          </Tombol>
        </div>
      }
    >
      <form id="rule-form" onSubmit={handleSubmit} className="space-y-4">
        <h3 className="text-12 font-semibold uppercase tracking-wide text-text-2">Apa</h3>
          <Field id="rule-name" label="Nama / Keterangan Aturan">
            <Isian
              ref={nameInputRef}
              type="text"
              maxLength={100}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrors(prev => ({ ...prev, name: undefined }));
              }}
              placeholder="Contoh: Gaji Bulanan, Sewa Rumah, Internet"
            />
          </Field>

          <div className="space-y-1">
            <label className="text-13 font-medium text-text">Jenis transaksi</label>
            <div className="flex bg-surface-sunken p-1 rounded-control border border-border" role="radiogroup" {...grup1}>
              <button
                type="button"
                role="radio"
                aria-checked={type === "expense"}
                onClick={() => {
                  setType("expense");
                  const activeExp = getActiveCategories(config, "expense");
                  setCategoryId(activeExp.length > 0 ? activeExp[0].id : "");
                }}
                className={`flex-1 py-2 text-13 font-medium rounded-chip transition cursor-pointer ${
                  type === "expense" ? "bg-surface text-danger-text border border-border shadow-2xs" : "text-text-2"
                }`}
              >
                Pengeluaran
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={type === "income"}
                onClick={() => {
                  setType("income");
                  const activeInc = getActiveCategories(config, "income");
                  setCategoryId(activeInc.length > 0 ? activeInc[0].id : "");
                }}
                className={`flex-1 py-2 text-13 font-medium rounded-chip transition cursor-pointer ${
                  type === "income" ? "bg-surface text-primary border border-border shadow-2xs" : "text-text-2"
                }`}
              >
                Pemasukan
              </button>
            </div>
          </div>

          <Field id="rule-amount" label="Nominal (Rp)" galat={errors.amount}>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-14 font-medium text-text-2">
                Rp
              </span>
              <Isian
                type="text"
                inputMode="numeric"
                value={amountStr}
                onChange={(e) => {
                  const num = parseRupiahInput(e.target.value);
                  setAmountStr(num === null ? "" : formatRupiahInput(num));
                  setErrors(prev => ({ ...prev, amount: undefined }));
                }}
                placeholder="Contoh: 50.000"
                className="pl-9"
              />
            </div>
          </Field>

          <Field id="rule-category" label="Kategori" galat={errors.categoryId}>
            <Pilihan
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setErrors(prev => ({ ...prev, categoryId: undefined }));
              }}
            >
              <option value="" disabled>Pilih kategori</option>
              {activeCategories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </Pilihan>
          </Field>

          <Field id="rule-wallet" label="Dompet">
            <Pilihan
              value={walletId}
              onChange={(e) => setWalletId(e.target.value)}
            >
              {Object.values(config.wallets || {}).map(w => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </Pilihan>
          </Field>

          <h3 className="text-12 font-semibold uppercase tracking-wide text-text-2 pt-1">Kapan</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field id="rule-freq" label="Frekuensi">
              <Pilihan
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as RecurringFrequency)}
              >
                <option value="daily">Setiap hari</option>
                <option value="weekly">Setiap minggu</option>
                <option value="monthly">Setiap bulan</option>
              </Pilihan>
            </Field>

            {frequency === "monthly" && (
              <Field id="rule-dom" label="Tanggal setiap bulan (1-31)">
                <Isian
                  type="number"
                  min={1}
                  max={31}
                  value={dayOfMonth}
                  onChange={(e) => setDayOfMonth(parseInt(e.target.value, 10) || 1)}
                />
              </Field>
            )}

            {frequency === "weekly" && (
              <Field id="rule-dow" label="Hari dalam seminggu">
                <Pilihan
                  value={dayOfWeek}
                  onChange={(e) => setDayOfWeek(parseInt(e.target.value, 10))}
                >
                  <option value={1}>(1) Senin</option>
                  <option value={2}>(2) Selasa</option>
                  <option value={3}>(3) Rabu</option>
                  <option value={4}>(4) Kamis</option>
                  <option value={5}>(5) Jumat</option>
                  <option value={6}>(6) Sabtu</option>
                  <option value={0}>(0) Minggu</option>
                </Pilihan>
              </Field>
            )}
          </div>

          <Field id="rule-start" label="Mulai Tanggal" galat={errors.startDate}>
            <Isian
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setErrors(prev => ({ ...prev, startDate: undefined }));
              }}
            />
          </Field>

          {bisaTagihan && (
            <div className="space-y-1.5">
              <label className="flex items-start gap-3 cursor-pointer min-h-[44px]">
                <input
                  id="rule-otomatis"
                  type="checkbox"
                  checked={catatOtomatis}
                  onChange={(e) => setCatatOtomatis(e.target.checked)}
                  className="mt-1 w-5 h-5 rounded border-border text-primary focus:ring-primary cursor-pointer shrink-0"
                />
                <span className="space-y-0.5">
                  <span className="block text-14 font-medium text-text">Catat otomatis saat jatuh tempo</span>
                  <span className="block text-12 text-text-2 leading-relaxed">
                    {catatOtomatis
                      ? "Dicatat sebagai transaksi pada tanggalnya, tanpa konfirmasi."
                      : "Jadi tagihan: tidak dicatat sendiri. Muncul di Tagihan sampai Anda tandai sudah dibayar."}
                  </span>
                </span>
              </label>
              {kembaliKeOtomatis && (
                <p className="text-12 text-text-2 bg-surface-sunken p-3 rounded-control border border-border">
                  Tagihan yang belum ditandai dibayar akan langsung dicatat sebagai transaksi.
                </p>
              )}
            </div>
          )}

          {duePreview.length > 0 && (
            <div className="bg-surface-sunken p-3 rounded-control border border-border text-12 text-text-2">
              Perhatian: Tanggal mulai di masa lalu. Aturan ini akan langsung membuat <span className="font-semibold text-text">{duePreview.length} transaksi berulang</span> ke belakang sampai hari ini.
            </div>
          )}

        </form>
    </BottomSheet>
  );
};
