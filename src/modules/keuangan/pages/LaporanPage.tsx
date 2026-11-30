import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, Download, Minus } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatRupiah } from "../../../utils/calc";
import { READING_MAX } from "../../../config/layout";
import { PageHeader } from "../../../components/common/PageHeader";
import { IconButton } from "../../../components/common/IconButton";
import { MonthSelector } from "../components/MonthSelector";
import { useFinance } from "../state/FinanceContext";
import { LedgerEntry, Transaction } from "../types";
import { addMonths, currentMonthKey, monthLabel, monthRange } from "../utils/dates";
import {
  BarisKategori,
  laporanBulanan,
  laporanTahunan,
  ringkasanBulanan,
  SeriKategori,
  TitikTren,
  trenBulanan,
  trenKategori
} from "../utils/laporan";
import { buildLaporanBulananSheets, buildLaporanTahunanSheets, exportLaporanToExcel } from "../utils/export";

const kartu = "bg-surface rounded-card border border-border p-5 space-y-3 shadow-[var(--shadow-card)]";
const TOOLTIP_STYLE = { backgroundColor: "var(--surface)", border: "1px solid var(--border)", borderRadius: "10px", fontSize: "13px", color: "var(--text)" };
const rb = (v: unknown) => formatRupiah(Number(v) || 0);
const sumbuK = (v: number) => (Math.abs(v) >= 1_000_000 ? `${Math.round(v / 100_000) / 10}jt` : `${Math.round(v / 1000)}rb`);

/** Pola seri (bukan hanya warna): garis putus-putus berbeda dan bentuk penanda berbeda untuk tiap seri kategori. */
const POLA_GARIS = ["", "7 3", "2 3", "9 3 2 3", "1 4", "4 2 1 2"];
const BENTUK = ["lingkaran", "kotak", "segitiga", "belah ketupat", "silang", "bintang"] as const;
const WARNA = ["var(--primary)", "var(--accent)", "var(--info)", "var(--warning-text)", "var(--danger-text)", "var(--text-2)"];

function Penanda({ bentuk, x, y, warna, ukuran = 4 }: { bentuk: (typeof BENTUK)[number]; x: number; y: number; warna: string; ukuran?: number }) {
  const s = ukuran;
  switch (bentuk) {
    case "kotak":
      return <rect x={x - s} y={y - s} width={s * 2} height={s * 2} fill={warna} />;
    case "segitiga":
      return <polygon points={`${x},${y - s - 1} ${x + s + 1},${y + s} ${x - s - 1},${y + s}`} fill={warna} />;
    case "belah ketupat":
      return <polygon points={`${x},${y - s - 1} ${x + s + 1},${y} ${x},${y + s + 1} ${x - s - 1},${y}`} fill={warna} />;
    case "silang":
      return <path d={`M${x - s},${y - s} L${x + s},${y + s} M${x - s},${y + s} L${x + s},${y - s}`} stroke={warna} strokeWidth={2} fill="none" />;
    case "bintang":
      return <path d={`M${x},${y - s - 1} L${x},${y + s + 1} M${x - s - 1},${y} L${x + s + 1},${y} M${x - s},${y - s} L${x + s},${y + s} M${x - s},${y + s} L${x + s},${y - s}`} stroke={warna} strokeWidth={1.5} fill="none" />;
    default:
      return <circle cx={x} cy={y} r={s} fill={warna} />;
  }
}

/** Definisi pola isian batang pengeluaran (garis miring), supaya batang berbeda dari pemasukan tanpa mengandalkan warna. */
const DefPola: React.FC = () => (
  <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
    <defs>
      <pattern id="pola-keluar" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="6" height="6" fill="var(--accent)" />
        <line x1="0" y1="0" x2="0" y2="6" stroke="var(--text)" strokeWidth="2" />
      </pattern>
    </defs>
  </svg>
);

const Naik: React.FC<{ persen: number | null; selisih: number }> = ({ persen, selisih }) => {
  if (selisih === 0) return <span className="inline-flex items-center gap-1 text-text-2"><Minus className="w-3.5 h-3.5" aria-hidden="true" />Sama</span>;
  const naik = selisih > 0;
  const Ikon = naik ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-1 ${naik ? "text-danger-text" : "text-primary-text"}`}>
      <Ikon className="w-3.5 h-3.5" aria-hidden="true" />
      {naik ? "Naik" : "Turun"} {persen === null ? "(baru)" : `${Math.abs(persen)}%`}
    </span>
  );
};

const NAMA_STATUS: Record<string, string> = { none: "", ok: "Aman", warning: "Hampir habis", over: "Melewati anggaran" };

const TabelKategori: React.FC<{ baris: BarisKategori[]; bandingkan: boolean; keterangan: string }> = ({ baris, bandingkan, keterangan }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-[13px] border-collapse">
      <caption className="sr-only">{keterangan}</caption>
      <thead>
        <tr className="text-left text-text-2 border-b border-border">
          <th scope="col" className="py-2 pr-3 font-medium">Kategori</th>
          <th scope="col" className="py-2 pr-3 font-medium text-right">Total</th>
          <th scope="col" className="py-2 pr-3 font-medium text-right">Bagian</th>
          {bandingkan && <th scope="col" className="py-2 pr-3 font-medium">Dibanding bulan lalu</th>}
          <th scope="col" className="py-2 font-medium">Anggaran</th>
        </tr>
      </thead>
      <tbody>
        {baris.map((k) => (
          <tr key={k.categoryId} className="border-b border-border last:border-0 align-top">
            <th scope="row" className="py-2.5 pr-3 font-medium text-text text-left break-words">{k.nama}</th>
            <td className="py-2.5 pr-3 text-right whitespace-nowrap tabular-nums">{formatRupiah(k.total)}</td>
            <td className="py-2.5 pr-3 text-right tabular-nums">{k.bagian}%</td>
            {bandingkan && (
              <td className="py-2.5 pr-3 whitespace-nowrap">
                <Naik persen={k.persenSelisih} selisih={k.selisih} />
              </td>
            )}
            <td className="py-2.5 min-w-[150px]">
              {k.anggaran === undefined ? (
                <span className="text-text-3">Tanpa anggaran</span>
              ) : (
                <div className="space-y-1">
                  <div className="text-text tabular-nums">
                    {formatRupiah(k.total)} dari {formatRupiah(k.anggaran)}
                  </div>
                  <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.min(100, Math.round((k.statusAnggaran?.ratio ?? 0) * 100))}
                    aria-label={`Anggaran ${k.nama} terpakai`}
                    className="h-2 rounded-full bg-surface-sunken overflow-hidden border border-border"
                  >
                    <div className={`h-full ${k.statusAnggaran?.state === "over" ? "bg-danger" : k.statusAnggaran?.state === "warning" ? "bg-warning" : "bg-primary"}`} style={{ width: `${Math.min(100, Math.round((k.statusAnggaran?.ratio ?? 0) * 100))}%` }} />
                  </div>
                  <div className="text-[12px] text-text-2">
                    {Math.round((k.statusAnggaran?.ratio ?? 0) * 100)}% · {NAMA_STATUS[k.statusAnggaran?.state ?? "none"]}
                    {k.statusAnggaran && k.statusAnggaran.remaining < 0 && ` (lebih ${formatRupiah(-k.statusAnggaran.remaining)})`}
                  </div>
                </div>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const GrafikBatang: React.FC<{ data: TitikTren[]; judul: string }> = ({ data, judul }) => {
  const label = `${judul}. ${data.map((d) => `${d.label}: masuk ${formatRupiah(d.masuk)}, keluar ${formatRupiah(d.keluar)}`).join("; ")}.`;
  return (
    <div className="space-y-2">
      <DefPola />
      <div className="h-64 w-full" role="img" aria-label={label}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: "var(--text-2)", fontSize: 12 }} interval={0} />
            <YAxis tick={{ fill: "var(--text-2)", fontSize: 12 }} tickFormatter={sumbuK} width={44} />
            <Tooltip formatter={(v: unknown, n: unknown) => [rb(v), n === "masuk" ? "Pemasukan" : "Pengeluaran"]} contentStyle={TOOLTIP_STYLE} />
            <Legend content={() => null} />
            <Bar dataKey="masuk" name="masuk" fill="var(--primary)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            <Bar dataKey="keluar" name="keluar" fill="url(#pola-keluar)" stroke="var(--text)" strokeWidth={1} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="flex flex-wrap gap-4 text-[12px] text-text" aria-label="Keterangan grafik">
        <li className="inline-flex items-center gap-1.5">
          <span className="inline-block w-4 h-3 rounded-sm bg-primary" aria-hidden="true" /> Pemasukan (batang polos)
        </li>
        <li className="inline-flex items-center gap-1.5">
          <svg width="16" height="12" aria-hidden="true"><rect width="16" height="12" fill="url(#pola-keluar)" stroke="var(--text)" /></svg> Pengeluaran (batang bergaris)
        </li>
      </ul>
      <details className="text-[13px]">
        <summary className="cursor-pointer text-primary-text font-medium min-h-[44px] inline-flex items-center">Lihat sebagai tabel</summary>
        <div className="overflow-x-auto mt-1">
          <table className="w-full border-collapse">
            <caption className="sr-only">{judul}</caption>
            <thead>
              <tr className="text-left text-text-2 border-b border-border">
                <th scope="col" className="py-1.5 pr-3 font-medium">Bulan</th>
                <th scope="col" className="py-1.5 pr-3 font-medium text-right">Masuk</th>
                <th scope="col" className="py-1.5 pr-3 font-medium text-right">Keluar</th>
                <th scope="col" className="py-1.5 font-medium text-right">Selisih</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.bulan} className="border-b border-border last:border-0">
                  <th scope="row" className="py-1.5 pr-3 text-left font-medium">{monthLabel(d.bulan)}</th>
                  <td className="py-1.5 pr-3 text-right tabular-nums">{formatRupiah(d.masuk)}</td>
                  <td className="py-1.5 pr-3 text-right tabular-nums">{formatRupiah(d.keluar)}</td>
                  <td className="py-1.5 text-right tabular-nums">{d.selisih < 0 ? "-" : ""}{formatRupiah(Math.abs(d.selisih))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
};

const GrafikKategori: React.FC<{ bulan: string[]; seri: SeriKategori[] }> = ({ bulan, seri }) => {
  const data = bulan.map((b, i) => {
    const baris: Record<string, string | number> = { bulan: b, label: monthLabel(b).split(" ")[0].slice(0, 3) };
    seri.forEach((s) => (baris[s.id] = s.nilai[i]));
    return baris;
  });
  const label = `Tren pengeluaran per kategori. ${seri.map((s) => `${s.nama}: ${s.nilai.map((v, i) => `${monthLabel(bulan[i])} ${formatRupiah(v)}`).join(", ")}`).join(". ")}.`;
  return (
    <div className="space-y-2">
      <div className="h-64 w-full" role="img" aria-label={label}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 10, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: "var(--text-2)", fontSize: 12 }} interval={0} />
            <YAxis tick={{ fill: "var(--text-2)", fontSize: 12 }} tickFormatter={sumbuK} width={44} />
            <Tooltip formatter={(v: unknown, n: unknown) => [rb(v), seri.find((s) => s.id === n)?.nama ?? String(n)]} contentStyle={TOOLTIP_STYLE} />
            {seri.map((s, i) => (
              <Line
                key={s.id}
                type="monotone"
                dataKey={s.id}
                stroke={WARNA[i % WARNA.length]}
                strokeWidth={2}
                strokeDasharray={POLA_GARIS[i % POLA_GARIS.length]}
                isAnimationActive={false}
                dot={(p: { cx?: number; cy?: number; index?: number }) =>
                  p.cx === undefined || p.cy === undefined ? <g key={p.index} /> : <Penanda key={`${s.id}-${p.index}`} bentuk={BENTUK[i % BENTUK.length]} x={p.cx} y={p.cy} warna={WARNA[i % WARNA.length]} />
                }
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-[12px] text-text" aria-label="Keterangan seri">
        {seri.map((s, i) => (
          <li key={s.id} className="inline-flex items-center gap-2">
            <svg width="40" height="12" aria-hidden="true">
              <line x1="0" y1="6" x2="40" y2="6" stroke={WARNA[i % WARNA.length]} strokeWidth="2" strokeDasharray={POLA_GARIS[i % POLA_GARIS.length]} />
              <Penanda bentuk={BENTUK[i % BENTUK.length]} x={20} y={6} warna={WARNA[i % WARNA.length]} ukuran={3.5} />
            </svg>
            <span>
              {s.nama} <span className="text-text-2">({BENTUK[i % BENTUK.length]})</span>
            </span>
          </li>
        ))}
      </ul>
      <details className="text-[13px]">
        <summary className="cursor-pointer text-primary-text font-medium min-h-[44px] inline-flex items-center">Lihat sebagai tabel</summary>
        <div className="overflow-x-auto mt-1">
          <table className="border-collapse min-w-full">
            <caption className="sr-only">Pengeluaran per kategori per bulan</caption>
            <thead>
              <tr className="text-left text-text-2 border-b border-border">
                <th scope="col" className="py-1.5 pr-3 font-medium">Kategori</th>
                {bulan.map((b) => (
                  <th key={b} scope="col" className="py-1.5 pr-3 font-medium text-right whitespace-nowrap">{monthLabel(b)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {seri.map((s) => (
                <tr key={s.id} className="border-b border-border last:border-0">
                  <th scope="row" className="py-1.5 pr-3 text-left font-medium whitespace-nowrap">{s.nama}</th>
                  {s.nilai.map((v, i) => (
                    <td key={i} className="py-1.5 pr-3 text-right tabular-nums whitespace-nowrap">{formatRupiah(v)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
};

type Mode = "bulanan" | "tahunan";

/**
 * Laporan dan tren (K6). Bulanan: ringkasan, kategori dengan perbandingan bulan lalu dan anggaran, tren 12 bulan, tren per kategori.
 * Tahunan: total tahun, per bulan, per kategori terhadap anggaran, tren per kategori. Grafik beralternatif teks (kalimat ringkas, label, tabel),
 * dan seri dibedakan lewat pola dan bentuk penanda, bukan hanya warna.
 */
export const LaporanPage: React.FC = () => {
  const { selectedMonth, setSelectedMonth, config, laporanSumber, loading } = useFinance();
  const sekarang = currentMonthKey();
  const [mode, setMode] = useState<Mode>("bulanan");
  const [tahun, setTahun] = useState(() => Number(selectedMonth.slice(0, 4)));
  const [txs, setTxs] = useState<Transaction[] | null>(null);
  const [galat, setGalat] = useState(false);

  const rentang = useMemo(
    () => (mode === "bulanan" ? { from: monthRange(addMonths(selectedMonth, -11)).from, to: monthRange(selectedMonth).to } : { from: `${String(tahun).padStart(4, "0")}-01-01`, to: `${String(tahun).padStart(4, "0")}-12-31` }),
    [mode, selectedMonth, tahun]
  );

  useEffect(() => {
    setTxs(null);
    setGalat(false);
    return laporanSumber.berlangganan(rentang, setTxs, () => setGalat(true));
  }, [rentang.from, rentang.to, laporanSumber.berlangganan]); // eslint-disable-line react-hooks/exhaustive-deps

  const entries: LedgerEntry[] = useMemo(() => (txs ? laporanSumber.gabungVaksin(txs, rentang) : []), [txs, laporanSumber, rentang]);

  const bulanan = useMemo(() => (mode === "bulanan" ? laporanBulanan(entries, config, selectedMonth) : null), [mode, entries, config, selectedMonth]);
  const trenBln = useMemo(() => (mode === "bulanan" ? trenBulanan(entries, selectedMonth, 12) : []), [mode, entries, selectedMonth]);
  const tahunanL = useMemo(() => (mode === "tahunan" ? laporanTahunan(entries, config, tahun, sekarang) : null), [mode, entries, config, tahun, sekarang]);
  const akhirTrenKat = mode === "bulanan" ? selectedMonth : tahun < Number(sekarang.slice(0, 4)) ? `${tahun}-12` : tahun === Number(sekarang.slice(0, 4)) ? sekarang : `${tahun}-01`;
  const jumlahTrenKat = mode === "bulanan" ? 12 : Math.max(1, tahunanL?.bulanBerjalan ?? 1);
  const trenKat = useMemo(() => trenKategori(entries, config, akhirTrenKat, jumlahTrenKat, 5), [entries, config, akhirTrenKat, jumlahTrenKat]);

  const kalimat = bulanan ? ringkasanBulanan(bulanan, formatRupiah) : [];
  const siap = txs !== null && !galat && !loading;
  const kosong = bulanan ? !bulanan.adaTransaksi : tahunanL ? !tahunanL.adaTransaksi : true;

  const ekspor = () => {
    if (bulanan) exportLaporanToExcel(buildLaporanBulananSheets(bulanan, trenBln, trenKat), `laporan-keuangan-${selectedMonth}.xlsx`);
    else if (tahunanL) exportLaporanToExcel(buildLaporanTahunanSheets(tahunanL, trenKat), `laporan-keuangan-${tahun}.xlsx`);
  };

  const tombolMode = (m: Mode, teks: string) => (
    <button
      type="button"
      role="radio"
      aria-checked={mode === m}
      onClick={() => setMode(m)}
      className={`px-4 min-h-[44px] rounded-full text-[13px] font-medium border cursor-pointer transition ${mode === m ? "bg-primary text-primary-fg border-primary" : "bg-surface text-text border-border-strong hover:bg-surface-sunken"}`}
    >
      {teks}
    </button>
  );

  return (
    <div className={`space-y-4 animate-fadeIn w-full ${READING_MAX}`}>
      <PageHeader
        title="Laporan"
        subtitle={mode === "bulanan" ? "Bulanan, tren, dan anggaran" : "Setahun penuh"}
        action={
          <button
            type="button"
            onClick={ekspor}
            disabled={!siap || kosong}
            className="px-4 min-h-[44px] rounded-full border border-border-strong bg-surface text-text text-[13px] font-medium inline-flex items-center gap-1.5 hover:bg-surface-sunken transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Ekspor Excel</span>
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div role="radiogroup" aria-label="Jenis laporan" className="flex gap-2">
          {tombolMode("bulanan", "Bulanan")}
          {tombolMode("tahunan", "Tahunan")}
        </div>
        {mode === "bulanan" ? (
          <MonthSelector selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} />
        ) : (
          <div className="flex items-center gap-1 bg-surface-sunken p-1 rounded-card border border-border shrink-0">
            <IconButton label="Tahun sebelumnya" onClick={() => setTahun((t) => t - 1)}>
              <ChevronLeft className="w-4 h-4" />
            </IconButton>
            <span className="text-[14px] font-medium text-text px-2 min-w-[80px] text-center select-none">{tahun}</span>
            <IconButton label="Tahun berikutnya" onClick={() => setTahun((t) => t + 1)} disabled={tahun >= Number(sekarang.slice(0, 4))}>
              <ChevronRight className="w-4 h-4" />
            </IconButton>
          </div>
        )}
      </div>

      {galat ? (
        <p role="alert" className={`${kartu} text-[14px] text-danger-text`}>Laporan belum bisa dimuat. Coba lagi nanti.</p>
      ) : !siap ? (
        <p role="status" className={`${kartu} text-[14px] text-text-2`}>Memuat laporan…</p>
      ) : kosong ? (
        <p role="status" className={`${kartu} text-[14px] text-text-2`}>
          Belum ada transaksi {mode === "bulanan" ? `di ${monthLabel(selectedMonth)}` : `di ${tahun}`}. Catat transaksi dulu, atau{" "}
          <Link to="/keuangan-keluarga/transaksi" className="text-primary-text underline font-medium">lihat Transaksi</Link>.
        </p>
      ) : (
        <>
          {bulanan && (
            <section className={kartu} aria-labelledby="lap-ringkasan">
              <h2 id="lap-ringkasan" className="font-display text-[16px] text-text">Ringkasan {monthLabel(bulanan.bulan)}</h2>
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div><dt className="text-[12px] text-text-2">Pemasukan</dt><dd className="text-[18px] font-semibold text-text tabular-nums">{formatRupiah(bulanan.masuk)}</dd></div>
                <div><dt className="text-[12px] text-text-2">Pengeluaran</dt><dd className="text-[18px] font-semibold text-text tabular-nums">{formatRupiah(bulanan.keluar)}</dd></div>
                <div><dt className="text-[12px] text-text-2">Selisih</dt><dd className="text-[18px] font-semibold text-text tabular-nums">{bulanan.selisih < 0 ? "-" : ""}{formatRupiah(Math.abs(bulanan.selisih))}</dd></div>
              </dl>
              <ul className="space-y-1 text-[14px] text-text list-disc pl-5">
                {kalimat.slice(1).map((k, i) => (
                  <li key={i}>{k}</li>
                ))}
              </ul>
              {bulanan.totalAnggaran > 0 && (
                <p className="text-[14px] text-text">
                  Anggaran: terpakai {formatRupiah(bulanan.terpakaiAnggaran)} dari {formatRupiah(bulanan.totalAnggaran)} pada kategori beranggaran.
                </p>
              )}
            </section>
          )}

          {tahunanL && (
            <section className={kartu} aria-labelledby="lap-ringkasan">
              <h2 id="lap-ringkasan" className="font-display text-[16px] text-text">Ringkasan {tahunanL.tahun}</h2>
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div><dt className="text-[12px] text-text-2">Pemasukan</dt><dd className="text-[18px] font-semibold text-text tabular-nums">{formatRupiah(tahunanL.masuk)}</dd></div>
                <div><dt className="text-[12px] text-text-2">Pengeluaran</dt><dd className="text-[18px] font-semibold text-text tabular-nums">{formatRupiah(tahunanL.keluar)}</dd></div>
                <div><dt className="text-[12px] text-text-2">Selisih</dt><dd className="text-[18px] font-semibold text-text tabular-nums">{tahunanL.selisih < 0 ? "-" : ""}{formatRupiah(Math.abs(tahunanL.selisih))}</dd></div>
              </dl>
              <ul className="space-y-1 text-[14px] text-text list-disc pl-5">
                <li>Rata-rata pengeluaran {formatRupiah(tahunanL.rataKeluar)} per bulan ({tahunanL.bulanBerjalan} bulan).</li>
                {tahunanL.bulanKeluarTerbesar && <li>Bulan paling boros: {monthLabel(tahunanL.bulanKeluarTerbesar.bulan)}, {formatRupiah(tahunanL.bulanKeluarTerbesar.keluar)}.</li>}
                {tahunanL.totalAnggaran > 0 && <li>Anggaran: terpakai {formatRupiah(tahunanL.terpakaiAnggaran)} dari {formatRupiah(tahunanL.totalAnggaran)} (anggaran bulanan × {tahunanL.bulanBerjalan} bulan).</li>}
              </ul>
            </section>
          )}

          <section className={kartu} aria-labelledby="lap-tren">
            <h2 id="lap-tren" className="font-display text-[16px] text-text">{mode === "bulanan" ? "Tren 12 bulan" : `Per bulan ${tahun}`}</h2>
            <GrafikBatang data={mode === "bulanan" ? trenBln : tahunanL!.bulan} judul={mode === "bulanan" ? "Pemasukan dan pengeluaran 12 bulan terakhir" : `Pemasukan dan pengeluaran per bulan ${tahun}`} />
          </section>

          {trenKat.seri.length > 0 && trenKat.bulan.length > 1 && (
            <section className={kartu} aria-labelledby="lap-kategori">
              <h2 id="lap-kategori" className="font-display text-[16px] text-text">Tren pengeluaran per kategori</h2>
              <p className="text-[13px] text-text-2">
                {trenKat.seri.filter((s) => s.id !== "lainnya-gabungan").length} kategori terbesar{trenKat.seri.some((s) => s.id === "lainnya-gabungan") ? ", sisanya digabung di Lainnya" : ""}.
              </p>
              <GrafikKategori bulan={trenKat.bulan} seri={trenKat.seri} />
            </section>
          )}

          <section className={kartu} aria-labelledby="lap-tabel">
            <h2 id="lap-tabel" className="font-display text-[16px] text-text">{mode === "bulanan" ? "Kategori, bulan lalu, dan anggaran" : "Kategori dan anggaran"}</h2>
            {(bulanan ?? tahunanL)!.kategori.length === 0 ? (
              <p className="text-[13px] text-text-2">Belum ada pengeluaran.</p>
            ) : (
              <TabelKategori baris={(bulanan ?? tahunanL)!.kategori} bandingkan={mode === "bulanan"} keterangan="Pengeluaran per kategori dengan anggaran" />
            )}
          </section>
        </>
      )}
    </div>
  );
};
