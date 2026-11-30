export type Jenis = "imunisasi" | "kpsp" | "tagihan";
export const SEMUA_JENIS: Jenis[] = ["imunisasi", "kpsp", "tagihan"];

export interface Env {
  DB: D1Database;
  FIREBASE_PROJECT_ID: string;
  ALLOWED_ORIGINS: string;
  VAPID_SUBJECT: string;
  VAPID_PRIVATE_JWK: string;
  HMAC_SECRET: string;
}

export interface PermintaanDaftar {
  endpoint: string;
  tz: number;
  tenang: [number, number];
  jadwal: { jenis: Jenis; kirimPada: number }[];
}

export interface Langganan {
  id: string;
  uid_hash: string;
  endpoint: string;
  tz_menit: number;
  tenang_mulai: number;
  tenang_selesai: number;
  gagal: number;
}

/** Antarmuka penyimpanan: D1 di produksi, memori di tes. */
export interface Penyimpanan {
  jumlahLangganan(): Promise<number>;
  jumlahPerUid(uidHash: string): Promise<number>;
  adaLangganan(id: string): Promise<boolean>;
  gantiLangganan(l: Omit<Langganan, "gagal"> & { dibuat: number }, jadwal: { jenis: Jenis; kirimPada: number }[]): Promise<void>;
  hapusLangganan(id: string, uidHash: string): Promise<boolean>;
  hapusSemuaUid(uidHash: string): Promise<number>;
  buangKedaluwarsa(batasMenit: number): Promise<void>;
  ambilJatuhTempo(dariMenit: number, sampaiMenit: number, maks: number): Promise<Langganan[]>;
  selesaiKirim(id: string, sampaiMenit: number): Promise<void>;
  hapusLanggananOtomatis(id: string): Promise<void>;
  tambahGagal(id: string, batas: number): Promise<void>;
}
