import { bytesKeB64url, hex } from "./base64";
import { URL_JWKS, verifikasiTokenFirebase } from "./firebase";
import { bacaKabar, berhenti, daftar, Deps, jalankanCron, umumkanKabar } from "./layanan";
import { PenyimpananD1 } from "./penyimpanan";
import { Env } from "./tipe";
import { KunciVapid } from "./vapid";

const MAKS_BODY = 64 * 1024;

function hmacFn(rahasia: string) {
  return async (uid: string) => {
    const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(rahasia), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    return hex(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(uid)));
  };
}

async function idEndpoint(endpoint: string): Promise<string> {
  return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(endpoint))).slice(0, 32);
}

/** JWKS Google, di-cache satu jam di Cache API (satu subrequest per jam, bukan per pendaftaran). */
async function ambilJwks() {
  const cache = (caches as unknown as { default: Cache }).default;
  const kunci = new Request(URL_JWKS);
  let r = await cache.match(kunci);
  if (!r) {
    r = await fetch(URL_JWKS);
    if (!r.ok) throw new Error("jwks");
    const salinan = new Response(r.clone().body, { headers: { "Cache-Control": "public, max-age=3600" } });
    await cache.put(kunci, salinan);
  }
  return (await r.json()) as { keys: any[] };
}

function cors(req: Request, env: Env): Record<string, string> {
  const asal = req.headers.get("Origin");
  const boleh = env.ALLOWED_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean);
  if (!asal || !boleh.includes(asal)) return {};
  return { "Access-Control-Allow-Origin": asal, "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Max-Age": "86400", Vary: "Origin" };
}

function depsDari(env: Env): Deps {
  return {
    penyimpanan: new PenyimpananD1(env.DB),
    sekarangMenit: () => Math.floor(Date.now() / 60000),
    verifikasi: (token) => verifikasiTokenFirebase(token, { projectId: env.FIREBASE_PROJECT_ID, ambilJwks, sekarangDetik: Math.floor(Date.now() / 1000) }),
    hmac: hmacFn(env.HMAC_SECRET),
    idEndpoint
  };
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const h = cors(req, env);
    const jawab = (status: number, body?: unknown) =>
      new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { ...h, ...(body === undefined ? {} : { "Content-Type": "application/json" }) } });
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return jawab(h["Access-Control-Allow-Origin"] ? 204 : 403);
    if (url.pathname === "/sehat") return jawab(200, { ok: true });
    if (url.pathname === "/kabar" && (req.method === "GET" || req.method === "POST")) {
      const dk = { penyimpanan: new PenyimpananD1(env.DB), sekarangMenit: () => Math.floor(Date.now() / 60000), adminToken: env.ADMIN_TOKEN };
      try {
        if (req.method === "GET") {
          const b = await bacaKabar(dk);
          return new Response(JSON.stringify(b.body), { status: b.status, headers: { ...h, "Content-Type": "application/json", "Cache-Control": "public, max-age=300" } });
        }
        // Pengumuman datang dari terminal pemilik (curl), bukan dari browser: tanpa Origin
        if (req.headers.get("Origin")) return jawab(403, { galat: "asal tidak diizinkan" });
        const auth2 = req.headers.get("Authorization") ?? "";
        const teks = await req.text();
        if (teks.length > 1024) return jawab(413, { galat: "terlalu besar" });
        let isi2: unknown = null;
        try {
          isi2 = teks ? JSON.parse(teks) : null;
        } catch {
          return jawab(400, { galat: "isi tidak sah" });
        }
        const b = await umumkanKabar(auth2.startsWith("Bearer ") ? auth2.slice(7) : null, isi2, dk);
        return jawab(b.status, b.body);
      } catch {
        return jawab(503, { galat: "layanan sedang tidak tersedia" });
      }
    }
    if (url.pathname !== "/daftar" || (req.method !== "POST" && req.method !== "DELETE")) return jawab(404);
    // Panggilan lintas-asal dari asal yang tidak dikenal ditolak (token tetap wajib)
    if (req.headers.get("Origin") && !h["Access-Control-Allow-Origin"]) return jawab(403, { galat: "asal tidak diizinkan" });

    const panjang = Number(req.headers.get("Content-Length") ?? 0);
    if (panjang > MAKS_BODY) return jawab(413, { galat: "terlalu besar" });
    let isi: unknown = null;
    try {
      const teks = await req.text();
      if (teks.length > MAKS_BODY) return jawab(413, { galat: "terlalu besar" });
      isi = teks ? JSON.parse(teks) : null;
    } catch {
      return jawab(400, { galat: "isi tidak sah" });
    }
    const auth = req.headers.get("Authorization") ?? "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
    const d = depsDari(env);
    try {
      const b = req.method === "POST" ? await daftar(token, isi, d) : await berhenti(token, isi, d);
      return jawab(b.status, b.body);
    } catch {
      // Termasuk kuota D1 habis: klien menelan galat ini, app tetap jalan
      return jawab(503, { galat: "layanan sedang tidak tersedia" });
    }
  },

  async scheduled(_evt: ScheduledController, env: Env): Promise<void> {
    let kunci: KunciVapid;
    try {
      kunci = JSON.parse(env.VAPID_PRIVATE_JWK);
    } catch {
      return;
    }
    try {
      await jalankanCron({ penyimpanan: new PenyimpananD1(env.DB), sekarangMenit: () => Math.floor(Date.now() / 60000), kunci, subjek: env.VAPID_SUBJECT });
    } catch {
      // Kuota D1 atau Workers habis: jadwal tetap di D1 dan dicoba lagi di run berikutnya (selama belum kedaluwarsa)
    }
  }
};

export { bytesKeB64url };
