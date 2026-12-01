import { useMemo } from "react";
import { useBayi } from "./context/BayiContext";

export interface VaccineCostSource {
  profileId: string;
  profileName: string;                        // Profile.panggilan
  rows: { id: string; vaksin: string }[];     // from Profile.schedule
  records: {                                  // from Profile.records
    rowId: string;
    diberikan: boolean;
    tanggalDiberikan?: string;
    biayaAktual?: number;
    ditanggungAsuransi?: boolean;
    nominalKlaim?: number;
    statusKlaim?: string;
  }[];
}

/** Daftar anak untuk pilihan "Untuk anak" di Keuangan (K7): hanya id dan nama panggilan, tanpa data kesehatan. */
export function useDaftarAnak(): { id: string; nama: string }[] {
  const { appState } = useBayi();
  return useMemo(() => (appState?.profiles || []).map((p) => ({ id: p.id, nama: p.panggilan })), [appState?.profiles]);
}

export function useVaccineCostSources(): VaccineCostSource[] {
  const { appState } = useBayi();

  return useMemo(() => {
    return (appState?.profiles || []).map((p) => ({
      profileId: p.id,
      profileName: p.panggilan,
      rows: (p.schedule || []).map((r) => ({ id: r.id, vaksin: r.vaksin })),
      records: (p.records || []).map((rec) => ({
        rowId: rec.rowId,
        diberikan: rec.diberikan,
        tanggalDiberikan: rec.tanggalDiberikan,
        biayaAktual: rec.biayaAktual,
        ditanggungAsuransi: rec.ditanggungAsuransi,
        nominalKlaim: rec.nominalKlaim,
        statusKlaim: rec.statusKlaim
      }))
    }));
  }, [appState?.profiles]);
}

// Foto: dipakai Keuangan untuk foto struk (L1), memakai ulang pemampat, pembuang EXIF, dan penyimpanan perangkat foto momen.
export { siapkanFoto, GalatFoto, BATAS_FOTO } from "./momen/foto/kompres";
export type { FotoSiap, BatasUkuran } from "./momen/foto/kompres";
export type { MimeFoto } from "./momen/foto/metadata";
export { tokoFotoPerangkat } from "./momen/foto/tokoLokal";
export type { TokoFoto, RekamanFoto } from "./momen/foto/tokoLokal";
export { kuotaHabis } from "./momen/foto/layanan";
