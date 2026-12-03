import React from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { ChevronRight, Search, X } from "lucide-react";
import { AppShell } from "../../shell/components/AppShell";
import { PageHeader } from "../../components/common/PageHeader";
import { CATATAN } from "../rilis/catatan";
import { formatIndonesianDate } from "../../utils/dates";
import { PemanduKura } from "../../components/common/PemanduKura";
import { FEATURES } from "../../config/features";
import { EmptyState } from "../../components/common/EmptyState";
import { WARNA } from "../../components/common/UbinFitur";
import { NAMA_MODUL, artikelTersedia, cariPanduan, type Artikel, type BenderaBantuan, type ModulBantuan } from "./artikel";
import { benderaBantuan } from "./bantuan";

const kartu = "bg-surface rounded-card border border-border shadow-[var(--shadow-card)]";

const BarisPanduan: React.FC<{ a: Artikel; dari?: string }> = ({ a, dari }) => {
  const Ikon = a.ikon;
  return (
    <Link
      to={`/bantuan/${a.id}`}
      state={{ dari }}
      className="flex items-center gap-3 px-4 py-3 min-h-[56px] hover:bg-surface-sunken transition"
    >
      <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${WARNA[a.warna]}`}>
        <Ikon className="w-5 h-5" aria-hidden="true" />
      </span>
      <span className="flex-1 min-w-0 text-[15px] font-semibold text-text [overflow-wrap:anywhere]">{a.judul}</span>
      <ChevronRight className="w-5 h-5 text-text-2 shrink-0" aria-hidden="true" />
    </Link>
  );
};

const URUT_MODUL: ModulBantuan[] = ["bayi", "keuangan"];

/** Isi halaman Bantuan. Menerima bendera supaya mudah dites. */
export const BantuanIsi: React.FC<{ bendera: BenderaBantuan; dari?: string }> = ({ bendera, dari }) => {
  const [params, setParams] = useSearchParams();
  const kueri = params.get("q") ?? "";
  const tersedia = artikelTersedia(bendera);
  const hasil = cariPanduan(tersedia, kueri);
  const mencari = kueri.trim().length > 0;

  const ubahKueri = (v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set("q", v);
    else next.delete("q");
    setParams(next, { replace: true });
  };

  return (
    <div className="space-y-5 animate-fadeIn w-full max-w-[720px] mx-auto">
      <PageHeader title="Bantuan" />

      <div className="space-y-1.5">
        <label htmlFor="bantuan-cari" className="sr-only">
          Cari panduan
        </label>
        <div className="relative">
          <Search className="w-5 h-5 text-text-2 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            id="bantuan-cari"
            type="search"
            value={kueri}
            onChange={(e) => ubahKueri(e.target.value)}
            maxLength={80}
            autoComplete="off"
            enterKeyHint="search"
            placeholder="Cari panduan, misalnya: impor"
            className="w-full min-h-[48px] pl-11 pr-12 rounded-full border border-border-strong bg-surface text-text text-[15px] [&::-webkit-search-cancel-button]:hidden"
          />
          {mencari && (
            <button
              type="button"
              onClick={() => {
                ubahKueri("");
                document.getElementById("bantuan-cari")?.focus();
              }}
              aria-label="Hapus pencarian"
              className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-full text-text-2 hover:text-text cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
        </div>
        <p role="status" className="sr-only">
          {mencari ? (hasil.length > 0 ? `${hasil.length} panduan ditemukan` : "Tidak ada panduan yang cocok") : ""}
        </p>
      </div>

      {!mencari && FEATURES.tur && (
        <section aria-labelledby="bantuan-tur" className={`${kartu} p-5 space-y-3`}>
          <h2 id="bantuan-tur" className="font-display text-[16px] text-text">
            Tur singkat
          </h2>
          <PemanduKura>Lupa letak sesuatu? Saya antar lagi, lima langkah per modul.</PemanduKura>
          <div className="flex flex-wrap gap-2">
            {bendera.revisiBayi && (
              <Link
                to="/bayi/beranda?tur=1"
                className="inline-flex items-center justify-center px-5 min-h-[44px] rounded-full bg-mod-bayi text-mod-bayi-fg text-[14px] font-semibold hover:brightness-95 transition"
              >
                Ulangi tur Bayi
              </Link>
            )}
            <Link
              to="/keuangan-keluarga/ringkasan?tur=1"
              className="inline-flex items-center justify-center px-5 min-h-[44px] rounded-full border border-border-strong text-text text-[14px] font-semibold hover:bg-surface-sunken transition"
            >
              Ulangi tur Keuangan
            </Link>
          </div>
        </section>
      )}

      {mencari && hasil.length === 0 ? (
        <>
          <EmptyState
            title={`Belum ada panduan untuk “${kueri.trim()}”`}
            description="Coba kata yang lebih pendek, atau pilih salah satu topik di bawah."
            action={
              <ul className="flex flex-col items-center gap-2">
                {tersedia.map((a) => (
                  <li key={a.id}>
                    <Link
                      to={`/bantuan/${a.id}`}
                      state={{ dari }}
                      className="inline-flex items-center justify-center px-5 min-h-[44px] rounded-full border border-border-strong text-[14px] font-semibold text-text hover:bg-surface-sunken transition"
                    >
                      {a.judul}
                    </Link>
                  </li>
                ))}
              </ul>
            }
          />
        </>
      ) : (
        URUT_MODUL.map((m) => {
          const daftar = hasil.filter((a) => a.modul === m);
          if (daftar.length === 0) return null;
          const id = `bantuan-${m}`;
          return (
            <section key={m} aria-labelledby={id} className="space-y-2">
              <h2 id={id} className="font-display text-[16px] text-text">
                {mencari ? `${NAMA_MODUL[m]}` : `Panduan ${NAMA_MODUL[m]}`}
              </h2>
              <ul className={`${kartu} divide-y divide-border overflow-hidden`}>
                {daftar.map((a) => (
                  <li key={a.id}>
                    <BarisPanduan a={a} dari={dari} />
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}

      {!mencari && FEATURES.catatanRilis && (
        <Link to="/pembaruan" className={`${kartu} flex items-center gap-3 px-4 py-3 min-h-[56px] hover:bg-surface-sunken transition`}>
          <span className="flex-1 min-w-0">
            <span className="block text-[15px] font-semibold text-text">Riwayat pembaruan</span>
            <span className="block text-[12px] text-text-2">
              Terakhir: Kula {CATATAN[0].versi}, {formatIndonesianDate(CATATAN[0].tanggal, "d MMM yyyy")}
            </span>
          </span>
          <ChevronRight className="w-5 h-5 text-text-2 shrink-0" aria-hidden="true" />
        </Link>
      )}

      <p className="text-center text-[13px] text-text-2">Panduan ada di dalam aplikasi, jadi tetap bisa dibuka tanpa internet.</p>
    </div>
  );
};

/** Rute /bantuan. */
export const BantuanPage: React.FC = () => {
  const { state } = useLocation();
  const dari = (state as { dari?: string } | null)?.dari;
  const back = dari === "lainnya" ? { to: "/bayi/lainnya", label: "Lainnya" } : undefined;
  return (
    <AppShell title="Bantuan" back={back}>
      <BantuanIsi bendera={benderaBantuan} dari={dari} />
    </AppShell>
  );
};

export default BantuanPage;
