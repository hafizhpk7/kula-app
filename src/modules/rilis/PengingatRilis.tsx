import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { KuraBerenang } from "../../components/common/LautKura";
import { BottomSheet } from "../../components/common/BottomSheet";
import { WARNA } from "../../components/common/UbinFitur";
import { FEATURES } from "../../config/features";
import { artikelTersedia } from "../bantuan/artikel";
import { bacaStatusTur } from "../tur/penanda";
import { VERSI_SEKARANG, butirTersedia, rilisBaruSejak, type BenderaRilis, type Rilis } from "./catatan";
import { benderaRilis } from "./benderaRilis";
import { bacaVersiDilihat, simpanVersiDilihat } from "./penanda";
import { formatIndonesianDate } from "../../utils/dates";
import { kelasTombol } from "../../components/common/Tombol";

const link = "text-[14px] font-semibold text-primary-text underline underline-offset-2 min-h-[44px] inline-flex items-center";

/** Isi lembar "Baru di Kula". Dipisah dari pemicu supaya mudah dites. */
export const IsiRilis: React.FC<{ rilis: Rilis[]; bendera: BenderaRilis; onTutup: () => void }> = ({ rilis, bendera, onTutup }) => {
  const panduanAda = new Set(artikelTersedia(bendera).map((a) => a.id));
  const butir = rilis.flatMap((r) => butirTersedia(r, bendera));
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <KuraBerenang className="w-16 h-auto shrink-0" />
        <p className="text-[15px] text-text-2 leading-relaxed">Kula baru diperbarui pada {formatIndonesianDate(rilis[0].tanggal, "d MMM yyyy")}. Ini yang berubah.</p>
      </div>
      <ul className="divide-y divide-border">
        {butir.map((b) => {
          const Ikon = b.ikon;
          return (
            <li key={b.id} className="flex items-start gap-3 py-3">
              <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${WARNA[b.warna]}`}>
                <Ikon className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 className="text-[15px] font-semibold text-text">{b.judul}</h3>
                <p className="text-[14px] text-text-2 leading-relaxed">{b.isi}</p>
                {b.panduan && bendera.bantuan && panduanAda.has(b.panduan.id) && (
                  <Link to={`/bantuan/${b.panduan.id}`} onClick={onTutup} className={link}>
                    {b.panduan.label}
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

/**
 * Lembar "Baru di Kula": sekali setelah pembaruan, di Beranda Kula atau Beranda Bayi. Ditunda bila ajakan tur Bayi
 * belum dijawab, supaya pengguna baru tidak melihat dua hal sekaligus. Menulis hanya versi yang terakhir dilihat.
 */
export const PengingatRilis: React.FC = () => {
  const { pathname } = useLocation();
  const [ditutup, setDitutup] = useState(false);
  // Dibaca sekali saat dipasang: penutupan tidak boleh memunculkan lembar lain di sesi yang sama.
  const { baru, butir, tertunda } = useMemo(() => {
    const baru = rilisBaruSejak(bacaVersiDilihat());
    return {
      baru,
      butir: baru.flatMap((r) => butirTersedia(r, benderaRilis)),
      tertunda: FEATURES.tur && FEATURES.revisiBayi && bacaStatusTur("bayi") === null
    };
  }, []);

  const aktif = FEATURES.catatanRilis;
  const diBeranda = pathname === "/" || pathname === "/bayi/beranda";
  const tampil = aktif && diBeranda && !ditutup && !tertunda && butir.length > 0;

  // Rilis baru tanpa butir yang boleh tampil: tandai terlihat tanpa lembar.
  useEffect(() => {
    if (aktif && !tertunda && baru.length > 0 && butir.length === 0) simpanVersiDilihat(VERSI_SEKARANG);
  }, [aktif, tertunda, baru.length, butir.length]);

  const tutup = () => {
    simpanVersiDilihat(VERSI_SEKARANG);
    setDitutup(true);
  };

  if (!tampil) return null;
  return (
    <BottomSheet
      isOpen
      onClose={tutup}
      title={`Baru di Kula ${baru[0].versi}`}
      titleId="rilis-judul"
      footer={
        <div className="space-y-1">
          <button type="button" onClick={tutup} className={`${kelasTombol({ nada: "modul", modul: "bayi", ukuran: "besar" })} w-full`}>
            Oke, mengerti
          </button>
          <Link to="/pembaruan" onClick={tutup} className="w-full min-h-[44px] inline-flex items-center justify-center text-[14px] font-semibold text-text-2 hover:text-text">
            Lihat riwayat pembaruan
          </Link>
        </div>
      }
    >
      <IsiRilis rilis={baru} bendera={benderaRilis} onTutup={tutup} />
    </BottomSheet>
  );
};
