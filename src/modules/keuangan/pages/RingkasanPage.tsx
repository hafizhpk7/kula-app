import React from "react";
import { Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  CartesianGrid
} from "recharts";
import {
  FileBarChart,
  ShieldAlert,
  Info,
  Plus,
  ArrowRight,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  AlertTriangle,
  ChevronRight,
  Inbox,
  TrendingUp,
  TrendingDown
} from "lucide-react";
import { gayaKategori, KELAS_GELEMBUNG, WARNA_URUTAN } from "../utils/kategoriGaya";
import { FEATURES } from "../../../config/features";
import { formatRupiah } from "../../../utils/calc";
import { MODULE_REGISTRY } from "../../registry";
import { formatPersen } from "../utils/persen";
import { MonthSelector } from "../components/MonthSelector";
import { TagihanMingguIni } from "../components/TagihanMingguIni";
import { useCatatTransaksi } from "../components/FinanceLayout";
import { useFinance } from "../state/FinanceContext";
import { resolveCategoryName } from "../utils/categories";
import {
  buildTrend,
  monthOverMonthDelta,
  summarizeBudgets,
  summarizeMonth
} from "../utils/calculations";
import { addMonths, formatDayHeader, monthKeyOf } from "../utils/dates";
import { PageHeader } from "../../../components/common/PageHeader";
import { TurKeuangan } from "../../tur/TurKeuangan";
import { Lipat } from "../../../components/common/Lipat";
import { EmptyState } from "../../../components/common/EmptyState";
import { useLayarLebar } from "../../../hooks/useMediaQuery";

const TOOLTIP_STYLE = {
  backgroundColor: "var(--surface)",
  borderColor: "var(--border)",
  color: "var(--text)",
  borderRadius: "12px",
  fontSize: "12px"
};

const kartu = "bg-surface rounded-card border border-border p-5 shadow-[var(--shadow-card)]";

export const RingkasanPage: React.FC = () => {
  const {
    selectedMonth,
    setSelectedMonth,
    config,
    loading,
    error,
    entries,
    pendingClaims,
    skippedVaccineWithoutDate,
    draf
  } = useFinance();
  const bukaCatat = useCatatTransaksi();
  const lebar = useLayarLebar();

  const bayiModule = MODULE_REGISTRY.find((m) => m.id === "bayi");
  const bayiBiayaPath = bayiModule ? `${bayiModule.basePath.replace(/\/beranda$/, "")}/biaya` : "/bayi/biaya";

  const summary = summarizeMonth(entries, selectedMonth);
  const prevSummary = summarizeMonth(entries, addMonths(selectedMonth, -1));
  const expDelta = monthOverMonthDelta(summary.expense, prevSummary.expense);

  const budgetSummary = summarizeBudgets(summary.expenseByCategory, config.budgets || {}, []);
  const adaAnggaran = budgetSummary.rows.length > 0 && budgetSummary.totalBudget > 0;
  const sisa = budgetSummary.totalBudget - budgetSummary.totalSpentOnBudgeted;
  // Pengeluaran di kategori yang tidak punya batas: tidak ikut "sisa anggaran", jadi disebut terpisah.
  const tanpaBatas = Math.max(0, summary.expense - budgetSummary.totalSpentOnBudgeted);
  const persenTerpakai = adaAnggaran
    ? Math.round((budgetSummary.totalSpentOnBudgeted / budgetSummary.totalBudget) * 100)
    : 0;

  // 3 anggaran paling mendekati / melewati batas
  const anggaranTeratas = [...budgetSummary.rows]
    .sort((a, b) => b.spent / b.budget - a.spent / a.budget)
    .slice(0, 3);

  const trendData = buildTrend(entries, selectedMonth, 6);

  // 5 kategori terbesar + sisanya digabung; persen dihitung dari total keluar bulan ini.
  const rincianKategori = React.useMemo(() => {
    const total = summary.expense;
    if (summary.expenseByCategory.length === 0 || total <= 0) return [];
    const top = summary.expenseByCategory.slice(0, 5).map((item) => ({
      id: item.categoryId,
      name: resolveCategoryName(config, item.categoryId),
      total: item.total,
      persen: (item.total / total) * 100
    }));
    const sisaKat = summary.expenseByCategory.slice(5);
    if (sisaKat.length > 0) {
      const jumlah = sisaKat.reduce((s, i) => s + i.total, 0);
      top.push({ id: "_lain", name: "Kategori lain", total: jumlah, persen: (jumlah / total) * 100 });
    }
    return top;
  }, [summary.expenseByCategory, summary.expense, config]);

  const recentEntries = React.useMemo(() => {
    const monthList = entries.filter((e) => monthKeyOf(e.date) === selectedMonth);
    monthList.sort((a, b) => (a.date !== b.date ? b.date.localeCompare(a.date) : b.createdAt.localeCompare(a.createdAt)));
    return monthList.slice(0, 5);
  }, [entries, selectedMonth]);

  const header = (
    <PageHeader
      title="Ringkasan"
      subtitle={<MonthSelector selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} />}
      action={
        FEATURES.laporanKeuangan ? (
          <Link
            to="/keuangan-keluarga/laporan"
            className="px-4 min-h-[44px] rounded-full border border-border-strong bg-surface text-text text-[13px] font-medium inline-flex items-center gap-1.5 hover:bg-surface-sunken transition"
          >
            <FileBarChart className="w-4 h-4" aria-hidden="true" />
            <span>Laporan</span>
          </Link>
        ) : undefined
      }
    />
  );

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-10 bg-surface-sunken rounded-control w-48" />
        <div className="h-36 bg-surface-sunken rounded-card" />
        <div className="h-32 bg-surface-sunken rounded-card" />
        <div className="h-40 bg-surface-sunken rounded-card" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        {header}
        <div className={`${kartu} text-center space-y-3`}>
          <p className="text-[14px] text-danger-text font-medium">Gagal memuat data keuangan.</p>
          <button
            type="button"
            onClick={() => setSelectedMonth(selectedMonth)}
            className="px-4 py-2 rounded-full bg-primary text-primary-fg text-[13px] font-medium transition cursor-pointer inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Coba lagi</span>
          </button>
        </div>
      </div>
    );
  }

  const isMonthEmpty = summary.count === 0;

  /* ── Blok 1: hero — sisa anggaran (atau total keluar kalau belum ada anggaran) ── */
  const warnaBar = persenTerpakai > 100 ? "bg-danger" : persenTerpakai >= 80 ? "bg-warning" : "bg-primary";
  const blokSisa = (
    <section
      className="relative overflow-hidden rounded-card border border-border bg-mod-uang-tint p-5 shadow-[var(--shadow-card)] space-y-4"
      aria-labelledby="blok-sisa"
    >
      {/* hiasan: dua lingkaran koin di sudut, tidak membawa informasi */}
      <span aria-hidden="true" className="pointer-events-none absolute -top-10 -right-8 w-36 h-36 rounded-full bg-mod-uang/40" />
      <span aria-hidden="true" className="pointer-events-none absolute top-14 -right-14 w-28 h-28 rounded-full bg-mod-uang/25" />

      <div className="relative space-y-2">
        <p id="blok-sisa" className="text-[12px] font-semibold text-text-2 uppercase tracking-wider">
          {adaAnggaran ? "Sisa anggaran kategori" : "Keluar bulan ini"}
        </p>
        {adaAnggaran ? (
          <p className={`font-display text-[34px] leading-none font-tabular ${sisa < 0 ? "text-danger-text" : "text-text"}`}>
            {sisa < 0 && <AlertTriangle className="inline w-6 h-6 mr-1.5 -mt-1" aria-hidden="true" />}
            {sisa < 0 ? `Lewat ${formatRupiah(-sisa)}` : formatRupiah(sisa)}
          </p>
        ) : (
          <p className="font-display text-[34px] leading-none font-tabular text-text">{formatRupiah(summary.expense)}</p>
        )}
        {expDelta !== null && expDelta !== 0 && (
          <p
            className={`inline-flex items-center gap-1 rounded-full bg-surface/80 border border-border px-2.5 py-1 text-[12px] font-medium ${
              expDelta > 0 ? "text-accent-text" : "text-primary-text"
            }`}
          >
            {expDelta > 0 ? (
              <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {expDelta > 0 ? "Naik" : "Turun"} {formatPersen(Math.abs(expDelta))} dari bulan lalu
            </span>
          </p>
        )}
      </div>

      {adaAnggaran && (
        <div className="relative space-y-1">
          <div
            className="w-full h-3 bg-surface/70 border border-field rounded-full overflow-hidden"
            role="progressbar"
            aria-valuenow={persenTerpakai}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Anggaran terpakai"
          >
            <div className={`h-full rounded-full ${warnaBar}`} style={{ width: `${Math.min(100, persenTerpakai)}%` }} />
          </div>
          <p className="text-[12.5px] text-text-2 font-tabular">
            Terpakai {formatPersen(persenTerpakai)} dari {formatRupiah(budgetSummary.totalBudget)}
          </p>
          {tanpaBatas > 0 && (
            <Link
              to="/keuangan-keluarga/anggaran"
              className="inline-flex items-center gap-1 min-h-[44px] text-[12.5px] text-text-2 hover:text-text font-tabular"
            >
              <span>Belum termasuk {formatRupiah(tanpaBatas)} di kategori tanpa anggaran</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </Link>
          )}
        </div>
      )}

      {/* Masuk / Keluar / Selisih */}
      <div className="relative grid grid-cols-2 gap-2.5">
        <div className="rounded-control bg-surface border border-border p-3 space-y-1.5 min-w-0">
          <span className="flex items-center gap-2 text-[12.5px] text-text-2">
            <span className="w-6 h-6 rounded-full bg-primary-tint text-primary-text flex items-center justify-center shrink-0">
              <ArrowDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            Masuk
          </span>
          <p className="text-[15px] font-bold font-tabular text-primary-text break-words">{summary.income > 0 ? "+" : ""}{formatRupiah(summary.income)}</p>
        </div>
        <div className="rounded-control bg-surface border border-border p-3 space-y-1.5 min-w-0">
          <span className="flex items-center gap-2 text-[12.5px] text-text-2">
            <span className="w-6 h-6 rounded-full bg-accent-tint text-accent-text flex items-center justify-center shrink-0">
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            Keluar
          </span>
          <p className="text-[15px] font-bold font-tabular text-text break-words">{summary.expense > 0 ? "−" : ""}{formatRupiah(summary.expense)}</p>
        </div>
      </div>
      <div className="relative flex items-center justify-between gap-3 text-[13px]">
        <span className="text-text-2">Selisih bulan ini</span>
        <strong className={`font-tabular font-bold ${summary.net < 0 ? "text-danger-text" : "text-primary-text"}`}>
          {summary.net < 0 ? "−" : summary.net > 0 ? "+" : ""}
          {formatRupiah(Math.abs(summary.net))}
        </strong>
      </div>

      {!adaAnggaran && (
        <Link
          to="/keuangan-keluarga/anggaran"
          className="relative inline-flex items-center gap-1 min-h-[44px] text-[13px] font-semibold text-text hover:underline"
        >
          Atur anggaran <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      )}
    </section>
  );

  /* ── Blok 2: anggaran teratas ── */
  const blokAnggaran = adaAnggaran ? (
    <section className={`${kartu} space-y-3`} aria-labelledby="blok-anggaran">
      <h2 id="blok-anggaran" className="font-display text-[16px] text-text">
        Anggaran
      </h2>
      <ul className="space-y-3">
        {anggaranTeratas.map((row) => {
          const persen = Math.round((row.spent / row.budget) * 100);
          const lewat = row.status.state === "over";
          const hampir = row.status.state === "warning";
          return (
            <li key={row.categoryId} className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[13.5px]">
                <span className="flex items-center gap-2 text-text font-medium min-w-0 break-words">
                  <span
                    aria-hidden="true"
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${KELAS_GELEMBUNG[gayaKategori(row.categoryId).warna]}`}
                  >
                    {React.createElement(gayaKategori(row.categoryId).ikon, { className: "w-3.5 h-3.5", strokeWidth: 2.2 })}
                  </span>
                  {(lewat || hampir) && (
                    <AlertTriangle className={`w-4 h-4 shrink-0 ${lewat ? "text-danger-text" : "text-warning-text"}`} aria-hidden="true" />
                  )}
                  {resolveCategoryName(config, row.categoryId)}
                </span>
                <span className="font-tabular text-text-2 shrink-0">
                  {formatPersen(persen)}{lewat ? " · lewat batas" : hampir ? " · hampir habis" : ""}
                </span>
              </div>
              <div
                className="w-full h-2.5 bg-track border border-field rounded-full overflow-hidden"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.min(100, persen)}
                aria-label={`Anggaran ${resolveCategoryName(config, row.categoryId)} terpakai`}
              >
                <div
                  className={`h-full rounded-full ${lewat ? "bg-danger" : hampir ? "bg-warning" : "bg-primary"}`}
                  style={{ width: `${Math.min(100, persen)}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
      <Link
        to="/keuangan-keluarga/anggaran"
        className="inline-flex items-center gap-1 min-h-[44px] text-[13px] font-medium text-primary-text hover:underline"
      >
        Lihat semua anggaran <ChevronRight className="w-4 h-4" />
      </Link>
    </section>
  ) : null;

  /* ── Blok 3: transaksi terbaru ── */
  const blokTerbaru = (
    <section className={`${kartu} space-y-2`} aria-labelledby="blok-terbaru">
      <div className="flex items-center justify-between">
        <h2 id="blok-terbaru" className="font-display text-[16px] text-text">
          Terbaru
        </h2>
        <Link
          to="/keuangan-keluarga/transaksi"
          className="min-h-[44px] text-[13px] font-medium text-primary-text hover:underline flex items-center gap-1"
        >
          <span>Lihat semua</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
      <ul className="divide-y divide-border -mx-2">
        {recentEntries.map((entry) => {
          const isIncome = entry.type === "income";
          const gaya = gayaKategori(entry.categoryId);
          const Ikon = gaya.ikon;
          const isi = (
            <>
              <span
                aria-hidden="true"
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${KELAS_GELEMBUNG[gaya.warna]}`}
              >
                <Ikon className="w-[18px] h-[18px]" strokeWidth={2.2} />
              </span>
              <span className="min-w-0 flex-1 space-y-0.5">
                <span className="flex items-center gap-2 flex-wrap">
                  <span className="text-[14px] font-medium text-text truncate">
                    {resolveCategoryName(config, entry.categoryId)}
                  </span>
                  {entry.source === "vaccine" && (
                    <span className="text-[12px] px-2 py-0.5 rounded-full bg-info-tint text-info font-medium border border-info/20">
                      Dari jadwal vaksin
                    </span>
                  )}
                </span>
                <span className="block text-[12px] text-text-2 truncate">
                  {entry.note ? `${entry.note} · ${formatDayHeader(entry.date)}` : formatDayHeader(entry.date)}
                </span>
              </span>
              <span className={`text-[14px] font-bold font-tabular shrink-0 ${isIncome ? "text-primary-text" : "text-text"}`}>
                {isIncome ? "+" : "−"}
                {formatRupiah(entry.amount)}
              </span>
            </>
          );
          return (
            <li key={entry.id}>
              {entry.readOnly ? (
                <div className="py-3 px-2 flex items-center gap-3">{isi}</div>
              ) : (
                <button
                  type="button"
                  onClick={() => bukaCatat(entry)}
                  className="w-full text-left py-3 px-2 flex items-center gap-3 rounded-chip hover:bg-surface-sunken/60 transition cursor-pointer"
                >
                  {isi}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );

  // Teks alternatif grafik: pembaca layar mendapat angkanya, bukan gambar kosong
  const labelGrafikTren = `Pemasukan dan pengeluaran ${trendData.length} bulan terakhir. ${trendData
    .map((d) => `${d.label}: masuk ${formatRupiah(d.income)}, keluar ${formatRupiah(d.expense)}`)
    .join("; ")}.`;

  /* ── Blok 4: ke mana uangnya (bar bertumpuk + daftar kategori teratas) ── */
  // Warna bar menurut urutan (bukan kategori) supaya tiap segmen unik; "Kategori lain" selalu abu-abu.
  const warnaKategori = (id: string, i: number) => (id === "_lain" ? "var(--text-3)" : WARNA_URUTAN[i % WARNA_URUTAN.length]);
  const grafikKategori = (
    <section className={`${kartu} space-y-4`} aria-labelledby="blok-kategori">
      <div className="space-y-0.5">
        <h2 id="blok-kategori" className="font-display text-[16px] text-text">
          Ke mana uangnya
        </h2>
        <p className="text-[12.5px] text-text-2">Pengeluaran bulan ini per kategori</p>
      </div>
      {rincianKategori.length === 0 ? (
        <p className="text-[13px] text-text-3 py-6 text-center">Belum ada pengeluaran di bulan ini.</p>
      ) : (
        <>
          <div className="flex h-3.5 w-full gap-[3px]" aria-hidden="true">
            {rincianKategori.map((k, i) => (
              <span
                key={k.id}
                className="h-full rounded-full min-w-[6px]"
                style={{ flexGrow: k.total, flexBasis: 0, background: warnaKategori(k.id, i) }}
              />
            ))}
          </div>
          <ul className="space-y-3">
            {rincianKategori.map((k, i) => {
              const gaya = k.id === "_lain" ? null : gayaKategori(k.id);
              const Ikon = gaya?.ikon;
              return (
                <li key={k.id} className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      gaya ? KELAS_GELEMBUNG[gaya.warna] : "bg-surface-sunken text-text-2"
                    }`}
                  >
                    {Ikon ? <Ikon className="w-4 h-4" strokeWidth={2.2} /> : <span className="text-[13px] font-bold">…</span>}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px] font-medium text-text truncate">{k.name}</span>
                    <span className="flex items-center gap-1.5 text-[12px] text-text-2 font-tabular">
                      <span aria-hidden="true" className="w-2 h-2 rounded-full shrink-0" style={{ background: warnaKategori(k.id, i) }} />
                      {formatPersen(Math.round(k.persen))} dari total
                    </span>
                  </span>
                  <span className="text-[13.5px] font-bold font-tabular text-text shrink-0">{formatRupiah(k.total)}</span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );

  /* ── Grafik tren (terlipat di HP) ── */
  const grafikTren = (
    <Lipat title="Tren 6 bulan" summary="Pemasukan dan pengeluaran" forceOpen={lebar}>
      <div className="h-64 w-full" role="img" aria-label={labelGrafikTren}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={trendData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: "var(--text-2)", fontSize: 12 }} />
            <YAxis tick={{ fill: "var(--text-2)", fontSize: 12 }} tickFormatter={(val) => `${val / 1000}k`} />
            <Tooltip
              formatter={(val: any, name: any) => [formatRupiah(Number(val) || 0), name === "income" ? "Pemasukan" : "Pengeluaran"]}
              contentStyle={TOOLTIP_STYLE}
            />
            <Legend
              formatter={(val) => (
                <span style={{ color: "var(--text)", fontSize: "12px" }}>{val === "income" ? "Pemasukan" : "Pengeluaran"}</span>
              )}
            />
            <Bar dataKey="income" fill="var(--primary)" name="income" radius={[6, 6, 0, 0]} />
            <Bar
              dataKey="expense"
              fill="var(--accent)"
              stroke="var(--text)"
              strokeWidth={1.5}
              name="expense"
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Lipat>
  );

  return (
    <div className="space-y-4">
      {header}
      <TurKeuangan />

      {config.includeVaccineCosts && pendingClaims.count > 0 && (
        <div className="p-3.5 bg-info-tint/60 border border-info/30 rounded-card flex items-center justify-between gap-3 text-text">
          <span className="flex items-center gap-2 text-[13px] font-medium min-w-0">
            <ShieldAlert className="w-5 h-5 text-info shrink-0" />
            <span>
              Klaim asuransi belum cair: {pendingClaims.count} klaim · {formatRupiah(pendingClaims.total)}
            </span>
          </span>
          <Link to={bayiBiayaPath} className="text-[12px] font-medium text-info hover:underline inline-flex items-center gap-1 shrink-0">
            <span>Lihat di Biaya vaksin</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {FEATURES.drafTransaksi && draf.length > 0 && (
        <Link
          to="/keuangan-keluarga/perlu-dicek"
          className="p-3.5 bg-warning-tint/60 border border-warning/30 rounded-card flex items-center justify-between gap-3 text-text min-h-[44px]"
        >
          <span className="flex items-center gap-2 text-[13px] font-medium min-w-0">
            <Inbox className="w-5 h-5 text-warning-text shrink-0" aria-hidden="true" />
            <span>
              Perlu dicek:{" "}
              <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-surface border border-warning/40 text-warning-text text-[12px] font-semibold" aria-label={`${draf.length} draf`}>
                {draf.length}
              </span>{" "}
              draf menunggu konfirmasi
            </span>
          </span>
          <span className="text-[12px] font-medium text-warning-text inline-flex items-center gap-1 shrink-0">
            <span>Periksa</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        </Link>
      )}

      {FEATURES.tagihan && <TagihanMingguIni />}

      {isMonthEmpty ? (
        <>
          {blokSisa}
          <EmptyState
            title="Belum ada transaksi bulan ini"
            description="Catat pemasukan dan pengeluaran untuk melihat sisa anggaran dan grafik."
            action={
              <button
                type="button"
                onClick={() => bukaCatat()}
                className="px-5 py-3 rounded-full bg-mod-uang text-mod-uang-fg text-[14px] font-semibold transition cursor-pointer inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>Catat transaksi pertama</span>
              </button>
            }
          />
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
            <div className="lg:col-span-2 space-y-4">
              {blokSisa}
              {blokTerbaru}
            </div>
            <div className="space-y-4">{blokAnggaran}</div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            {grafikKategori}
            {grafikTren}
          </div>
        </>
      )}

      {config.includeVaccineCosts && skippedVaccineWithoutDate > 0 && (
        <p className="text-[12px] text-text-3 flex items-center gap-1.5 pt-1">
          <Info className="w-3.5 h-3.5 shrink-0" />
          <span>{skippedVaccineWithoutDate} biaya vaksin belum punya tanggal pemberian, jadi belum dihitung.</span>
        </p>
      )}
    </div>
  );
};
