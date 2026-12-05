import React from "react";
import { FEATURES } from "../../config/features";
import { AppShell } from "../../shell/components/AppShell";
import { GelembungIkon } from "../../components/common/GelembungIkon";
import { formatIndonesianDate } from "../../utils/dates";
import { CATATAN, butirTersedia, type BenderaRilis } from "./catatan";
import { benderaRilis } from "./benderaRilis";
import { Halaman } from "../../components/common/Halaman";
import { Kartu } from "../../components/common/Kartu";

export const RiwayatIsi: React.FC<{ bendera: BenderaRilis }> = ({ bendera }) => (
  <Halaman judul="Riwayat pembaruan" lebar="baca">
    {CATATAN.map((r) => {
      const butir = butirTersedia(r, bendera);
      if (butir.length === 0) return null;
      const id = `rilis-${r.versi.replace(/\W/g, "-")}`;
      return (
        <Kartu key={r.versi} aria-labelledby={id} jarakIsi="3">
          <div>
            <h2 id={id} className="font-display text-[18px] text-text">
              Kula {r.versi}
            </h2>
            <p className="text-[13px] text-text-2">{formatIndonesianDate(r.tanggal, "d MMM yyyy")}</p>
          </div>
          <ul className="space-y-3">
            {butir.map((b) => {
              const Ikon = b.ikon;
              return (
                <li key={b.id} className="flex items-start gap-3">
                  <GelembungIkon warna={b.warna} ikon={Ikon} />
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold text-text">{b.judul}</h3>
                    <p className="text-[14px] text-text-2 leading-relaxed">{b.isi}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Kartu>
      );
    })}
  </Halaman>
);

/** Rute /pembaruan. */
export const RiwayatPage: React.FC = () => (
  <AppShell title="Riwayat pembaruan" back={FEATURES.bantuan ? { to: "/bantuan", label: "Bantuan" } : undefined}>
    <RiwayatIsi bendera={benderaRilis} />
  </AppShell>
);

export default RiwayatPage;
