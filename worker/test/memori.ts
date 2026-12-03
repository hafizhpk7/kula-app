import { Jenis, Langganan, Penyimpanan } from "../src/tipe";

/** Penyimpanan dalam memori untuk tes; perilakunya meniru PenyimpananD1. */
export class Memori implements Penyimpanan {
  langganan = new Map<string, Langganan & { dibuat: number }>();
  versi: string | null = null;
  terakhir = new Map<string, string>();
  jadwal: { id: string; jenis: Jenis; kirimPada: number }[] = [];
  async jumlahLangganan() { return this.langganan.size; }
  async jumlahPerUid(u: string) { return [...this.langganan.values()].filter((l) => l.uid_hash === u).length; }
  async adaLangganan(id: string) { return this.langganan.has(id); }
  async gantiLangganan(l: Omit<Langganan, "gagal" | "kabar"> & { dibuat: number; kabar: boolean }, j: { jenis: Jenis; kirimPada: number }[]) {
    this.jadwal = this.jadwal.filter((x) => x.id !== l.id);
    this.langganan.set(l.id, { ...l, kabar: l.kabar ? 1 : 0, gagal: 0 });
    for (const x of j) if (!this.jadwal.some((y) => y.id === l.id && y.jenis === x.jenis && y.kirimPada === x.kirimPada)) this.jadwal.push({ id: l.id, ...x });
  }
  async hapusLangganan(id: string, u: string) {
    const l = this.langganan.get(id);
    if (!l || l.uid_hash !== u) return false;
    this.langganan.delete(id);
    this.jadwal = this.jadwal.filter((x) => x.id !== id);
    return true;
  }
  async hapusSemuaUid(u: string) {
    let n = 0;
    for (const [id, l] of [...this.langganan]) if (l.uid_hash === u) { await this.hapusLangganan(id, u); n++; }
    return n;
  }
  async buangKedaluwarsa(b: number) { this.jadwal = this.jadwal.filter((x) => x.kirimPada > b); }
  async ambilJatuhTempo(dari: number, sampai: number, maks: number) {
    const ids = [...new Set(this.jadwal.filter((x) => x.kirimPada > dari && x.kirimPada <= sampai).map((x) => x.id))];
    return ids.slice(0, maks).map((id) => this.langganan.get(id)!);
  }
  async selesaiKirim(id: string, sampai: number) {
    this.jadwal = this.jadwal.filter((x) => !(x.id === id && x.kirimPada <= sampai));
    const l = this.langganan.get(id); if (l) l.gagal = 0;
  }
  async hapusLanggananOtomatis(id: string) { this.langganan.delete(id); this.jadwal = this.jadwal.filter((x) => x.id !== id); }
  async tambahGagal(id: string, batas: number) {
    const l = this.langganan.get(id); if (!l) return;
    l.gagal++;
    if (l.gagal >= batas) await this.hapusLanggananOtomatis(id);
  }
  async versiKabar() { return this.versi; }
  async simpanVersiKabar(v: string) { this.versi = v; }
  async ambilKabarTertunda(v: string, maks: number) {
    return [...this.langganan.values()].filter((l) => l.kabar === 1 && this.terakhir.get(l.id) !== v).slice(0, maks);
  }
  async tandaiKabar(id: string, v: string) { this.terakhir.set(id, v); const l = this.langganan.get(id); if (l) l.gagal = 0; }
}
