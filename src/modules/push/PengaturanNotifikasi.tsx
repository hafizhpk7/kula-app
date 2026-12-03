import React, { useState } from "react";
import { BellRing, Share, SquarePlus, Smartphone } from "lucide-react";
import { aktifkan, matikan, sinkron } from "./klien";
import { FEATURES } from "../../config/features";
import { pushDiaktifkan } from "./konfig";
import { bacaPengaturanPush, NAMA_JENIS, PengaturanPush, SEMUA_JENIS_PUSH, simpanPengaturanPush } from "./pengaturan";
import { adalahIOS, pushDidukung, terpasangSebagaiApp } from "./platform";

const kelasInput = "px-3 py-2 text-[15px] rounded-control border border-border-strong bg-surface text-text min-h-[44px]";
const tombol = "px-5 min-h-[44px] rounded-full text-[14px] font-semibold cursor-pointer transition inline-flex items-center gap-2";

const jam = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const PILIHAN_JAM = Array.from({ length: 24 }, (_, i) => i * 60);

/** Ajakan khusus iPhone dan iPad: push hanya jalan untuk app yang sudah ditambahkan ke Layar Utama. */
export const AjakanLayarUtama: React.FC = () => (
  <div className="space-y-3" role="group" aria-label="Tambahkan Kula ke Layar Utama">
    <p className="text-[14px] text-text">
      Di iPhone dan iPad, pengingat hanya bisa dikirim kalau Kula sudah ditambahkan ke Layar Utama. Caranya tiga langkah:
    </p>
    <ol className="space-y-2.5">
      <li className="flex items-start gap-3 text-[14px] text-text">
        <Share className="w-5 h-5 mt-0.5 shrink-0 text-primary-text" aria-hidden="true" />
        <span>Ketuk ikon <strong>Bagikan</strong> di bagian bawah Safari.</span>
      </li>
      <li className="flex items-start gap-3 text-[14px] text-text">
        <SquarePlus className="w-5 h-5 mt-0.5 shrink-0 text-primary-text" aria-hidden="true" />
        <span>Pilih <strong>Tambah ke Layar Utama</strong>, lalu <strong>Tambah</strong>.</span>
      </li>
      <li className="flex items-start gap-3 text-[14px] text-text">
        <Smartphone className="w-5 h-5 mt-0.5 shrink-0 text-primary-text" aria-hidden="true" />
        <span>Buka Kula dari ikon di Layar Utama, lalu kembali ke sini dan ketuk <strong>Aktifkan pengingat</strong>.</span>
      </li>
    </ol>
    <p className="text-[12px] text-text-2">Butuh iOS 16.4 atau lebih baru. Tanpa ini, kalender di HP lu tetap bisa dipakai lewat berkas .ics di jadwal imunisasi.</p>
  </div>
);

/**
 * Pengaturan pengingat push (PN2). Izin diminta hanya setelah ketukan pengguna. Pengingat dihitung di perangkat; yang dikirim ke server
 * hanya jenis dan waktu kirim, tanpa nama anak, nama tagihan, atau nominal.
 */
export const PengaturanNotifikasi: React.FC = () => {
  const [p, setP] = useState<PengaturanPush>(() => bacaPengaturanPush());
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState("");

  if (!pushDiaktifkan()) return null;

  const ios = adalahIOS();
  const terpasang = terpasangSebagaiApp();
  const didukung = pushDidukung();
  const ditolak = typeof Notification !== "undefined" && Notification.permission === "denied";

  const ubah = (patch: Partial<PengaturanPush>) => {
    const baru = { ...p, ...patch };
    setP(baru);
    simpanPengaturanPush(baru);
    if (baru.aktif) void sinkron(true);
  };

  const nyalakan = async () => {
    setSibuk(true);
    setPesan("");
    const r = await aktifkan();
    setSibuk(false);
    setP(bacaPengaturanPush());
    if (r === "ditolak") setPesan("Izin notifikasi ditolak. Aktifkan lewat pengaturan browser atau HP, lalu coba lagi.");
    else if (r === "tidak-didukung") setPesan("Perangkat ini belum mendukung pengingat push.");
    else if (r === "gagal") setPesan("Pengingat belum bisa diaktifkan. Coba lagi nanti; pengingat di dalam app tetap jalan.");
  };

  const padamkan = async () => {
    setSibuk(true);
    await matikan();
    setSibuk(false);
    setP(bacaPengaturanPush());
    setPesan("");
  };

  return (
    <section className="bg-surface rounded-card border border-border shadow-[var(--shadow-card)] p-5 space-y-4" aria-labelledby="blok-notifikasi">
      <div className="flex items-center gap-2.5">
        <BellRing className="w-5 h-5 text-primary-text" aria-hidden="true" />
        <h2 id="blok-notifikasi" className="font-display text-[16px] text-text">
          Pengingat di HP
        </h2>
      </div>

      <p className="text-[13px] text-text-2 leading-relaxed">
        Notifikasi singkat untuk imunisasi, skrining KPSP, dan tagihan. Pengingat dihitung di perangkat ini. Server hanya menerima jenis dan waktu kirim; tanpa nama anak, nama
        tagihan, atau nominal, dan isi notifikasi pun umum. Yang tetap diketahui server: perangkat ini punya pengingat jenis tertentu pada waktu tertentu.
      </p>

      {ios && !terpasang && !p.aktif ? (
        <AjakanLayarUtama />
      ) : !didukung ? (
        <p className="text-[13px] text-text-2">Browser ini belum mendukung pengingat push. Kalender di HP lu tetap bisa dipakai lewat berkas .ics.</p>
      ) : ditolak && !p.aktif ? (
        <p role="note" className="text-[13px] text-text-2 bg-surface-sunken border border-border rounded-control px-3.5 py-2.5">
          Izin notifikasi untuk Kula sedang ditolak. Aktifkan lewat pengaturan browser atau HP, lalu kembali ke sini.
        </p>
      ) : !p.aktif ? (
        <button type="button" onClick={() => void nyalakan()} disabled={sibuk} className={`${tombol} bg-primary hover:bg-primary-hover text-primary-fg disabled:opacity-50`}>
          Aktifkan pengingat
        </button>
      ) : (
        <div className="space-y-4">
          <fieldset className="space-y-1">
            <legend className="text-[13px] font-medium text-text">Jenis pengingat</legend>
            {SEMUA_JENIS_PUSH.map((j) => (
              <label key={j} className="flex items-center gap-3 min-h-[44px] text-[14px] text-text cursor-pointer">
                <input type="checkbox" checked={p.jenis[j]} onChange={(e) => ubah({ jenis: { ...p.jenis, [j]: e.target.checked } })} className="w-5 h-5" />
                {NAMA_JENIS[j]}
              </label>
            ))}
          </fieldset>

          {FEATURES.kabarFitur && (
            <fieldset className="space-y-1 border-t border-border pt-4">
              <legend className="text-[13px] font-medium text-text">Kabar dari Kula</legend>
              <label className="flex items-start gap-3 min-h-[44px] py-1 text-[14px] text-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={p.kabarFiturBaru}
                  onChange={(e) => ubah({ kabarFiturBaru: e.target.checked })}
                  aria-describedby="ket-kabar-fitur"
                  className="w-5 h-5 mt-0.5 shrink-0"
                />
                <span>
                  <span className="block">Fitur baru</span>
                  <span id="ket-kabar-fitur" className="block text-[12px] text-text-2">
                    Satu notifikasi setiap kali Kula punya fitur baru. Ketuk untuk melihat apa yang berubah. Server hanya mencatat bahwa perangkat ini mau menerima kabar ini.
                  </span>
                </span>
              </label>
            </fieldset>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label htmlFor="push-jam" className="text-[13px] font-medium text-text">Jam pengingat</label>
              <select id="push-jam" value={p.jamPengingat} onChange={(e) => ubah({ jamPengingat: Number(e.target.value) })} className={`${kelasInput} w-full`}>
                {PILIHAN_JAM.map((m) => (
                  <option key={m} value={m}>{jam(m)}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="push-tenang-mulai" className="text-[13px] font-medium text-text">Jam tenang mulai</label>
              <select id="push-tenang-mulai" value={p.tenangMulai} onChange={(e) => ubah({ tenangMulai: Number(e.target.value) })} className={`${kelasInput} w-full`}>
                {PILIHAN_JAM.map((m) => (
                  <option key={m} value={m}>{jam(m)}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="push-tenang-selesai" className="text-[13px] font-medium text-text">Jam tenang selesai</label>
              <select id="push-tenang-selesai" value={p.tenangSelesai} onChange={(e) => ubah({ tenangSelesai: Number(e.target.value) })} className={`${kelasInput} w-full`}>
                {PILIHAN_JAM.map((m) => (
                  <option key={m} value={m}>{jam(m)}</option>
                ))}
              </select>
            </div>
          </div>
          <p className="text-[12px] text-text-2">Di jam tenang, pengingat ditunda sampai selesai (paling lama 12 jam).</p>

          <button type="button" onClick={() => void padamkan()} disabled={sibuk} className={`${tombol} border border-border-strong text-text hover:bg-surface-sunken disabled:opacity-50`}>
            Matikan pengingat
          </button>
        </div>
      )}

      {pesan && (
        <p role="alert" className="text-[13px] text-danger-text font-medium">
          {pesan}
        </p>
      )}
    </section>
  );
};
