import { useEffect, useMemo } from "react";
import { useBayi } from "../bayi/context/BayiContext";
import { pengingatMendatang, untukPush } from "../pengingat/pengingatMendatang";
import { sinkron } from "./klien";
import { pushDiaktifkan } from "./konfig";
import { bacaPengaturanPush } from "./pengaturan";
import { EVENT_PENGINGAT, terbitkanPengingat } from "./sumber";

/**
 * Tanpa tampilan. Menerbitkan pengingat Bayi (imunisasi, KPSP) ke penyimpanan lokal dan menyinkronkan jadwal push saat app dibuka,
 * saat kembali terlihat, dan saat pengingat berubah. Hanya bekerja bila flag menyala dan pengguna sudah mengaktifkan di perangkat ini.
 */
export function PushSync() {
  const { appState } = useBayi();
  const profiles = appState.profiles;

  const bayi = useMemo(() => {
    if (!pushDiaktifkan()) return [];
    return untukPush(pengingatMendatang({ sekarang: new Date(), tagihan: [], anak: profiles }));
  }, [profiles]);

  useEffect(() => {
    if (!pushDiaktifkan()) return;
    terbitkanPengingat("bayi", bayi);
  }, [bayi]);

  useEffect(() => {
    if (!pushDiaktifkan()) return;
    let tunda: ReturnType<typeof setTimeout> | undefined;
    const jalan = () => {
      if (!bacaPengaturanPush().aktif) return;
      clearTimeout(tunda);
      tunda = setTimeout(() => void sinkron(), 800);
    };
    jalan();
    const terlihat = () => document.visibilityState === "visible" && jalan();
    window.addEventListener(EVENT_PENGINGAT, jalan);
    document.addEventListener("visibilitychange", terlihat);
    return () => {
      clearTimeout(tunda);
      window.removeEventListener(EVENT_PENGINGAT, jalan);
      document.removeEventListener("visibilitychange", terlihat);
    };
  }, []);

  return null;
}
