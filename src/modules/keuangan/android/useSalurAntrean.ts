import { useCallback, useEffect } from "react";
import { useToast } from "../../../components/common/Toast";
import { useFinance } from "../state/FinanceContext";
import { adalahAppPendamping, NotifikasiKeuangan } from "./plugin";
import { HasilSalur, salurkanAntrean } from "./jembatan";
import { FEATURES } from "../../../config/features";

/** Satu penyaluran pada satu waktu (layar dan penyalur otomatis memakai kunci yang sama). */
let sedang: Promise<HasilSalur | null> | null = null;

/** Salurkan antrean notifikasi ke Perlu dicek. Hanya di app pendamping Android; di tempat lain mengembalikan null. */
export function useSalurAntrean() {
  const { tambahDraf, templatPenyedia, bolehUbahDraf } = useFinance();

  return useCallback(async (): Promise<HasilSalur | null> => {
    if (!FEATURES.androidPendamping || !FEATURES.drafTransaksi || !adalahAppPendamping() || !bolehUbahDraf) return null;
    if (sedang) return sedang;
    sedang = salurkanAntrean({ plugin: NotifikasiKeuangan, templat: templatPenyedia, tambahDraf })
      .catch(() => null) // gagal (offline, galat server): butir tetap di antrean dan dicoba lagi nanti
      .finally(() => {
        sedang = null;
      });
    return sedang;
  }, [tambahDraf, templatPenyedia, bolehUbahDraf]);
}

/**
 * Tanpa tampilan. Menyalurkan antrean saat Keuangan dibuka, saat app kembali terlihat, dan saat plugin memberi tahu ada butir baru.
 * Dipasang di dalam FinanceProvider (butuh tambahDraf dan templat).
 */
export function SalurAntreanOtomatis(): null {
  const salur = useSalurAntrean();
  const toast = useToast();

  useEffect(() => {
    if (!FEATURES.androidPendamping || !FEATURES.drafTransaksi || !adalahAppPendamping()) return;
    let aktif = true;
    const jalan = async () => {
      const r = await salur();
      if (!aktif || !r) return;
      if (r.draf > 0) toast?.showToast(r.draf === 1 ? "1 draf baru dari notifikasi masuk Perlu dicek." : `${r.draf} draf baru dari notifikasi masuk Perlu dicek.`);
    };
    void jalan();
    const terlihat = () => document.visibilityState === "visible" && void jalan();
    document.addEventListener("visibilitychange", terlihat);
    let pegang: { remove: () => Promise<void> } | null = null;
    NotifikasiKeuangan.addListener("antreanBerubah", () => void jalan())
      .then((h) => {
        if (aktif) pegang = h;
        else void h.remove();
      })
      .catch(() => {});
    return () => {
      aktif = false;
      document.removeEventListener("visibilitychange", terlihat);
      if (pegang) void pegang.remove();
    };
  }, [salur, toast]);

  return null;
}
