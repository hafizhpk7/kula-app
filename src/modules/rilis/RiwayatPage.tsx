import React from "react";
import { FEATURES } from "../../config/features";
import { AppShell } from "../../shell/components/AppShell";
import { PageHeader } from "../../components/common/PageHeader";
import { WARNA } from "../../components/common/UbinFitur";
import { formatIndonesianDate } from "../../utils/dates";
import { CATATAN, butirTersedia, type BenderaRilis } from "./catatan";
import { benderaRilis } from "./benderaRilis";

export const RiwayatIsi: React.FC<{ bendera: BenderaRilis }> = ({ bendera }) => (
  <div className="space-y-5 animate-fadeIn w-full max-w-[720px] mx-auto">
    <PageHeader title="Riwayat pembaruan" />
    {CATATAN.map((r) => {
      const butir = butirTersedia(r, bendera);
      if (butir.length === 0) return null;
      const id = `rilis-${r.versi.replace(/\W/g, "-")}`;
      return (
        <section key={r.versi} aria-labelledby={id} className="bg-surface rounded-card border border-border shadow-[var(--shadow-card)] p-5 space-y-3">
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
                  <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${WARNA[b.warna]}`}>
                    <Ikon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold text-text">{b.judul}</h3>
                    <p className="text-[14px] text-text-2 leading-relaxed">{b.isi}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      );
    })}
  </div>
);

/** Rute /pembaruan. */
export const RiwayatPage: React.FC = () => (
  <AppShell title="Riwayat pembaruan" back={FEATURES.bantuan ? { to: "/bantuan", label: "Bantuan" } : undefined}>
    <RiwayatIsi bendera={benderaRilis} />
  </AppShell>
);

export default RiwayatPage;
