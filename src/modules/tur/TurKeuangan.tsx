import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PemanduKura } from "../../components/common/PemanduKura";
import { FEATURES } from "../../config/features";
import { Tur } from "./Tur";
import { langkahTurKeuangan } from "./langkahKeuangan";
import { bacaStatusTur, simpanStatusTur } from "./penanda";

const kartu = "bg-surface rounded-card border border-border p-5 shadow-[var(--shadow-card)]";

/** Ajakan dan tur Keuangan di layar Ringkasan. Tidak menulis apa pun selain penanda tur di perangkat ini. */
export const TurKeuangan: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const [buka, setBuka] = useState(false);
  const [status, setStatus] = useState(() => (FEATURES.tur ? bacaStatusTur("keuangan") : "selesai"));

  // Ulangi tur dari Bantuan: #/keuangan-keluarga/ringkasan?tur=1
  useEffect(() => {
    if (!FEATURES.tur || params.get("tur") !== "1") return;
    setBuka(true);
    const next = new URLSearchParams(params);
    next.delete("tur");
    setParams(next, { replace: true });
  }, [params, setParams]);

  const tutup = (alasan: "selesai" | "lewati") => {
    simpanStatusTur("keuangan", alasan);
    setStatus(alasan);
    setBuka(false);
  };

  if (!FEATURES.tur) return null;
  return (
    <>
      {status === null && !buka && (
        <section className={`${kartu} space-y-3`} aria-labelledby="ajakan-tur-keuangan">
          <h2 id="ajakan-tur-keuangan" className="sr-only">
            Tur Keuangan
          </h2>
          <PemanduKura>Mau saya tunjukkan isi modul Keuangan? Lima langkah, sekitar satu menit.</PemanduKura>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBuka(true)}
              className="flex-1 sm:flex-none px-5 min-h-[48px] rounded-full bg-mod-uang text-mod-uang-fg text-[15px] font-semibold hover:brightness-95 transition cursor-pointer"
            >
              Mulai tur
            </button>
            <button type="button" onClick={() => tutup("lewati")} className="min-h-[44px] px-4 rounded-full text-[14px] font-semibold text-text-2 hover:text-text cursor-pointer">
              Nanti saja
            </button>
          </div>
          {FEATURES.bantuan && <p className="text-[13px] text-text-2">Bisa diulang kapan saja dari Bantuan.</p>}
        </section>
      )}
      {buka && <Tur aksen="uang" langkah={langkahTurKeuangan({ bantuan: FEATURES.bantuan })} onTutup={tutup} />}
    </>
  );
};
