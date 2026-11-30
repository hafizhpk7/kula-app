import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownRight, ArrowUpRight, Download, Info, Minus } from "lucide-react";
import { formatRupiah } from "../../../utils/calc";
import { READING_MAX } from "../../../config/layout";
import { PageHeader } from "../../../components/common/PageHeader";
import { useFamily } from "../../../shell/family/context/FamilyContext";
import { useDaftarAnak } from "../../bayi/public";
import { MonthSelector } from "../components/MonthSelector";
import { useFinance } from "../state/FinanceContext";
import { Transaction } from "../types";
import { addMonths, monthLabel, monthRange } from "../utils/dates";
import { laporanBiayaAnak } from "../utils/biayaAnak";
import { buildBiayaAnakSheets, exportLaporanToExcel } from "../utils/export";

const kartu = "bg-surface rounded-card border border-border p-5 space-y-3 shadow-[var(--shadow-card)]";

const Perubahan: React.FC<{ sekarang: number; sebelumnya: number; persen: number | null }> = ({ sekarang, sebelumnya, persen }) => {
  if (sekarang === sebelumnya) return <span className="inline-flex items-center gap-1 text-text-2"><Minus className="w-3.5 h-3.5" aria-hidden="true" />Sama dengan bulan lalu</span>;
  const naik = sekarang > sebelumnya;
  const Ikon = naik ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-1 ${naik ? "text-danger-text" : "text-primary-text"}`}>
      <Ikon className="w-3.5 h-3.5" aria-hidden="true" />
      {naik ? "Naik" : "Turun"} {persen === null ? "(bulan lalu Rp0)" : `${Math.abs(persen)}%`} dari bulan lalu
    </span>
  );
};

/**
 * Biaya per anak (K7): per bulan, per anak: total, bagian transaksi berlabel dan biaya vaksin dari modul Bayi (dipisah supaya tidak
 * terhitung ganda), rincian kategori, tren 6 bulan (tabel), dan pengeluaran kategori anak yang belum dilabeli.
 */
export const BiayaAnakPage: React.FC = () => {
  const { selectedMonth, setSelectedMonth, config, laporanSumber, loading } = useFinance();
  const { status: statusKeluarga } = useFamily();
  const profil = useDaftarAnak();
  const [txs, setTxs] = useState<Transaction[] | null>(null);
  const [galat, setGalat] = useState(false);

  const rentang = useMemo(() => ({ from: monthRange(addMonths(selectedMonth, -6)).from, to: monthRange(selectedMonth).to }), [selectedMonth]);

  useEffect(() => {
    setTxs(null);
    setGalat(false);
    return laporanSumber.berlangganan(rentang, setTxs, () => setGalat(true));
  }, [rentang.from, rentang.to, laporanSumber.berlangganan]); // eslint-disable-line react-hooks/exhaustive-deps

  const entries = useMemo(() => (txs ? laporanSumber.gabungVaksin(txs, rentang) : []), [txs, laporanSumber, rentang]);
  const l = useMemo(() => laporanBiayaAnak(entries, profil, config, selectedMonth, 6), [entries, profil, config, selectedMonth]);
  const siap = txs !== null && !galat && !loading;
  const modeKeluarga = statusKeluarga === "active";

  const ekspor = () => exportLaporanToExcel(buildBiayaAnakSheets(l), `biaya-per-anak-${selectedMonth}.xlsx`);

  return (
    <div className={`space-y-4 animate-fadeIn w-full ${READING_MAX}`}>
      <PageHeader
        title="Biaya per anak"
        subtitle={<MonthSelector selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} />}
        action={
          <button
            type="button"
            onClick={ekspor}
            disabled={!siap || !l.adaData}
            className="px-4 min-h-[44px] rounded-full border border-border-strong bg-surface text-text text-[13px] font-medium inline-flex items-center gap-1.5 hover:bg-surface-sunken transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Ekspor Excel</span>
          </button>
        }
      />

      <p className="text-[13px] text-text-2 flex items-start gap-2">
        <Info className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          Menggabungkan pengeluaran yang diberi label anak dan biaya vaksin yang dicatat di modul Bayi. Keduanya ditampilkan terpisah: kalau biaya vaksin dicatat di dua tempat,
          cukup satu yang perlu diberi label.
          {modeKeluarga && " Di mode keluarga, biaya vaksin dari modul Bayi belum dihitung di Keuangan, jadi hanya transaksi berlabel yang tampil."}
        </span>
      </p>

      {galat ? (
        <p role="alert" className={`${kartu} text-[14px] text-danger-text`}>Laporan belum bisa dimuat. Coba lagi nanti.</p>
      ) : !siap ? (
        <p role="status" className={`${kartu} text-[14px] text-text-2`}>Memuat…</p>
      ) : profil.length === 0 && l.anak.length === 0 ? (
        <p role="status" className={`${kartu} text-[14px] text-text-2`}>Belum ada profil anak. Tambahkan anak di modul Bayi, lalu beri label pada pengeluaran.</p>
      ) : (
        <>
          <section className={kartu} aria-labelledby="ba-ringkasan">
            <h2 id="ba-ringkasan" className="font-display text-[16px] text-text">Biaya {monthLabel(selectedMonth)}</h2>
            <p className="text-[14px] text-text">Total berlabel anak: <strong className="tabular-nums">{formatRupiah(l.totalBerlabel)}</strong></p>
            {!l.adaData && <p className="text-[13px] text-text-2">Belum ada pengeluaran berlabel anak bulan ini.</p>}
          </section>

          {l.anak.map((a) => (
            <section key={a.anakId} className={kartu} aria-labelledby={`ba-${a.anakId}`}>
              <div className="flex items-baseline justify-between gap-3">
                <h2 id={`ba-${a.anakId}`} className="font-display text-[16px] text-text break-words min-w-0">{a.nama}</h2>
                <p className="text-[18px] font-semibold text-text tabular-nums shrink-0">{formatRupiah(a.total)}</p>
              </div>
              <p className="text-[13px]"><Perubahan sekarang={a.total} sebelumnya={a.sebelumnya} persen={a.persenSelisih} /></p>
              <dl className="grid grid-cols-2 gap-3 text-[13px]">
                <div><dt className="text-text-2">Transaksi berlabel</dt><dd className="font-medium text-text tabular-nums">{formatRupiah(a.transaksi)}</dd></div>
                <div><dt className="text-text-2">Biaya vaksin (Bayi)</dt><dd className="font-medium text-text tabular-nums">{formatRupiah(a.vaksin)}</dd></div>
              </dl>
              {a.kategori.length > 0 && (
                <table className="w-full text-[13px] border-collapse">
                  <caption className="sr-only">Rincian kategori untuk {a.nama}</caption>
                  <thead>
                    <tr className="text-left text-text-2 border-b border-border">
                      <th scope="col" className="py-1.5 pr-3 font-medium">Kategori</th>
                      <th scope="col" className="py-1.5 font-medium text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.kategori.map((k) => (
                      <tr key={k.categoryId} className="border-b border-border last:border-0">
                        <th scope="row" className="py-1.5 pr-3 text-left font-medium">{k.nama}</th>
                        <td className="py-1.5 text-right tabular-nums">{formatRupiah(k.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          ))}

          {l.belumDilabeli.jumlah > 0 && (
            <section className={kartu} aria-labelledby="ba-belum">
              <h2 id="ba-belum" className="font-display text-[16px] text-text">Belum dilabeli</h2>
              <p className="text-[14px] text-text">
                {l.belumDilabeli.jumlah} pengeluaran di kategori anak ({formatRupiah(l.belumDilabeli.total)}) belum diberi label anak.{" "}
                <Link to="/keuangan-keluarga/transaksi" className="text-primary-text underline font-medium">Buka Transaksi</Link> untuk melabelinya.
              </p>
            </section>
          )}

          {l.tren.seri.length > 0 && (
            <section className={kartu} aria-labelledby="ba-tren">
              <h2 id="ba-tren" className="font-display text-[16px] text-text">Tren 6 bulan</h2>
              <div className="overflow-x-auto">
                <table className="border-collapse min-w-full text-[13px]">
                  <caption className="sr-only">Biaya per anak per bulan</caption>
                  <thead>
                    <tr className="text-left text-text-2 border-b border-border">
                      <th scope="col" className="py-1.5 pr-3 font-medium">Anak</th>
                      {l.tren.bulan.map((b) => (
                        <th key={b} scope="col" className="py-1.5 pr-3 font-medium text-right whitespace-nowrap">{monthLabel(b)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {l.tren.seri.map((s) => (
                      <tr key={s.anakId} className="border-b border-border last:border-0">
                        <th scope="row" className="py-1.5 pr-3 text-left font-medium whitespace-nowrap">{s.nama}</th>
                        {s.nilai.map((v, i) => (
                          <td key={i} className="py-1.5 pr-3 text-right tabular-nums whitespace-nowrap">{formatRupiah(v)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
