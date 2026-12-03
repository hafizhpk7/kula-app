import { EntriPengingat } from "./sumber";

/** IndexedDB kecil yang dibaca service worker saat push datang. Hanya {jenis, tanggal}; tanpa nama atau nominal. */
export const NAMA_DB = "kula-push";
const STORE = "ringkasan";
const KUNCI = "daftar";

function buka(): Promise<IDBDatabase> {
  return new Promise((ok, gagal) => {
    const r = indexedDB.open(NAMA_DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => gagal(r.error);
  });
}

async function tulis(nilai: unknown, kunci = KUNCI): Promise<void> {
  try {
    const db = await buka();
    await new Promise<void>((ok, gagal) => {
      const t = db.transaction(STORE, "readwrite");
      if (nilai === null) t.objectStore(STORE).delete(kunci);
      else t.objectStore(STORE).put(nilai, kunci);
      t.oncomplete = () => ok();
      t.onerror = () => gagal(t.error);
    });
    db.close();
  } catch {
    // Tanpa IndexedDB: service worker memakai teks umum
  }
}

export const tulisRingkasanLokal = (e: EntriPengingat[]) => tulis(e);
export const hapusRingkasanLokal = async () => {
  await tulis(null);
  await tulis(null, KUNCI_KABAR);
};

const KUNCI_KABAR = "kabar";

/** Keadaan kabar fitur baru untuk service worker: mau menerima, alamat Worker (untuk menanyakan versi terbaru), dan versi yang sudah dilihat. */
export interface KabarLokal {
  aktif: boolean;
  url: string;
  dilihat: string | null;
}
export const tulisKabarLokal = (k: KabarLokal) => tulis(k, KUNCI_KABAR);
