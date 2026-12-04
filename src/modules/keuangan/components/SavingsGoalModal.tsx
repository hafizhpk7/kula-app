import React, { useEffect, useRef, useState } from "react";
import { SavingsGoal } from "../types";
import { formatRupiahInput, parseRupiahInput } from "../utils/currency";
import { Field, Isian } from "../../../components/common/Field";
import { judulFormulir } from "../../../config/copy";
import { BottomSheet } from "../../../components/common/BottomSheet";
import { Lipat } from "../../../components/common/Lipat";
import { Tombol } from "../../../components/common/Tombol";

interface SavingsGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialGoal?: SavingsGoal | null;
  onSave: (goal: SavingsGoal) => Promise<{ ok: boolean; errors?: any }>;
}

export const SavingsGoalModal: React.FC<SavingsGoalModalProps> = ({
  isOpen,
  onClose,
  initialGoal,
  onSave
}) => {
  const isEdit = !!initialGoal;
  const [name, setName] = useState("");
  const [targetStr, setTargetStr] = useState("");
  const [deadline, setDeadline] = useState("");
  const [errors, setErrors] = useState<{ name?: string; targetAmount?: string; deadline?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setErrors({});
      setSubmitting(false);
      if (initialGoal) {
        setName(initialGoal.name);
        setTargetStr(formatRupiahInput(initialGoal.targetAmount));
        setDeadline(initialGoal.deadline || "");
      } else {
        setName("");
        setTargetStr("");
        setDeadline("");
      }
      setTimeout(() => {
        nameInputRef.current?.focus();
      }, 50);
    }
  }, [isOpen, initialGoal]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const targetAmount = parseRupiahInput(targetStr) || 0;
    const goalId = initialGoal?.id || ("goal-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));

    const payload: SavingsGoal = {
      id: goalId,
      name: name.trim(),
      targetAmount,
      currentAmount: initialGoal ? initialGoal.currentAmount : 0,
      deadline: deadline || undefined,
      createdAt: initialGoal?.createdAt,
      createdBy: initialGoal?.createdBy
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
      title={judulFormulir(isEdit, "target tabungan")}
      titleId="goal-title"
      footer={
        <div className="flex items-center gap-2">
          <Tombol nada="sekunder" ukuran="besar"
            onClick={onClose}
          >
            Batal
          </Tombol>
          <Tombol ukuran="besar"
            type="submit"
            form="goal-form"
            disabled={submitting} className="flex-1"
          >
            Simpan
          </Tombol>
        </div>
      }
    >
      <form id="goal-form" onSubmit={handleSubmit} className="space-y-4">
        <Field id="goal-name" label="Nama Target" galat={errors.name}>
          <Isian
            ref={nameInputRef}
            type="text"
            maxLength={100}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setErrors((prev) => ({ ...prev, name: undefined }));
            }}
            placeholder="Contoh: Dana Darurat, Pendidikan Anak"
          />
        </Field>

        <Field id="goal-target" label="Target Nominal (Rp)" galat={errors.targetAmount}>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-14 font-medium text-text-2">Rp</span>
            <Isian
              type="text"
              inputMode="numeric"
              value={targetStr}
              onChange={(e) => {
                const num = parseRupiahInput(e.target.value);
                setTargetStr(num === null ? "" : formatRupiahInput(num));
                setErrors((prev) => ({ ...prev, targetAmount: undefined }));
              }}
              placeholder="Contoh: 50.000"
              className="pl-10"
            />
          </div>
        </Field>

        <Lipat
          title="Detail lain"
          summary={deadline ? `Tenggat ${deadline}` : "Tenggat waktu (opsional)"}
          defaultOpen={Boolean(deadline || errors.deadline)}
          forceOpen={Boolean(errors.deadline)}
        >
          <Field id="goal-deadline" label="Tenggat Waktu (Opsional)" galat={errors.deadline}>
            <Isian
              type="date"
              value={deadline}
              onChange={(e) => {
                setDeadline(e.target.value);
                setErrors((prev) => ({ ...prev, deadline: undefined }));
              }}
            />
          </Field>
        </Lipat>
      </form>
    </BottomSheet>
  );
};
