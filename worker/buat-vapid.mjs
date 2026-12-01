// Membuat pasangan kunci VAPID (ES256, P-256). Jalankan SEKALI di komputer lu: node worker/buat-vapid.mjs
// - VITE_VAPID_PUBLIC_KEY: kunci publik (boleh di env build klien)
// - VAPID_PRIVATE_JWK: RAHASIA, hanya untuk `wrangler secret put VAPID_PRIVATE_JWK`. Jangan di-commit, jangan ditempel ke chat.
import { webcrypto as crypto } from "node:crypto";

const pasangan = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const jwk = await crypto.subtle.exportKey("jwk", pasangan.privateKey);
const b64url = (b) => Buffer.from(b).toString("base64url");
const publik = b64url(Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, "base64url"), Buffer.from(jwk.y, "base64url")]));

console.log("VITE_VAPID_PUBLIC_KEY=" + publik);
console.log("");
console.log("VAPID_PRIVATE_JWK (rahasia, satu baris):");
console.log(JSON.stringify({ d: jwk.d, x: jwk.x, y: jwk.y }));
