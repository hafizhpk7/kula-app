import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { readFileSync } from "node:fs";
import { getPlatformProxy } from "wrangler";
import { PenyimpananD1 } from "../src/penyimpanan";
import { jalankanCron, daftar, Deps } from "../src/layanan";

// Kontrak PenyimpananD1 terhadap D1 LOKAL sungguhan (workerd via wrangler, tanpa akun dan tanpa jaringan).
const NOW = Math.floor(Date.UTC(2026, 10, 30, 1, 0) / 60000);
const EP = (n: number) => `https://fcm.googleapis.com/fcm/send/abc${n}`;

let proxy: Awaited<ReturnType<typeof getPlatformProxy<{ DB: D1Database }>>>;
let db: D1Database;
let p: PenyimpananD1;

beforeAll(async () => {
  proxy = await getPlatformProxy<{ DB: D1Database }>({ configPath: "worker/wrangler.toml", persist: false });
  db = proxy.env.DB;
  // Satu pernyataan per exec (D1 lokal tidak menerima banyak pernyataan sekaligus lewat exec bila ada komentar)
  for (const berkas of ["0001_init.sql", "0002_kabar.sql"]) {
    const sql = readFileSync(`worker/migrations/${berkas}`, "utf8").replace(/--.*$/gm, "");
    for (const st of sql.split(";").map((s) => s.trim()).filter(Boolean)) await db.prepare(st).run();
  }
  p = new PenyimpananD1(db);
}, 60000);
afterAll(async () => {
  await proxy?.dispose();
});

describe("PenyimpananD1 (D1 lokal)", () => {
  it("ganti, hitung, cek, hapus, dan batas akun", async () => {
    await p.gantiLangganan({ id: "a", uid_hash: "u1", endpoint: EP(1), tz_menit: 420, tenang_mulai: 1260, tenang_selesai: 360, dibuat: NOW, kabar: false }, [{ jenis: "imunisasi", kirimPada: NOW - 5 }, { jenis: "tagihan", kirimPada: NOW - 9 }]);
    await p.gantiLangganan({ id: "b", uid_hash: "u1", endpoint: EP(2), tz_menit: 420, tenang_mulai: 0, tenang_selesai: 0, dibuat: NOW, kabar: false }, [{ jenis: "kpsp", kirimPada: NOW + 100 }]);
    expect(await p.jumlahLangganan()).toBe(2);
    expect(await p.jumlahPerUid("u1")).toBe(2);
    expect(await p.adaLangganan("a")).toBe(true);
    expect(await p.adaLangganan("zzz")).toBe(false);
    // mengganti jadwal tidak menggandakan
    await p.gantiLangganan({ id: "b", uid_hash: "u1", endpoint: EP(2), tz_menit: 420, tenang_mulai: 0, tenang_selesai: 0, dibuat: NOW, kabar: false }, [{ jenis: "kpsp", kirimPada: NOW + 200 }]);
    const n = await db.prepare("SELECT COUNT(*) AS n FROM jadwal WHERE langganan_id='b'").first<{ n: number }>();
    expect(n!.n).toBe(1);
    expect(await p.hapusLangganan("b", "orang-lain")).toBe(false);
    expect(await p.hapusLangganan("b", "u1")).toBe(true);
    expect(await p.jumlahLangganan()).toBe(1);
  });

  it("jatuh tempo, selesai kirim, kedaluwarsa, gagal, dan hapus otomatis", async () => {
    const due = await p.ambilJatuhTempo(NOW - 720, NOW, 30);
    expect(due.map((x) => x.id)).toEqual(["a"]);
    await p.selesaiKirim("a", NOW);
    expect((await p.ambilJatuhTempo(NOW - 720, NOW, 30)).length).toBe(0);
    await p.gantiLangganan({ id: "c", uid_hash: "u2", endpoint: EP(3), tz_menit: 0, tenang_mulai: 0, tenang_selesai: 0, dibuat: NOW, kabar: false }, [{ jenis: "kpsp", kirimPada: NOW - 800 }, { jenis: "kpsp", kirimPada: NOW - 1 }]);
    await p.buangKedaluwarsa(NOW - 720);
    const sisa = await db.prepare("SELECT kirim_pada FROM jadwal WHERE langganan_id='c'").all<{ kirim_pada: number }>();
    expect(sisa.results.map((r) => r.kirim_pada)).toEqual([NOW - 1]);
    for (let i = 0; i < 4; i++) await p.tambahGagal("c", 5);
    expect(await p.adaLangganan("c")).toBe(true);
    await p.tambahGagal("c", 5);
    expect(await p.adaLangganan("c")).toBe(false);
    expect((await db.prepare("SELECT COUNT(*) AS n FROM jadwal WHERE langganan_id='c'").first<{ n: number }>())!.n).toBe(0);
    await p.hapusLanggananOtomatis("a");
    expect(await p.jumlahLangganan()).toBe(0);
    await p.gantiLangganan({ id: "d", uid_hash: "u9", endpoint: EP(4), tz_menit: 0, tenang_mulai: 0, tenang_selesai: 0, dibuat: NOW, kabar: false }, []);
    expect(await p.hapusSemuaUid("u9")).toBe(1);
  });

  it("skema tidak punya kolom isi pengingat, judul, nama, atau nominal", async () => {
    const kol = await db.prepare("SELECT name FROM pragma_table_info('langganan') UNION SELECT name FROM pragma_table_info('jadwal')").all<{ name: string }>();
    expect(kol.results.map((k) => k.name).sort()).toEqual(["dibuat", "endpoint", "gagal", "id", "jenis", "kirim_pada", "langganan_id", "tenang_mulai", "tenang_selesai", "tz_menit", "uid_hash"]);
  });

  it("alur penuh lewat layanan dengan D1 lokal: daftar lalu Cron mengirim satu push tanpa isi", async () => {
    const deps: Deps = { penyimpanan: p, sekarangMenit: () => NOW, verifikasi: async (t) => (t === "ok" ? "uid-x" : null), hmac: async (u) => `h(${u})`, idEndpoint: async (e) => `id${e.length}` };
    const r = await daftar("ok", { endpoint: EP(7), tz: 420, tenang: [1260, 360], jadwal: [{ jenis: "imunisasi", kirimPada: NOW - 3 }] }, deps);
    expect(r.status).toBe(200);
    const pk = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const j = (await crypto.subtle.exportKey("jwk", pk.privateKey)) as { d: string; x: string; y: string };
    let dikirim = 0;
    const ringkas = await jalankanCron({ penyimpanan: p, sekarangMenit: () => NOW, kunci: { d: j.d, x: j.x, y: j.y }, subjek: "mailto:a@example.invalid", fetchImpl: (async () => { dikirim++; return new Response(null, { status: 201 }); }) as unknown as typeof fetch });
    expect(ringkas.terkirim).toBe(1);
    expect(dikirim).toBe(1);
    expect((await db.prepare("SELECT COUNT(*) AS n FROM jadwal").first<{ n: number }>())!.n).toBe(0);
  });
});

describe("PenyimpananD1: kabar fitur baru (D1 lokal)", () => {
  it("versi, tertunda per versi, dan penandaan", async () => {
    await p.gantiLangganan({ id: "kb1", uid_hash: "uk", endpoint: EP(71), tz_menit: 420, tenang_mulai: 0, tenang_selesai: 0, dibuat: NOW, kabar: true }, []);
    await p.gantiLangganan({ id: "kb2", uid_hash: "uk", endpoint: EP(72), tz_menit: 420, tenang_mulai: 0, tenang_selesai: 0, dibuat: NOW, kabar: false }, []);
    expect(await p.versiKabar()).toBeNull();
    await p.simpanVersiKabar("1.1", NOW);
    await p.simpanVersiKabar("1.2", NOW);
    expect(await p.versiKabar()).toBe("1.2");
    expect((await p.ambilKabarTertunda("1.2", 10)).map((l) => l.id)).toEqual(["kb1"]);
    await p.tandaiKabar("kb1", "1.2");
    expect(await p.ambilKabarTertunda("1.2", 10)).toEqual([]);
    expect((await p.ambilKabarTertunda("1.3", 10)).map((l) => l.id)).toEqual(["kb1"]);
  });
});

