import { Bytes, collection, CollectionReference, doc, documentId, Firestore, getCountFromServer, getDoc, getDocs, limit, query, where, writeBatch } from "firebase/firestore";
import type { FotoSiap } from "../../bayi/public";
import type { MimeFoto } from "../../bayi/public";
import type { RekamanFoto, TokoFoto } from "../../bayi/public";

/**
 * Penyimpanan foto struk (L1). Dua bentuk sesuai mode:
 * - tamu: hanya IndexedDB "kula-struk-foto" di perangkat (tidak tersinkron);
 * - masuk akun: users/{uid}/strukFoto/{id} atau families/{fid}/strukFoto/{id} (+ penuh/data), tanpa URL publik.
 * Foto tidak pernah diubah, hanya dibuat dan dihapus. Tidak ada pembacaan isi struk (tanpa OCR).
 */
export interface LayananStruk {
  /** false untuk tamu: foto hanya di perangkat ini. */
  readonly tersinkron: boolean;
  simpan(f: FotoSiap): Promise<void>;
  hapus(id: string): Promise<void>;
  thumb(ids: string[]): Promise<Map<string, RekamanFoto>>;
  foto(id: string): Promise<RekamanFoto | undefined>;
  /** Jumlah foto yang ada, untuk pagar jumlah. */
  jumlah(): Promise<number>;
  /** Hapus semua foto struk akun ini (hapus semua data keuangan). */
  hapusSemua(): Promise<void>;
}

const MAKS_IN = 30;

async function aman<T>(f: () => Promise<T>): Promise<T | undefined> {
  try {
    return await f();
  } catch {
    return undefined;
  }
}

async function simpanKeToko(toko: TokoFoto, f: FotoSiap): Promise<void> {
  await toko.simpan("thumb", { id: f.id, mime: f.mime, data: f.thumb });
  await toko.simpan("foto", { id: f.id, mime: f.mime, data: f.foto });
}

async function hapusDariToko(toko: TokoFoto, id: string): Promise<void> {
  await toko.hapus("thumb", id);
  await toko.hapus("foto", id);
}

export class LayananStrukTamu implements LayananStruk {
  readonly tersinkron = false;
  constructor(private toko: TokoFoto) {}
  async simpan(f: FotoSiap) {
    await simpanKeToko(this.toko, f);
  }
  async hapus(id: string) {
    await hapusDariToko(this.toko, id);
  }
  async thumb(ids: string[]) {
    const h = new Map<string, RekamanFoto>();
    for (const id of ids) {
      const r = await aman(() => this.toko.ambil("thumb", id));
      if (r) h.set(id, r);
    }
    return h;
  }
  async foto(id: string) {
    return aman(() => this.toko.ambil("foto", id));
  }
  async jumlah() {
    return (await aman(() => this.toko.hitung("foto"))) ?? 0;
  }
  async hapusSemua() {
    await this.toko.kosongkan();
  }
}

export class LayananStrukFirestore implements LayananStruk {
  readonly tersinkron = true;
  constructor(
    private db: Firestore,
    private uid: string,
    private kol: CollectionReference,
    private toko: TokoFoto
  ) {}

  async simpan(f: FotoSiap) {
    const nowIso = new Date().toISOString();
    const ref = doc(this.kol, f.id);
    const b = writeBatch(this.db);
    b.set(ref, {
      id: f.id,
      thumb: Bytes.fromUint8Array(f.thumb),
      mime: f.mime,
      lebar: Math.round(f.lebar),
      tinggi: Math.round(f.tinggi),
      ukuran: f.foto.length,
      createdBy: this.uid,
      createdAt: nowIso
    });
    b.set(doc(ref, "penuh", "data"), { foto: Bytes.fromUint8Array(f.foto), createdBy: this.uid, createdAt: nowIso });
    await b.commit();
    await aman(() => simpanKeToko(this.toko, f));
  }

  async hapus(id: string) {
    const b = writeBatch(this.db);
    b.delete(doc(this.kol, id, "penuh", "data"));
    b.delete(doc(this.kol, id));
    await b.commit();
    await aman(() => hapusDariToko(this.toko, id));
  }

  async thumb(ids: string[]) {
    const h = new Map<string, RekamanFoto>();
    const kurang: string[] = [];
    for (const id of ids) {
      const r = await aman(() => this.toko.ambil("thumb", id));
      if (r) h.set(id, r);
      else kurang.push(id);
    }
    for (let i = 0; i < kurang.length; i += MAKS_IN) {
      const snap = await getDocs(query(this.kol, where(documentId(), "in", kurang.slice(i, i + MAKS_IN))));
      for (const d of snap.docs) {
        const x = d.data() as { thumb?: Bytes; mime?: MimeFoto };
        if (!x.thumb || !x.mime) continue;
        const r: RekamanFoto = { id: d.id, mime: x.mime, data: x.thumb.toUint8Array() };
        h.set(d.id, r);
        await aman(() => this.toko.simpan("thumb", r));
      }
    }
    return h;
  }

  async foto(id: string) {
    const ada = await aman(() => this.toko.ambil("foto", id));
    if (ada) return ada;
    const th = (await this.thumb([id])).get(id);
    const penuh = await getDoc(doc(this.kol, id, "penuh", "data"));
    const x = penuh.data() as { foto?: Bytes } | undefined;
    if (!x?.foto || !th) return undefined;
    const r: RekamanFoto = { id, mime: th.mime, data: x.foto.toUint8Array() };
    await aman(() => this.toko.simpan("foto", r));
    return r;
  }

  async jumlah() {
    // Hitungan agregat di server: satu unit baca per 1000 dokumen, tanpa mengunduh dokumen
    return (await getCountFromServer(query(this.kol))).data().count;
  }

  async hapusSemua() {
    while (true) {
      const snap = await getDocs(query(this.kol, limit(200)));
      if (snap.empty) return;
      const b = writeBatch(this.db);
      for (const d of snap.docs) {
        b.delete(doc(d.ref, "penuh", "data"));
        b.delete(d.ref);
        await aman(() => hapusDariToko(this.toko, d.id));
      }
      await b.commit();
    }
  }
}

export const layananStrukPribadi = (db: Firestore, uid: string, toko: TokoFoto): LayananStruk =>
  new LayananStrukFirestore(db, uid, collection(db, "users", uid, "strukFoto"), toko);

export const layananStrukKeluarga = (db: Firestore, uid: string, fid: string, toko: TokoFoto): LayananStruk =>
  new LayananStrukFirestore(db, uid, collection(db, "families", fid, "strukFoto"), toko);
