import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { KuraBerenang } from "../../components/common/LautKura";
import type { LangkahTur } from "./langkahBayi";

interface Props {
  langkah: LangkahTur[];
  /** Warna modul untuk tombol dan penanda langkah. */
  aksen?: "bayi" | "uang";
  /** Dipanggil sekali: "selesai" di langkah terakhir, "lewati" lewat Lewati tur atau Esc. */
  onTutup: (alasan: "selesai" | "lewati") => void;
}

const FOKUSABLE = 'button:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])';
const JARAK = 8;

/** Elemen pertama yang cocok dan terlihat (nav bawah dan sidebar sama-sama ada di DOM). */
function cariTarget(selektor?: string): HTMLElement | null {
  if (!selektor) return null;
  const semua = Array.from(document.querySelectorAll<HTMLElement>(selektor));
  return (
    semua.find((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    }) ?? null
  );
}

/**
 * Tur langkah demi langkah: kartu di bawah (atau atas bila elemen sorotan ada di bagian bawah layar) dan sorotan di elemennya.
 * Fokus masuk ke kartu, Tab berputar di dalam kartu, halaman di belakang inert, Esc atau "Lewati tur" menutup,
 * dan fokus kembali ke elemen sebelumnya. Tidak menulis data apa pun; penanda selesai diurus pemanggil.
 */
export const Tur: React.FC<Props> = ({ langkah, onTutup, aksen = "bayi" }) => {
  const warna = aksen === "uang" ? { titik: "bg-mod-uang", tombol: "bg-mod-uang text-mod-uang-fg" } : { titik: "bg-mod-bayi", tombol: "bg-mod-bayi text-mod-bayi-fg" };
  const [i, setI] = useState(0);
  const [kotak, setKotak] = useState<DOMRect | null>(null);
  const kartuRef = useRef<HTMLDivElement>(null);
  const pemicuRef = useRef<HTMLElement | null>(null);
  const tutupRef = useRef(onTutup);
  tutupRef.current = onTutup;

  const ini = langkah[i];
  const terakhir = i === langkah.length - 1;

  const ukur = useCallback(() => {
    const el = cariTarget(ini.target);
    setKotak(el ? el.getBoundingClientRect() : null);
  }, [ini.target]);

  // Simpan pemicu, kunci halaman di belakang, kembalikan fokus saat tutup.
  useEffect(() => {
    pemicuRef.current = document.activeElement as HTMLElement | null;
    const root = document.getElementById("root");
    root?.setAttribute("inert", "");
    return () => {
      root?.removeAttribute("inert");
      const p = pemicuRef.current;
      const tujuan = p && document.contains(p) && p !== document.body ? p : document.getElementById("konten-utama");
      tujuan?.focus();
    };
  }, []);

  // Tiap langkah: gulir sorotan ke layar, ukur, dan pindahkan fokus ke kartu supaya teksnya dibacakan.
  useLayoutEffect(() => {
    cariTarget(ini.target)?.scrollIntoView({ block: "center", behavior: "auto" });
    ukur();
    kartuRef.current?.focus();
  }, [ini.target, ukur]);

  useEffect(() => {
    window.addEventListener("resize", ukur);
    window.addEventListener("scroll", ukur, true);
    return () => {
      window.removeEventListener("resize", ukur);
      window.removeEventListener("scroll", ukur, true);
    };
  }, [ukur]);

  // Esc dan jebakan fokus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        tutupRef.current("lewati");
        return;
      }
      if (e.key !== "Tab") return;
      const kartu = kartuRef.current;
      if (!kartu) return;
      const daftar = Array.from(kartu.querySelectorAll<HTMLElement>(FOKUSABLE));
      if (daftar.length === 0) return;
      const awal = daftar[0];
      const akhir = daftar[daftar.length - 1];
      const aktif = document.activeElement;
      if (e.shiftKey && (aktif === awal || aktif === kartu || !kartu.contains(aktif))) {
        e.preventDefault();
        akhir.focus();
      } else if (!e.shiftKey && (aktif === akhir || !kartu.contains(aktif))) {
        e.preventDefault();
        awal.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const diBawah = kotak ? kotak.top + kotak.height / 2 > window.innerHeight * 0.55 : false;
  const tombol = "min-h-[44px] px-5 rounded-full text-[14px] font-semibold cursor-pointer transition";

  return createPortal(
    <div className="fixed inset-0 z-[90]">
      {/* Penghalang klik. Sorotan = lubang di penutup lewat bayangan besar. */}
      <div className="absolute inset-0" aria-hidden="true" />
      {kotak ? (
        <div
          aria-hidden="true"
          className="absolute rounded-[24px] ring-2 ring-white pointer-events-none transition-[top,left,width,height] duration-200 shadow-[0_0_0_9999px_rgba(13,59,74,0.6)]"
          style={{ top: kotak.top - JARAK, left: kotak.left - JARAK, width: kotak.width + JARAK * 2, height: kotak.height + JARAK * 2 }}
        />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 bg-[rgba(13,59,74,0.6)]" />
      )}

      <div
        ref={kartuRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tur-judul"
        aria-describedby="tur-isi"
        tabIndex={-1}
        className={`absolute inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-[420px] bg-surface text-text rounded-card border border-border shadow-[var(--shadow-float)] p-5 space-y-3 outline-none ${
          diBawah ? "top-[calc(4.5rem+env(safe-area-inset-top))]" : "bottom-[calc(1rem+env(safe-area-inset-bottom))]"
        }`}
      >
        <div className="flex items-center gap-3">
          <KuraBerenang className="w-14 h-auto shrink-0" />
          <p className="flex-1 text-[13px] text-text-2" aria-live="polite">
            Langkah {i + 1} dari {langkah.length}
          </p>
          <span aria-hidden="true" className="flex items-center gap-1.5">
            {langkah.map((l, n) => (
              <span key={l.id} className={`h-2 rounded-full ${n === i ? `w-5 ${warna.titik}` : "w-2 bg-border-strong"}`} />
            ))}
          </span>
        </div>
        <h2 id="tur-judul" className="font-display text-[20px] leading-tight text-text">
          {ini.judul}
        </h2>
        <p id="tur-isi" className="text-[15px] text-text-2 leading-relaxed">
          {ini.isi}
        </p>
        <div className="flex items-center gap-2 pt-1">
          <button type="button" onClick={() => onTutup("lewati")} className={`${tombol} px-2 mr-auto text-text-2 hover:text-text`}>
            Lewati tur
          </button>
          {i > 0 && (
            <button type="button" onClick={() => setI(i - 1)} className={`${tombol} border border-border-strong text-text hover:bg-surface-sunken`}>
              Kembali
            </button>
          )}
          <button
            type="button"
            onClick={() => (terakhir ? onTutup("selesai") : setI(i + 1))}
            className={`${tombol} ${warna.tombol} hover:brightness-95`}
          >
            {terakhir ? "Selesai" : "Lanjut"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
