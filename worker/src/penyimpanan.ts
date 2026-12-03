import { Jenis, Langganan, Penyimpanan } from "./tipe";

const POTONG = 40; // butir per batch D1

/** Implementasi D1. Satu ikatan SQL per operasi; jumlah query per pemanggilan dijaga kecil (batas 50 pada paket gratis). */
export class PenyimpananD1 implements Penyimpanan {
  constructor(private db: D1Database) {}

  async jumlahLangganan(): Promise<number> {
    const r = await this.db.prepare("SELECT COUNT(*) AS n FROM langganan").first<{ n: number }>();
    return r?.n ?? 0;
  }
  async jumlahPerUid(uidHash: string): Promise<number> {
    const r = await this.db.prepare("SELECT COUNT(*) AS n FROM langganan WHERE uid_hash = ?").bind(uidHash).first<{ n: number }>();
    return r?.n ?? 0;
  }
  async adaLangganan(id: string): Promise<boolean> {
    return !!(await this.db.prepare("SELECT 1 AS x FROM langganan WHERE id = ?").bind(id).first());
  }
  async gantiLangganan(l: Omit<Langganan, "gagal" | "kabar"> & { dibuat: number; kabar: boolean }, jadwal: { jenis: Jenis; kirimPada: number }[]): Promise<void> {
    const st = [
      this.db.prepare("DELETE FROM jadwal WHERE langganan_id = ?").bind(l.id),
      this.db
        .prepare(
          "INSERT INTO langganan (id, uid_hash, endpoint, tz_menit, tenang_mulai, tenang_selesai, dibuat, gagal, kabar) VALUES (?,?,?,?,?,?,?,0,?) " +
            "ON CONFLICT(id) DO UPDATE SET uid_hash=excluded.uid_hash, endpoint=excluded.endpoint, tz_menit=excluded.tz_menit, tenang_mulai=excluded.tenang_mulai, tenang_selesai=excluded.tenang_selesai, kabar=excluded.kabar, gagal=0"
        )
        .bind(l.id, l.uid_hash, l.endpoint, l.tz_menit, l.tenang_mulai, l.tenang_selesai, l.dibuat, l.kabar ? 1 : 0),
      ...jadwal.map((j) => this.db.prepare("INSERT OR IGNORE INTO jadwal (langganan_id, jenis, kirim_pada) VALUES (?,?,?)").bind(l.id, j.jenis, j.kirimPada))
    ];
    for (let i = 0; i < st.length; i += POTONG) await this.db.batch(st.slice(i, i + POTONG));
  }
  async hapusLangganan(id: string, uidHash: string): Promise<boolean> {
    const r = await this.db.batch([
      this.db.prepare("DELETE FROM jadwal WHERE langganan_id IN (SELECT id FROM langganan WHERE id = ? AND uid_hash = ?)").bind(id, uidHash),
      this.db.prepare("DELETE FROM langganan WHERE id = ? AND uid_hash = ?").bind(id, uidHash)
    ]);
    return (r[1].meta.changes ?? 0) > 0;
  }
  async hapusSemuaUid(uidHash: string): Promise<number> {
    const r = await this.db.batch([
      this.db.prepare("DELETE FROM jadwal WHERE langganan_id IN (SELECT id FROM langganan WHERE uid_hash = ?)").bind(uidHash),
      this.db.prepare("DELETE FROM langganan WHERE uid_hash = ?").bind(uidHash)
    ]);
    return r[1].meta.changes ?? 0;
  }
  async buangKedaluwarsa(batasMenit: number): Promise<void> {
    await this.db.prepare("DELETE FROM jadwal WHERE kirim_pada <= ?").bind(batasMenit).run();
  }
  async ambilJatuhTempo(dariMenit: number, sampaiMenit: number, maks: number): Promise<Langganan[]> {
    const r = await this.db
      .prepare(
        "SELECT l.id, l.uid_hash, l.endpoint, l.tz_menit, l.tenang_mulai, l.tenang_selesai, l.gagal, l.kabar FROM langganan l " +
          "WHERE l.id IN (SELECT DISTINCT langganan_id FROM jadwal WHERE kirim_pada > ? AND kirim_pada <= ?) LIMIT ?"
      )
      .bind(dariMenit, sampaiMenit, maks)
      .all<Langganan>();
    return r.results ?? [];
  }
  async selesaiKirim(id: string, sampaiMenit: number): Promise<void> {
    await this.db.batch([
      this.db.prepare("DELETE FROM jadwal WHERE langganan_id = ? AND kirim_pada <= ?").bind(id, sampaiMenit),
      this.db.prepare("UPDATE langganan SET gagal = 0 WHERE id = ?").bind(id)
    ]);
  }
  async hapusLanggananOtomatis(id: string): Promise<void> {
    await this.db.batch([this.db.prepare("DELETE FROM jadwal WHERE langganan_id = ?").bind(id), this.db.prepare("DELETE FROM langganan WHERE id = ?").bind(id)]);
  }
  async tambahGagal(id: string, batas: number): Promise<void> {
    await this.db.batch([
      this.db.prepare("UPDATE langganan SET gagal = gagal + 1 WHERE id = ?").bind(id),
      this.db.prepare("DELETE FROM jadwal WHERE langganan_id IN (SELECT id FROM langganan WHERE id = ? AND gagal >= ?)").bind(id, batas),
      this.db.prepare("DELETE FROM langganan WHERE id = ? AND gagal >= ?").bind(id, batas)
    ]);
  }
  async versiKabar(): Promise<string | null> {
    const r = await this.db.prepare("SELECT versi FROM kabar_rilis WHERE id = 1").first<{ versi: string }>();
    return r?.versi ?? null;
  }
  async simpanVersiKabar(versi: string, sekarangMenit: number): Promise<void> {
    await this.db
      .prepare("INSERT INTO kabar_rilis (id, versi, dibuat) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET versi = excluded.versi, dibuat = excluded.dibuat")
      .bind(versi, sekarangMenit)
      .run();
  }
  async ambilKabarTertunda(versi: string, maks: number): Promise<Langganan[]> {
    const r = await this.db
      .prepare(
        "SELECT id, uid_hash, endpoint, tz_menit, tenang_mulai, tenang_selesai, gagal, kabar FROM langganan " +
          "WHERE kabar = 1 AND (kabar_terakhir IS NULL OR kabar_terakhir != ?) LIMIT ?"
      )
      .bind(versi, maks)
      .all<Langganan>();
    return r.results ?? [];
  }
  async tandaiKabar(id: string, versi: string): Promise<void> {
    await this.db.prepare("UPDATE langganan SET kabar_terakhir = ?, gagal = 0 WHERE id = ?").bind(versi, id).run();
  }
}
