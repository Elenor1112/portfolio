// Session cookie: "<expiry ms>.<hex HMAC-SHA256 of expiry>". Web Crypto only,
// so the same code runs in proxy.ts and in server actions.
export const COOKIE = "elenor_ops";
export const MAX_AGE_S = 60 * 60 * 24 * 30;

const enc = new TextEncoder();

async function key(secret: string) {
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
}

function hex(buf: ArrayBuffer) {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function sign(value: string, secret: string) {
  return hex(await crypto.subtle.sign("HMAC", await key(secret), enc.encode(value)));
}

/** Constant-time comparison of two strings. */
export function same(a: string, b: string) {
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

export async function makeToken(secret: string, now = Date.now()) {
  const exp = String(now + MAX_AGE_S * 1000);
  return `${exp}.${await sign(exp, secret)}`;
}

export async function verifyToken(token: string | undefined, secret: string | undefined) {
  if (!token || !secret) return false;
  const [exp, mac] = token.split(".");
  if (!exp || !mac || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  return same(mac, await sign(exp, secret));
}
