import { b64urlKeBytes } from "./base64";

/** Kunci publik penanda tangan ID token Firebase (JWKS Google). */
export const URL_JWKS = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

export interface Jwk {
  kid: string;
  kty: string;
  alg?: string;
  n: string;
  e: string;
}

export interface OpsiVerifikasi {
  projectId: string;
  /** Mengambil JWKS (di-cache pemanggil). Disuntikkan supaya bisa dites tanpa jaringan. */
  ambilJwks: () => Promise<{ keys: Jwk[] }>;
  sekarangDetik: number;
}

const MAKS_TOKEN = 4096;

function urai(bagian: string): any {
  return JSON.parse(new TextDecoder().decode(b64urlKeBytes(bagian)));
}

/**
 * Verifikasi ID token Firebase (RS256) dan kembalikan uid, atau null. Tidak pernah melempar dan tidak memuat isi token di pesan.
 * Memeriksa: alg, kid, tanda tangan, iss, aud, sub, exp, iat.
 */
export async function verifikasiTokenFirebase(token: string, o: OpsiVerifikasi): Promise<string | null> {
  try {
    if (typeof token !== "string" || token.length > MAKS_TOKEN) return null;
    const bagian = token.split(".");
    if (bagian.length !== 3) return null;
    const header = urai(bagian[0]);
    const klaim = urai(bagian[1]);
    if (header.alg !== "RS256" || typeof header.kid !== "string") return null;

    const { keys } = await o.ambilJwks();
    const jwk = keys.find((k) => k.kid === header.kid);
    if (!jwk) return null;
    const kunci = await crypto.subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const sah = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", kunci, b64urlKeBytes(bagian[2]), new TextEncoder().encode(`${bagian[0]}.${bagian[1]}`));
    if (!sah) return null;

    if (klaim.iss !== `https://securetoken.google.com/${o.projectId}`) return null;
    if (klaim.aud !== o.projectId) return null;
    if (typeof klaim.sub !== "string" || klaim.sub.length === 0 || klaim.sub.length > 128) return null;
    if (typeof klaim.exp !== "number" || klaim.exp <= o.sekarangDetik) return null;
    if (typeof klaim.iat !== "number" || klaim.iat > o.sekarangDetik + 300) return null;
    return klaim.sub;
  } catch {
    return null;
  }
}
