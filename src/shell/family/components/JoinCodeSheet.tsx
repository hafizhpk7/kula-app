import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FieldError, ariaField } from "../../../components/common/FieldError";
import { BottomSheet } from "../../../components/common/BottomSheet";
import { formatInviteCode, normalizeInviteCode } from "../utils";
import { Tombol } from "../../../components/common/Tombol";

/** Masukkan kode undangan lalu lanjut ke /gabung/<kode>. */
export const JoinCodeSheet: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const [joinCodeInput, setJoinCodeInput] = useState("");
  const [error, setError] = useState("");

  const lanjut = () => {
    const norm = normalizeInviteCode(joinCodeInput);
    if (norm) {
      navigate(`/gabung/${norm}`);
    } else {
      setError("Kode undangan harus 10 karakter, contoh ABCDE-12345.");
    }
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Gabung dengan kode"
      titleId="gabung-kode-title"
      footer={
        <Tombol ukuran="besar" penuh
          onClick={lanjut}
          disabled={normalizeInviteCode(joinCodeInput).length !== 10}
        >
          Gabung
        </Tombol>
      }
    >
      <div className="space-y-3">
        <p className="text-13 text-text-2">Sudah menerima kode undangan dari keluarga? Masukkan kode untuk bergabung.</p>
        <input
          type="text"
          value={joinCodeInput}
          id="join-code-input"
          onChange={(e) => {
            setJoinCodeInput(formatInviteCode(e.target.value.toUpperCase()));
            if (error) setError("");
          }}
          placeholder="XXXXX-XXXXX"
          maxLength={11}
          aria-label="Kode undangan"
          {...ariaField("join-code-input", error)}
          className="w-full px-3.5 py-2.5 bg-surface-sunken border border-border rounded-control font-mono text-center text-16 uppercase tracking-wider focus:outline-hidden focus:ring-2 focus:ring-primary min-h-[52px]"
        />
        <FieldError id="join-code-input">{error}</FieldError>
      </div>
    </BottomSheet>
  );
};
