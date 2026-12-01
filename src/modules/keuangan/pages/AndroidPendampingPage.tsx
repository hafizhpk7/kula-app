import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Bell, Info, Smartphone, Trash2 } from "lucide-react";
import { formatRupiah } from "../../../utils/calc";
import { READING_MAX } from "../../../config/layout";
import { PageHeader } from "../../../components/common/PageHeader";
import { IconButton } from "../../../components/common/IconButton";
import { adalahAppPendamping, HasilSalur, NotifikasiKeuangan, PaketIzin, PindahTertunda, putuskanPindah } from "../android";
import { useSalurAntrean } from "../android/useSalurAntrean";
import { useFinance } from "../state/FinanceContext";

const kartu = "bg-surface rounded-card border border-border p-5 space-y-3 shadow-[var(--shadow-card)]";
const kelasInput = "w-full px-3 py-2 text-[15px] rounded-control border border-border-strong bg-surface text-text min-h-[44px]";
const tombolUtama = "px-5 min-h-[44px] rounded-full bg-primary hover:bg-primary-hover text-primary-fg text-[14px] font-semibold cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed";
const tombolTepi = "px-4 min-h-[44px] rounded-full border border-border-strong bg-surface text-text text-[13px] font-medium cursor-pointer hover:bg-surface-sunken transition disabled:opacity-50 disabled:cursor-not-allowed";

const POLA_PAKET = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/;
export const MAKS_PAKET = 30;
export const MAKS_LABEL = 40;

/**
 * Pendamping Android (NA2): membaca notifikasi transaksi dari penyedia yang diizinkan, hanya di HP ini. Hasilnya masuk Perlu dicek;
 * tidak ada yang tercatat sebelum dikonfirmasi. Layar ini hanya berfungsi di app pendamping Android.
 */
export const AndroidPendampingPage: React.FC = () => {
  const { bolehUbahDraf, tambahDraf } = useFinance();
  const salur = useSalurAntrean();
  const native = adalahAppPendamping();

  const [diizinkan, setDiizinkan] = useState<boolean | null>(null);
  const [daftar, setDaftar] = useState<PaketIzin[]>([]);
  const [jumlah, setJumlah] = useState(0);
  const [hasil, setHasil] = useState<HasilSalur | null>(null);
  const [pindah, setPindah] = useState<PindahTertunda[]>([]);
  const [paket, setPaket] = useState("");
  const [label, setLabel] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [konfirmasiMati, setKonfirmasiMati] = useState(false);

  const segarkan = useCallback(async () => {
    if (!native) return;
    try {
      const [s, d, j] = await Promise.all([NotifikasiKeuangan.statusAkses(), NotifikasiKeuangan.ambilDaftarIzin(), NotifikasiKeuangan.jumlahAntrean()]);
      setDiizinkan(s.diizinkan);
      setDaftar(d.paket);
      setJumlah(j.jumlah);
    } catch {
      setGalat("Status belum bisa dibaca. Coba lagi.");
    }
  }, [native]);

  useEffect(() => {
    void segarkan();
    // Pengguna kembali dari pengaturan sistem: baca ulang status
    const terlihat = () => document.visibilityState === "visible" && void segarkan();
    document.addEventListener("visibilitychange", terlihat);
    return () => document.removeEventListener("visibilitychange", terlihat);
  }, [segarkan]);

  if (!native) {
    return (
      <div className={`space-y-4 animate-fadeIn w-full ${READING_MAX}`}>
        <PageHeader title="Pendamping Android" subtitle="Baca notifikasi transaksi dari HP" />
        <p role="note" className={`${kartu} text-[14px] text-text flex items-start gap-2`}>
          <Smartphone className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            Fitur ini hanya ada di app pendamping Android. Di sini, tempel teks notifikasi lewat{" "}
            <Link to="/keuangan-keluarga/tempel" className="text-primary-text underline font-medium">Tempel teks</Link>.
          </span>
        </p>
      </div>
    );
  }

  const simpanDaftar = async (baru: PaketIzin[]) => {
    setSibuk(true);
    setGalat("");
    try {
      await NotifikasiKeuangan.setDaftarIzin({ paket: baru });
      setDaftar(baru);
      setJumlah((await NotifikasiKeuangan.jumlahAntrean()).jumlah);
      return true;
    } catch (e) {
      setGalat(e instanceof Error && e.message ? e.message : "Daftar belum tersimpan.");
      return false;
    } finally {
      setSibuk(false);
    }
  };

  const tambah = async () => {
    const p = paket.trim();
    const l = label.trim().slice(0, MAKS_LABEL);
    if (!POLA_PAKET.test(p) || p.length > 200) return setGalat("Nama paket tidak sah. Contoh bentuknya: nama.perusahaan.aplikasi (huruf, angka, garis bawah, dipisah titik).");
    if (!l) return setGalat("Beri label, mis. nama aplikasinya.");
    if (daftar.some((x) => x.paket === p)) return setGalat("Paket ini sudah ada di daftar.");
    if (daftar.length >= MAKS_PAKET) return setGalat(`Maksimal ${MAKS_PAKET} paket.`);
    if (await simpanDaftar([...daftar, { paket: p, label: l }])) {
      setPaket("");
      setLabel("");
    }
  };

  const proses = async () => {
    setSibuk(true);
    setGalat("");
    const r = await salur();
    setSibuk(false);
    if (!r) return setGalat("Belum bisa diproses (offline atau galat). Notifikasi tetap tersimpan dan dicoba lagi nanti.");
    setHasil(r);
    setPindah(r.pindah);
    await segarkan();
  };

  const putuskan = async (p: PindahTertunda, arah: "keluar" | "masuk" | null) => {
    setSibuk(true);
    try {
      await putuskanPindah(p, arah, { plugin: NotifikasiKeuangan, tambahDraf });
      setPindah((x) => x.filter((y) => y.id !== p.id));
      await segarkan();
    } catch {
      setGalat("Belum tersimpan. Coba lagi.");
    } finally {
      setSibuk(false);
    }
  };

  const matikan = async () => {
    setSibuk(true);
    try {
      await NotifikasiKeuangan.matikan();
      setKonfirmasiMati(false);
      setHasil(null);
      setPindah([]);
      await segarkan();
    } catch {
      setGalat("Belum bisa dimatikan. Coba lagi.");
    } finally {
      setSibuk(false);
    }
  };

  return (
    <div className={`space-y-4 animate-fadeIn w-full ${READING_MAX}`}>
      <PageHeader title="Pendamping Android" subtitle="Baca notifikasi transaksi dari HP" />

      <p className="text-[13px] text-text-2 flex items-start gap-2">
        <Info className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          Kula hanya membaca notifikasi dari aplikasi yang Anda daftarkan di bawah, hanya di HP ini. Isi notifikasi tidak diunggah; yang masuk ke Perlu dicek hanya hasil bacaannya,
          dan tidak ada yang tercatat sebelum Anda mengonfirmasi. Kode verifikasi (OTP) dibuang.
        </span>
      </p>

      {!bolehUbahDraf && (
        <p role="note" className="text-[13px] text-text-2 bg-surface-sunken border border-border rounded-control px-3.5 py-2.5">
          Hanya admin keluarga yang bisa mengelola pembacaan notifikasi.
        </p>
      )}

      {galat && (
        <p role="alert" className="flex items-start gap-1.5 text-[13px] text-danger-text font-medium">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          <span>{galat}</span>
        </p>
      )}

      <section className={kartu} aria-labelledby="pa-akses">
        <h2 id="pa-akses" className="font-display text-[16px] text-text flex items-center gap-2">
          <Bell className="w-4 h-4" aria-hidden="true" /> 1. Izinkan akses notifikasi
        </h2>
        {diizinkan === null ? (
          <p className="text-[14px] text-text-2">Memeriksa…</p>
        ) : diizinkan ? (
          <p role="status" className="text-[14px] text-text">Akses notifikasi sudah menyala untuk Kula.</p>
        ) : (
          <>
            <p role="status" className="text-[14px] text-text">Akses notifikasi belum menyala. Tanpa ini Android tidak mengirim notifikasi apa pun ke Kula.</p>
            <ol className="list-decimal pl-5 space-y-1 text-[14px] text-text">
              <li>Ketuk tombol di bawah untuk membuka pengaturan Akses notifikasi.</li>
              <li>Nyalakan Kula, lalu setujui peringatan dari Android.</li>
              <li>
                Kalau pilihan Kula abu-abu (Android 13 ke atas, app dipasang di luar Play Store), buka Info aplikasi Kula, ketuk titik tiga di pojok, lalu izinkan
                pengaturan terbatas, dan ulangi langkah 1.
              </li>
              <li>Kembali ke sini; statusnya diperbarui sendiri.</li>
            </ol>
            <button type="button" className={tombolUtama} disabled={sibuk} onClick={() => void NotifikasiKeuangan.bukaPengaturanAkses().catch(() => setGalat("Pengaturan tidak bisa dibuka. Buka manual: Pengaturan, Akses notifikasi."))}>
              Buka pengaturan Akses notifikasi
            </button>
          </>
        )}
      </section>

      <section className={kartu} aria-labelledby="pa-daftar">
        <h2 id="pa-daftar" className="font-display text-[16px] text-text">2. Aplikasi yang boleh dibaca</h2>
        {daftar.length === 0 ? (
          <p className="text-[14px] text-text-2">Belum ada. Selama daftar kosong, Kula tidak membaca notifikasi apa pun.</p>
        ) : (
          <ul className="divide-y divide-border" aria-label="Daftar aplikasi yang boleh dibaca">
            {daftar.map((x) => (
              <li key={x.paket} className="py-2.5 flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-medium text-text break-words">{x.label}</p>
                  <p className="text-[12px] text-text-2 break-all font-mono">{x.paket}</p>
                </div>
                {bolehUbahDraf && (
                  <IconButton label={`Hapus ${x.label}`} nada="bahaya" disabled={sibuk} onClick={() => void simpanDaftar(daftar.filter((y) => y.paket !== x.paket))}>
                    <Trash2 className="w-4 h-4" />
                  </IconButton>
                )}
              </li>
            ))}
          </ul>
        )}

        {bolehUbahDraf && (
          <div className="space-y-2 pt-2">
            <div className="space-y-1">
              <label htmlFor="pa-paket" className="text-[13px] font-medium text-text">Nama paket aplikasi</label>
              <input id="pa-paket" value={paket} onChange={(e) => setPaket(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="nama.perusahaan.aplikasi" className={`${kelasInput} font-mono`} />
              <p className="text-[12px] text-text-2">Ambil dari link Google Play aplikasinya (bagian setelah id=). Kula tidak menebak nama paket.</p>
            </div>
            <div className="space-y-1">
              <label htmlFor="pa-label" className="text-[13px] font-medium text-text">Label</label>
              <input id="pa-label" value={label} maxLength={MAKS_LABEL} onChange={(e) => setLabel(e.target.value)} placeholder="Contoh: nama aplikasinya" className={kelasInput} />
            </div>
            <p className="text-[12px] text-text-2">Kula akan membaca isi notifikasi aplikasi ini, hanya di HP ini.</p>
            <button type="button" className={tombolTepi} disabled={sibuk || !paket.trim() || !label.trim()} onClick={() => void tambah()}>
              Tambah ke daftar
            </button>
          </div>
        )}
      </section>

      <section className={kartu} aria-labelledby="pa-antrean">
        <h2 id="pa-antrean" className="font-display text-[16px] text-text">3. Notifikasi yang menunggu</h2>
        <p className="text-[14px] text-text" role="status">
          {jumlah === 0 ? "Tidak ada notifikasi menunggu." : `${jumlah} notifikasi menunggu diproses. Tersimpan terenkripsi di HP ini, paling lama 24 jam.`}
        </p>
        <button type="button" className={tombolUtama} disabled={sibuk || !bolehUbahDraf || jumlah === 0} onClick={() => void proses()}>
          Proses sekarang
        </button>
        {hasil && (
          <div role="status" aria-live="polite" className="text-[14px] text-text space-y-1">
            <p>
              {hasil.draf} draf baru masuk{" "}
              <Link to="/keuangan-keluarga/perlu-dicek" className="text-primary-text underline font-medium">Perlu dicek</Link>.
            </p>
            <p className="text-[13px] text-text-2">
              Dibuang (kode verifikasi, promo, saldo, dan sejenisnya): {hasil.dibuang}. Sudah ada sebelumnya: {hasil.duplikat}. Menunggu berhasil: {hasil.tunggu}.
              {hasil.tidakSah > 0 && ` Tidak sah: ${hasil.tidakSah}.`}
            </p>
          </div>
        )}
        {pindah.length > 0 && (
          <div className="space-y-2" role="group" aria-label="Kemungkinan pindah dana">
            <p className="text-[13px] font-medium text-text">Kemungkinan pindah dana antar dompet sendiri</p>
            <p className="text-[12px] text-text-2">Tidak dicatat otomatis. Pilih cara mencatatnya, atau abaikan.</p>
            <ul className="space-y-2">
              {pindah.map((p) => (
                <li key={p.id} className="border border-border rounded-control p-3 space-y-2">
                  <p className="text-[14px] text-text">
                    <strong className="tabular-nums">{formatRupiah(p.draf.nominal)}</strong> · {p.label}
                    {p.draf.merchant ? ` · ${p.draf.merchant}` : ""}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={tombolTepi} disabled={sibuk || !bolehUbahDraf} onClick={() => void putuskan(p, "keluar")}>Catat sebagai pengeluaran</button>
                    <button type="button" className={tombolTepi} disabled={sibuk || !bolehUbahDraf} onClick={() => void putuskan(p, "masuk")}>Catat sebagai pemasukan</button>
                    <button type="button" className={tombolTepi} disabled={sibuk || !bolehUbahDraf} onClick={() => void putuskan(p, null)}>Abaikan</button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className={kartu} aria-labelledby="pa-mati">
        <h2 id="pa-mati" className="font-display text-[16px] text-text">Matikan sepenuhnya</h2>
        <p className="text-[13px] text-text-2">
          Menghapus semua notifikasi yang menunggu dan mengosongkan daftar aplikasi. Supaya Android juga berhenti mengirim notifikasi ke Kula, matikan Kula di pengaturan Akses notifikasi.
        </p>
        {!konfirmasiMati ? (
          <button type="button" className={tombolTepi} disabled={sibuk || !bolehUbahDraf} onClick={() => setKonfirmasiMati(true)}>
            Matikan pembacaan notifikasi
          </button>
        ) : (
          <div className="space-y-2">
            <p role="alert" className="text-[13px] text-text font-medium">Yakin? Notifikasi yang menunggu akan dihapus dan daftar aplikasi dikosongkan.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={`${tombolUtama} !bg-danger hover:!bg-danger/90 !text-white`} disabled={sibuk} onClick={() => void matikan()}>Ya, matikan</button>
              <button type="button" className={tombolTepi} onClick={() => setKonfirmasiMati(false)}>Batal</button>
            </div>
            {diizinkan && (
              <button type="button" className={tombolTepi} onClick={() => void NotifikasiKeuangan.bukaPengaturanAkses()}>Buka pengaturan Akses notifikasi</button>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
