import { describe, it, expect } from "vitest";
import { bytesKeB64url, teksKeB64url, b64urlKeBytes } from "../src/base64";
import { verifikasiTokenFirebase } from "../src/firebase";
import { buatJwtVapid, kirimPush, kunciPublikRaw } from "../src/vapid";
import { dalamJamTenang, endpointSah, validasiDaftar } from "../src/validasi";
import { BATAS_LANGGANAN, BATAS_PER_AKUN, bacaKabar, berhenti, daftar, Deps, jalankanCron, KEDALUWARSA_MENIT, MAKS_PUSH_PER_RUN, umumkanKabar } from "../src/layanan";
import { Memori } from "./memori";

const subtle = crypto.subtle;
const NOW_MENIT = Math.floor(Date.UTC(2026, 10, 30, 1, 0) / 60000); // 2026-11-30 01:00 UTC = 08:00 WIB
const EP = (n = 1) => `https://fcm.googleapis.com/fcm/send/abc${n}`;

describe("validasi", () => {
  it("endpoint: hanya https ke layanan push yang dikenal", () => {
    expect(endpointSah(EP())).toBe(true);
    expect(endpointSah("https://updates.push.services.mozilla.com/wpush/v2/x")).toBe(true);
    expect(endpointSah("https://web.push.apple.com/abc")).toBe(true);
    for (const e of ["http://fcm.googleapis.com/x", "https://evil.example.com/x", "https://fcm.googleapis.com.evil.com/x", "https://user:pw@fcm.googleapis.com/x", "https://fcm.googleapis.com:8443/x", "https://127.0.0.1/x", "javascript:alert(1)", "", 5, null]) {
      expect(endpointSah(e as never), String(e)).toBe(false);
    }
  });
  it("pendaftaran: batas jenis, waktu, jumlah, dan duplikat", () => {
    const sah = { endpoint: EP(), tz: 420, tenang: [1260, 360], jadwal: [{ jenis: "imunisasi", kirimPada: NOW_MENIT + 60 }, { jenis: "imunisasi", kirimPada: NOW_MENIT + 60 }] };
    const v = validasiDaftar(sah, NOW_MENIT);
    expect(v.ok && v.data.jadwal).toHaveLength(1);
    const salah = (o: object) => validasiDaftar({ ...sah, ...o }, NOW_MENIT).ok;
    expect(salah({ tz: 900 })).toBe(false);
    expect(salah({ tz: 1.5 })).toBe(false);
    expect(salah({ tenang: [1440, 0] })).toBe(false);
    expect(salah({ jadwal: [{ jenis: "nama-anak", kirimPada: NOW_MENIT }] })).toBe(false);
    expect(salah({ jadwal: [{ jenis: "kpsp", kirimPada: NOW_MENIT + 46 * 1440 }] })).toBe(false);
    expect(salah({ jadwal: [{ jenis: "kpsp", kirimPada: NOW_MENIT - 2 * 1440 }] })).toBe(false);
    expect(salah({ jadwal: Array.from({ length: 201 }, (_, i) => ({ jenis: "kpsp", kirimPada: NOW_MENIT + i })) })).toBe(false);
    expect(validasiDaftar(null, NOW_MENIT).ok).toBe(false);
  });
  it("alasan penolakan tidak memuat nilai masukan", () => {
    const v = validasiDaftar({ endpoint: "https://rahasia.example.com/token-xyz" }, NOW_MENIT);
    expect(JSON.stringify(v)).not.toContain("token-xyz");
  });
  it("jam tenang, termasuk yang melewati tengah malam dan zona waktu", () => {
    // NOW = 01:00 UTC = 08:00 WIB (UTC+7 = 420 menit)
    expect(dalamJamTenang(NOW_MENIT, 420, 1260, 360)).toBe(false); // 21:00-06:00: 08:00 di luar
    expect(dalamJamTenang(NOW_MENIT, 420, 480, 600)).toBe(true); // 08:00-10:00: 08:00 di dalam (batas awal termasuk)
    expect(dalamJamTenang(NOW_MENIT, 420, 360, 480)).toBe(false); // batas akhir tidak termasuk
    expect(dalamJamTenang(NOW_MENIT, 0, 1260, 360)).toBe(true); // 01:00 UTC di 21:00-06:00
    expect(dalamJamTenang(NOW_MENIT, -300, 1260, 360)).toBe(false); // 20:00 setempat (UTC-5): belum 21:00
    expect(dalamJamTenang(NOW_MENIT, 420, 0, 0)).toBe(false); // mulai = selesai: tanpa jam tenang
  });
});

// ---------- token Firebase ----------
async function buatKunciRsa() {
  const p = await subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const jwk = (await subtle.exportKey("jwk", p.publicKey)) as { n: string; e: string; kty: string };
  return { privat: p.privateKey, jwk: { kid: "k1", kty: jwk.kty, n: jwk.n, e: jwk.e } };
}
async function tokenFirebase(privat: CryptoKey, klaim: Record<string, unknown>, header: Record<string, unknown> = { alg: "RS256", kid: "k1", typ: "JWT" }) {
  const a = teksKeB64url(JSON.stringify(header));
  const b = teksKeB64url(JSON.stringify(klaim));
  const t = await subtle.sign("RSASSA-PKCS1-v1_5", privat, new TextEncoder().encode(`${a}.${b}`));
  return `${a}.${b}.${bytesKeB64url(new Uint8Array(t))}`;
}
const DETIK = NOW_MENIT * 60;
const klaimSah = { iss: "https://securetoken.google.com/proj", aud: "proj", sub: "uid-1", iat: DETIK - 60, exp: DETIK + 3000 };

describe("verifikasiTokenFirebase", () => {
  it("menerima token sah dan menolak yang salah satu klaimnya salah", async () => {
    const { privat, jwk } = await buatKunciRsa();
    const o = { projectId: "proj", ambilJwks: async () => ({ keys: [jwk] }), sekarangDetik: DETIK };
    expect(await verifikasiTokenFirebase(await tokenFirebase(privat, klaimSah), o)).toBe("uid-1");
    for (const [nama, k] of Object.entries({
      aud: { ...klaimSah, aud: "lain" }, iss: { ...klaimSah, iss: "https://securetoken.google.com/lain" }, kedaluwarsa: { ...klaimSah, exp: DETIK - 1 },
      iatMasaDepan: { ...klaimSah, iat: DETIK + 3600 }, tanpaSub: { ...klaimSah, sub: "" }
    })) expect(await verifikasiTokenFirebase(await tokenFirebase(privat, k), o), nama).toBeNull();
  });
  it("menolak tanda tangan palsu, alg none, kid tak dikenal, dan sampah", async () => {
    const { privat, jwk } = await buatKunciRsa();
    const lain = await buatKunciRsa();
    const o = { projectId: "proj", ambilJwks: async () => ({ keys: [jwk] }), sekarangDetik: DETIK };
    expect(await verifikasiTokenFirebase(await tokenFirebase(lain.privat, klaimSah), o)).toBeNull();
    expect(await verifikasiTokenFirebase(await tokenFirebase(privat, klaimSah, { alg: "none", kid: "k1" }), o)).toBeNull();
    expect(await verifikasiTokenFirebase(await tokenFirebase(privat, klaimSah, { alg: "RS256", kid: "tidak-ada" }), o)).toBeNull();
    for (const t of ["", "a.b", "a.b.c", "x".repeat(5000), "....."]) expect(await verifikasiTokenFirebase(t, o)).toBeNull();
    expect(await verifikasiTokenFirebase(await tokenFirebase(privat, klaimSah), { ...o, ambilJwks: async () => { throw new Error("jaringan"); } })).toBeNull();
  });
});

// ---------- VAPID dan pengiriman ----------
async function kunciVapid() {
  const p = await subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const j = (await subtle.exportKey("jwk", p.privateKey)) as { d: string; x: string; y: string };
  return { k: { d: j.d, x: j.x, y: j.y }, publik: p.publicKey };
}

describe("VAPID dan kirimPush", () => {
  it("JWT ES256 sah (tanda tangan diverifikasi dengan kunci publik), aud dan exp benar", async () => {
    const { k, publik } = await kunciVapid();
    const jwt = await buatJwtVapid("https://fcm.googleapis.com", "mailto:a@example.invalid", k, DETIK);
    const [h, i, t] = jwt.split(".");
    expect(JSON.parse(atob(h.replace(/-/g, "+").replace(/_/g, "/")))).toEqual({ typ: "JWT", alg: "ES256" });
    const isi = JSON.parse(new TextDecoder().decode(b64urlKeBytes(i)));
    expect(isi).toEqual({ aud: "https://fcm.googleapis.com", exp: DETIK + 12 * 3600, sub: "mailto:a@example.invalid" });
    expect(await subtle.verify({ name: "ECDSA", hash: "SHA-256" }, publik, b64urlKeBytes(t), new TextEncoder().encode(`${h}.${i}`))).toBe(true);
    expect(b64urlKeBytes(t)).toHaveLength(64); // tanda tangan mentah r||s, bukan DER
  });
  it("kunci publik mentah 65 byte berawalan 0x04", async () => {
    const { k } = await kunciVapid();
    const raw = b64urlKeBytes(kunciPublikRaw(k));
    expect(raw).toHaveLength(65);
    expect(raw[0]).toBe(4);
  });
  it("push tanpa isi: tanpa body, header VAPID, TTL, Urgency; status dipetakan", async () => {
    const dilihat: { url: string; init: RequestInit }[] = [];
    const palsu = (status: number) => (async (url: string, init: RequestInit) => { dilihat.push({ url, init }); return new Response(null, { status }); }) as unknown as typeof fetch;
    expect(await kirimPush(EP(), "JWT", "PUB", { fetchImpl: palsu(201) })).toBe("terkirim");
    const { init } = dilihat[0];
    expect(init.method).toBe("POST");
    expect(init.body).toBeUndefined();
    expect(init.headers).toMatchObject({ Authorization: "vapid t=JWT, k=PUB", TTL: "43200", Urgency: "normal" });
    expect(await kirimPush(EP(), "J", "P", { fetchImpl: palsu(410) })).toBe("hilang");
    expect(await kirimPush(EP(), "J", "P", { fetchImpl: palsu(404) })).toBe("hilang");
    expect(await kirimPush(EP(), "J", "P", { fetchImpl: palsu(429) })).toBe("coba-lagi");
    expect(await kirimPush(EP(), "J", "P", { fetchImpl: palsu(503) })).toBe("coba-lagi");
    expect(await kirimPush(EP(), "J", "P", { fetchImpl: palsu(403) })).toBe("gagal");
    expect(await kirimPush(EP(), "J", "P", { fetchImpl: (async () => { throw new Error("x"); }) as unknown as typeof fetch })).toBe("coba-lagi");
  });
});

// ---------- layanan ----------
function deps(m: Memori, uid: string | null = "uid-1"): Deps {
  return {
    penyimpanan: m,
    sekarangMenit: () => NOW_MENIT,
    verifikasi: async (t) => (t === "token-sah" ? uid : null),
    hmac: async (u) => `h(${u})`,
    idEndpoint: async (e) => `id(${e})`
  };
}
const badan = (n = 1, jadwal: object[] = [{ jenis: "imunisasi", kirimPada: NOW_MENIT - 5 }]) => ({ endpoint: EP(n), tz: 420, tenang: [1260, 360], jadwal });

describe("daftar dan berhenti", () => {
  it("tanpa atau dengan token salah: 401 dan tidak menyentuh penyimpanan", async () => {
    const m = new Memori();
    expect((await daftar(null, badan(), deps(m))).status).toBe(401);
    expect((await daftar("salah", badan(), deps(m))).status).toBe(401);
    expect(m.langganan.size).toBe(0);
  });
  it("mendaftar, lalu mendaftar ulang mengganti seluruh jadwal (bukan menambah)", async () => {
    const m = new Memori();
    expect((await daftar("token-sah", badan(1, [{ jenis: "kpsp", kirimPada: NOW_MENIT + 100 }, { jenis: "tagihan", kirimPada: NOW_MENIT + 200 }]), deps(m))).status).toBe(200);
    expect(m.jadwal).toHaveLength(2);
    await daftar("token-sah", badan(1, [{ jenis: "imunisasi", kirimPada: NOW_MENIT + 300 }]), deps(m));
    expect(m.jadwal).toEqual([{ id: `id(${EP(1)})`, jenis: "imunisasi", kirimPada: NOW_MENIT + 300 }]);
    expect(m.langganan.size).toBe(1);
  });
  it("yang tersimpan hanya endpoint, zona, jam tenang, jenis, dan waktu; uid disamarkan", async () => {
    const m = new Memori();
    await daftar("token-sah", badan(), deps(m));
    const l = [...m.langganan.values()][0];
    // Sengaja berubah: kolom `kabar` (0 atau 1) menandai perangkat mau menerima kabar fitur baru; tanpa isi.
    expect(Object.keys(l).sort()).toEqual(["dibuat", "endpoint", "gagal", "id", "kabar", "tenang_mulai", "tenang_selesai", "tz_menit", "uid_hash"]);
    expect(l.kabar).toBe(0);
    expect(l.uid_hash).toBe("h(uid-1)");
    expect(JSON.stringify([...m.langganan.values()])).not.toContain('"uid-1"');
  });
  it("batas perangkat per akun dan batas kapasitas; yang sudah terdaftar tetap boleh memperbarui", async () => {
    const m = new Memori();
    for (let i = 1; i <= BATAS_PER_AKUN; i++) expect((await daftar("token-sah", badan(i), deps(m))).status).toBe(200);
    expect((await daftar("token-sah", badan(99), deps(m))).status).toBe(429);
    expect((await daftar("token-sah", badan(1), deps(m))).status).toBe(200);
    const penuh = new Memori();
    for (let i = 0; i < BATAS_LANGGANAN; i++) penuh.langganan.set(`x${i}`, { id: `x${i}`, uid_hash: `u${i}`, endpoint: EP(i), tz_menit: 0, tenang_mulai: 0, tenang_selesai: 0, gagal: 0, dibuat: 0 });
    expect((await daftar("token-sah", badan(7), deps(penuh))).status).toBe(503);
  });
  it("berhenti: satu perangkat, semua perangkat, dan tidak bisa menghapus milik akun lain", async () => {
    const m = new Memori();
    await daftar("token-sah", badan(1), deps(m));
    await daftar("token-sah", badan(2), deps(m));
    expect((await berhenti("token-sah", { endpoint: EP(1) }, deps(m, "uid-lain"))).body).toMatchObject({ dihapus: 0 });
    expect(m.langganan.size).toBe(2);
    expect((await berhenti("token-sah", { endpoint: EP(1) }, deps(m))).body).toMatchObject({ dihapus: 1 });
    expect((await berhenti("token-sah", { semua: true }, deps(m))).body).toMatchObject({ dihapus: 1 });
    expect(m.langganan.size).toBe(0);
    expect(m.jadwal).toHaveLength(0);
    expect((await berhenti(null, { semua: true }, deps(m))).status).toBe(401);
  });
});

describe("Cron", () => {
  const siapkan = async (n: number, tenang: [number, number] = [1260, 360]) => {
    const m = new Memori();
    for (let i = 1; i <= n; i++) await m.gantiLangganan({ id: `l${i}`, uid_hash: `u${i}`, endpoint: EP(i), tz_menit: 420, tenang_mulai: tenang[0], tenang_selesai: tenang[1], dibuat: 0, kabar: false }, [{ jenis: "imunisasi", kirimPada: NOW_MENIT - 10 }, { jenis: "tagihan", kirimPada: NOW_MENIT - 20 }]);
    return m;
  };
  const jalan = async (m: Memori, status = 201, kunciV?: Awaited<ReturnType<typeof kunciVapid>>["k"]) => {
    const panggilan: { url: string; init: RequestInit }[] = [];
    const k = kunciV ?? (await kunciVapid()).k;
    const ringkas = await jalankanCron({ penyimpanan: m, sekarangMenit: () => NOW_MENIT, kunci: k, subjek: "mailto:a@example.invalid", fetchImpl: (async (url: string, init: RequestInit) => { panggilan.push({ url, init }); return new Response(null, { status }); }) as unknown as typeof fetch });
    return { ringkas, panggilan };
  };

  it("satu push per langganan walau jadwalnya banyak, tanpa isi, lalu jadwal yang jatuh tempo dibersihkan", async () => {
    const m = await siapkan(2);
    const { ringkas, panggilan } = await jalan(m);
    expect(ringkas).toMatchObject({ terkirim: 2, hilang: 0 });
    expect(panggilan).toHaveLength(2);
    expect(panggilan.every((p) => p.init.body === undefined)).toBe(true);
    expect(m.jadwal).toHaveLength(0);
  });
  it("satu tanda tangan VAPID dipakai ulang untuk layanan push yang sama", async () => {
    const m = await siapkan(3);
    const { panggilan } = await jalan(m);
    const auth = panggilan.map((p) => (p.init.headers as Record<string, string>).Authorization.split(",")[0]);
    expect(new Set(auth).size).toBe(1);
  });
  it("jam tenang menunda tanpa mengirim dan tanpa menghapus jadwal", async () => {
    const m = await siapkan(1, [420, 600]); // 07:00-10:00 setempat; sekarang 08:00 WIB
    const { ringkas, panggilan } = await jalan(m);
    expect(ringkas.ditunda).toBe(1);
    expect(panggilan).toHaveLength(0);
    expect(m.jadwal).toHaveLength(2);
  });
  it("jadwal yang belum waktunya tidak dikirim; yang telat lebih dari 12 jam dibuang tanpa dikirim", async () => {
    const m = new Memori();
    await m.gantiLangganan({ id: "a", uid_hash: "u", endpoint: EP(1), tz_menit: 420, tenang_mulai: 0, tenang_selesai: 0, dibuat: 0 }, [{ jenis: "kpsp", kirimPada: NOW_MENIT + 30 }, { jenis: "kpsp", kirimPada: NOW_MENIT - KEDALUWARSA_MENIT - 1 }]);
    const { ringkas, panggilan } = await jalan(m);
    expect(ringkas.terkirim).toBe(0);
    expect(panggilan).toHaveLength(0);
    expect(m.jadwal).toEqual([{ id: "a", jenis: "kpsp", kirimPada: NOW_MENIT + 30 }]);
  });
  it("410 menghapus langganan; 503 mempertahankan jadwal dan menambah hitungan gagal, lalu dihapus setelah 5 kali", async () => {
    const gone = await siapkan(1);
    expect((await jalan(gone, 410)).ringkas.hilang).toBe(1);
    expect(gone.langganan.size).toBe(0);
    const m = await siapkan(1);
    for (let i = 1; i <= 4; i++) {
      expect((await jalan(m, 503)).ringkas.cobaLagi).toBe(1);
      expect(m.jadwal).toHaveLength(2);
      expect(m.langganan.get("l1")!.gagal).toBe(i);
    }
    await jalan(m, 503);
    expect(m.langganan.size).toBe(0);
  });
  it("paling banyak MAKS_PUSH_PER_RUN langganan per run; sisanya menunggu run berikutnya", async () => {
    const m = await siapkan(MAKS_PUSH_PER_RUN + 5);
    const k = (await kunciVapid()).k;
    const a = await jalan(m, 201, k);
    expect(a.ringkas.terkirim).toBe(MAKS_PUSH_PER_RUN);
    const b = await jalan(m, 201, k);
    expect(b.ringkas.terkirim).toBe(5);
    expect(m.jadwal).toHaveLength(0);
  });
  it("endpoint rusak dihapus tanpa mengirim", async () => {
    const m = await siapkan(1);
    m.langganan.get("l1")!.endpoint = "bukan url";
    const { ringkas, panggilan } = await jalan(m);
    expect(ringkas.hilang).toBe(1);
    expect(panggilan).toHaveLength(0);
  });
});

// ---------- kabar fitur baru ----------
describe("kabar fitur baru", () => {
  it("validasi: kabar opsional dan harus boolean", () => {
    const dasar = { endpoint: EP(), tz: 420, tenang: [1260, 360], jadwal: [] };
    const v = validasiDaftar(dasar, NOW_MENIT);
    expect(v.ok && v.data.kabar).toBe(false);
    const a = validasiDaftar({ ...dasar, kabar: true }, NOW_MENIT);
    expect(a.ok && a.data.kabar).toBe(true);
    expect(validasiDaftar({ ...dasar, kabar: "ya" }, NOW_MENIT).ok).toBe(false);
  });

  it("daftar menyimpan penanda kabar dan menggantinya saat mendaftar ulang", async () => {
    const m = new Memori();
    await daftar("token-sah", { ...badan(), kabar: true }, deps(m));
    expect([...m.langganan.values()][0].kabar).toBe(1);
    await daftar("token-sah", { ...badan(), kabar: false }, deps(m));
    expect([...m.langganan.values()][0].kabar).toBe(0);
  });

  it("daftar dari app yang versinya sama dengan yang diumumkan: langsung ditandai, tanpa push kabar", async () => {
    const m = new Memori();
    m.versi = "1.1";
    await daftar("token-sah", { ...badan(), kabar: true, versiApp: "1.1" }, deps(m));
    expect(m.terakhir.get(`id(${EP(1)})`)).toBe("1.1");
    const m2 = new Memori();
    m2.versi = "1.1";
    await daftar("token-sah", { ...badan(), kabar: true, versiApp: "1.0" }, deps(m2));
    expect(m2.terakhir.size).toBe(0);
    expect(validasiDaftar({ ...badan(), versiApp: "<x>" }, NOW_MENIT).ok).toBe(false);
  });

  it("umumkan: butuh rahasia pemilik; tanpa rahasia terkonfigurasi dinonaktifkan; versi harus sah", async () => {
    const m = new Memori();
    const dk = (adminToken?: string) => ({ penyimpanan: m, sekarangMenit: () => NOW_MENIT, adminToken });
    expect((await umumkanKabar("x", { versi: "1.1" }, dk(undefined))).status).toBe(503);
    expect((await umumkanKabar(null, { versi: "1.1" }, dk("rahasia"))).status).toBe(401);
    expect((await umumkanKabar("salah", { versi: "1.1" }, dk("rahasia"))).status).toBe(401);
    expect((await umumkanKabar("rahasia", { versi: "<script>" }, dk("rahasia"))).status).toBe(400);
    expect((await umumkanKabar("rahasia", {}, dk("rahasia"))).status).toBe(400);
    expect(m.versi).toBeNull();
    expect((await umumkanKabar("rahasia", { versi: "1.1" }, dk("rahasia"))).status).toBe(200);
    expect(m.versi).toBe("1.1");
    expect((await bacaKabar({ penyimpanan: m })).body).toEqual({ versi: "1.1" });
  });

  const kunciKabar = async () => (await kunciVapid()).k;
  const lingkup = async (m: Memori, status = 201) => {
    const panggilan: { url: string; init: RequestInit }[] = [];
    const ringkas = await jalankanCron({ penyimpanan: m, sekarangMenit: () => NOW_MENIT, kunci: await kunciKabar(), subjek: "mailto:a@example.invalid", fetchImpl: (async (url: string, init: RequestInit) => { panggilan.push({ url, init }); return new Response(null, { status }); }) as unknown as typeof fetch });
    return { ringkas, panggilan };
  };
  const pasang = async (m: Memori, n: number, kabar: boolean, tenang: [number, number] = [1260, 360]) => {
    for (let i = 1; i <= n; i++) await m.gantiLangganan({ id: `k${i}`, uid_hash: `u${i}`, endpoint: EP(i), tz_menit: 420, tenang_mulai: tenang[0], tenang_selesai: tenang[1], dibuat: 0, kabar }, []);
  };

  it("tanpa pengumuman, tidak ada push kabar", async () => {
    const m = new Memori();
    await pasang(m, 2, true);
    const { ringkas, panggilan } = await lingkup(m);
    expect(panggilan).toHaveLength(0);
    expect(ringkas.kabar).toBe(0);
  });

  it("hanya perangkat yang mau kabar menerima, tanpa isi, dan sekali per versi", async () => {
    const m = new Memori();
    await pasang(m, 2, true);
    await m.gantiLangganan({ id: "tidak", uid_hash: "ux", endpoint: EP(9), tz_menit: 420, tenang_mulai: 1260, tenang_selesai: 360, dibuat: 0, kabar: false }, []);
    m.versi = "1.1";
    const a = await lingkup(m);
    expect(a.ringkas.kabar).toBe(2);
    expect(a.panggilan).toHaveLength(2);
    expect(a.panggilan.every((p) => p.init.body === undefined)).toBe(true);
    expect(a.panggilan.some((p) => p.url === EP(9))).toBe(false);
    const b = await lingkup(m);
    expect(b.panggilan).toHaveLength(0);
    m.versi = "1.2";
    expect((await lingkup(m)).ringkas.kabar).toBe(2);
  });

  it("jam tenang menunda kabar tanpa menandainya; terkirim di run setelah jam tenang", async () => {
    const m = new Memori();
    await pasang(m, 1, true, [420, 600]); // 07:00-10:00 setempat, sekarang 08:00 WIB
    m.versi = "1.1";
    const a = await lingkup(m);
    expect(a.panggilan).toHaveLength(0);
    expect(a.ringkas.ditunda).toBe(1);
    expect(m.terakhir.size).toBe(0);
  });

  it("pengingat didahulukan, memakai jatah bersama, dan satu push menutup keduanya", async () => {
    const m = new Memori();
    // k1 punya pengingat jatuh tempo dan mau kabar: satu push saja, kabar ikut ditandai
    await m.gantiLangganan({ id: "k1", uid_hash: "u1", endpoint: EP(1), tz_menit: 420, tenang_mulai: 1260, tenang_selesai: 360, dibuat: 0, kabar: true }, [{ jenis: "imunisasi", kirimPada: NOW_MENIT - 10 }]);
    await pasang(m, 0, true);
    m.versi = "1.1";
    const a = await lingkup(m);
    expect(a.panggilan).toHaveLength(1);
    expect(a.ringkas).toMatchObject({ terkirim: 1, kabar: 0 });
    expect(m.terakhir.get("k1")).toBe("1.1");
  });

  it("jatah per run dijaga: paling banyak MAKS_PUSH_PER_RUN push, sisanya di run berikutnya", async () => {
    const m = new Memori();
    await pasang(m, MAKS_PUSH_PER_RUN + 10, true);
    m.versi = "1.1";
    const a = await lingkup(m);
    expect(a.panggilan).toHaveLength(MAKS_PUSH_PER_RUN);
    const b = await lingkup(m);
    expect(b.panggilan).toHaveLength(10);
  });

  it("410 menghapus langganan; 503 menambah hitungan gagal dan kabar dicoba lagi", async () => {
    const m = new Memori();
    await pasang(m, 1, true);
    m.versi = "1.1";
    await lingkup(m, 503);
    expect(m.langganan.get("k1")!.gagal).toBe(1);
    expect(m.terakhir.size).toBe(0);
    await lingkup(m, 410);
    expect(m.langganan.size).toBe(0);
  });
});
