import React, { useEffect, useRef, useState } from "react";
import { BottomSheet } from "../../../components/common/BottomSheet";
import { FieldError, ariaField } from "../../../components/common/FieldError";
import { Tombol } from "../../../components/common/Tombol";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  initialValue: string;
  /** Mengembalikan pesan galat validasi, atau null kalau lolos */
  validate: (v: string) => string | null;
  onSave: (v: string) => Promise<unknown>;
}

/** Sheet satu kolom untuk "Ubah nama keluarga" dan "Ubah nama tampilan". */
export const RenameSheet: React.FC<Props> = ({ isOpen, onClose, title, initialValue, validate, onSave }) => {
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setValue(initialValue);
      setError("");
    }
  }, [isOpen, initialValue]);

  const simpan = async () => {
    const err = validate(value);
    if (err) {
      setError(err);
      inputRef.current?.focus();
      return;
    }
    await onSave(value);
    onClose();
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      titleId="rename-title"
      footer={
        <div className="flex gap-2">
          <Tombol nada="sekunder" ukuran="besar"
            onClick={onClose}
          >
            Batal
          </Tombol>
          <Tombol ukuran="besar"
            onClick={simpan} className="flex-1"
          >
            Simpan
          </Tombol>
        </div>
      }
    >
      <div className="space-y-1.5">
        <input
          id="rename-input"
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError("");
          }}
          maxLength={80}
          aria-label={title}
          {...ariaField("rename-input", error)}
          className="w-full px-3.5 py-2.5 bg-surface-sunken border border-border rounded-control text-15 focus:outline-hidden focus:ring-2 focus:ring-primary min-h-[48px]"
        />
        <FieldError id="rename-input">{error}</FieldError>
      </div>
    </BottomSheet>
  );
};
