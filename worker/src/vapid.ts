import { b64urlKeBytes, bytesKeB64url, teksKeB64url } from "./base64";

/** Kunci VAPID (JWK ES256 P-256 dengan d, x, y). */
export interface KunciVapid {
  d: string;
  x: string;
  y: string;
}

export function kunciPublikRaw(k: KunciVapid): string {
  const x = b64urlKeBytes(k.x);
  const y = b64urlKeBytes(k.y);
  const raw = new Uint8Array(65);
  raw[0] = 4;
  raw.set(x, 1);
  raw.set(y, 33);
  return bytesKeB64url(raw);
}

/** JWT VAPID (RFC 8292) untuk satu layanan push (audience = asal endpoint). Berlaku 12 jam, boleh dipakai ulang di seluruh endpoint layanan yang sama. */
export async function buatJwtVapid(audience: string, subject: string, k: KunciVapid, sekarangDetik: number, umurDetik = 12 * 3600): Promise<string> {
  const header = teksKeB64url(JSON.stringify({ typ: "JWT", alg: "ES256" }));
  const isi = teksKeB64url(JSON.stringify({ aud: audience, exp: sekarangDetik + umurDetik, sub: subject }));
  const kunci = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", d: k.d, x: k.x, y: k.y, ext: true }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const tanda = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, kunci, new TextEncoder().encode(`${header}.${isi}`));
  return `${header}.${isi}.${bytesKeB64url(new Uint8Array(tanda))}`;
}

export type HasilPush = "terkirim" | "hilang" | "coba-lagi" | "gagal";

export interface OpsiPush {
  fetchImpl?: typeof fetch;
  ttlDetik?: number;
}

/**
 * Kirim satu push TANPA isi: hanya header VAPID, TTL, dan Urgency. Tidak ada payload, jadi tidak ada enkripsi dan tidak ada kunci perangkat.
 * 201 = terkirim; 404/410 = langganan sudah tidak ada; 429/5xx = coba lagi nanti; lainnya = gagal.
 */
export async function kirimPush(endpoint: string, jwt: string, kunciPublik: string, o: OpsiPush = {}): Promise<HasilPush> {
  const f = o.fetchImpl ?? fetch;
  try {
    const r = await f(endpoint, {
      method: "POST",
      headers: { Authorization: `vapid t=${jwt}, k=${kunciPublik}`, TTL: String(o.ttlDetik ?? 12 * 3600), Urgency: "normal", "Content-Length": "0" }
    });
    if (r.status === 201 || r.status === 200 || r.status === 202) return "terkirim";
    if (r.status === 404 || r.status === 410) return "hilang";
    if (r.status === 429 || r.status >= 500) return "coba-lagi";
    return "gagal";
  } catch {
    return "coba-lagi";
  }
}
