export type Jenis = "imunisasi" | "kpsp" | "tagihan";
export const SEMUA_JENIS: Jenis[] = ["imunisasi", "kpsp", "tagihan"];

export interface Env {
  DB: D1Database;
  FIREBASE_PROJECT_ID: string;
  ALLOWED_ORIGINS: string;
  VAPID_SUBJECT: string;
  VAPID_PRIVATE_JWK: string;
  HMAC_SECRET: string;
  /** Rahasia untuk POST /kabar (umumkan fitur baru). Tanpa ini, /kabar tidak bisa dipakai mengumumkan. */
  ADMIN_TOKEN?: string;
}

export interface PermintaanDaftar {
  endpoint: string;
  tz: number;
  tenang: [number, number];
  jadwal: { jenis: Jenis; kirimPada: number }[];
  /** Perangkat mau menerima kabar fitur baru. Bawaan false. */
  kabar: boolean;
  /** Versi catatan rilis yang sedang dipakai app di perangkat. Bila sama dengan versi yang diumumkan, perangkat tidak perlu diberi kabar. */
  versiApp: string | null;
}

export interface Langganan {
  id: string;
  uid_hash: string;
  endpoint: string;
  tz_menit: number;
  tenang_mulai: number;
  tenang_selesai: number;
  gagal: number;
  /** 1 bila perangkat mau menerima kabar fitur baru. */
  kabar: number;
}

/** Antarmuka penyimpanan: D1 di produksi, memori di tes. */
export interface Penyimpanan {
  jumlahLangganan(): Promise<number>;
  jumlahPerUid(uidHash: string): Promise<number>;
  adaLangganan(id: string): Promise<boolean>;
  gantiLangganan(l: Omit<Langganan, "gagal" | "kabar"> & { dibuat: number; kabar: boolean }, jadwal: { jenis: Jenis; kirimPada: number }[]): Promise<void>;
  hapusLangganan(id: string, uidHash: string): Promise<boolean>;
  hapusSemuaUid(uidHash: string): Promise<number>;
  buangKedaluwarsa(batasMenit: number): Promise<void>;
  ambilJatuhTempo(dariMenit: number, sampaiMenit: number, maks: number): Promise<Langganan[]>;
  selesaiKirim(id: string, sampaiMenit: number): Promise<void>;
  hapusLanggananOtomatis(id: string): Promise<void>;
  tambahGagal(id: string, batas: number): Promise<void>;
  /** Kabar fitur baru: versi terbaru yang diumumkan (atau null), dan penandaan per perangkat. */
  versiKabar(): Promise<string | null>;
  simpanVersiKabar(versi: string, sekarangMenit: number): Promise<void>;
  /** Perangkat yang mau kabar dan belum menerima `versi`, paling banyak `maks`. */
  ambilKabarTertunda(versi: string, maks: number): Promise<Langganan[]>;
  tandaiKabar(id: string, versi: string): Promise<void>;
}
