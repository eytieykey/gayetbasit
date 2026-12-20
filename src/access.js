// Cloudflare Access girişini doğrular.
// Access önünde dursa bile Worker her istekte imzalı jetonu kendisi kontrol eder;
// böylece workers.dev adresinden ya da yanlış bir ayardan panele kimse giremez.

const keyCache = new Map(); // team -> { at, keys: Map(kid -> CryptoKey) }
const KEY_TTL = 60 * 60 * 1000;

function b64urlToBytes(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function b64urlJson(s) {
  return JSON.parse(new TextDecoder().decode(b64urlToBytes(s)));
}

export async function importJwks(jwks) {
  const keys = new Map();
  for (const k of jwks.keys || []) {
    if (k.kty !== "RSA" || !k.kid) continue;
    const key = await crypto.subtle.importKey(
      "jwk",
      { kty: "RSA", n: k.n, e: k.e, alg: "RS256", ext: true },
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"],
    );
    keys.set(k.kid, key);
  }
  return keys;
}

async function teamKeys(team, force = false) {
  const hit = keyCache.get(team);
  if (!force && hit && Date.now() - hit.at < KEY_TTL) return hit.keys;
  const res = await fetch(`https://${team}.cloudflareaccess.com/cdn-cgi/access/certs`);
  if (!res.ok) throw new Error("certs " + res.status);
  const keys = await importJwks(await res.json());
  keyCache.set(team, { at: Date.now(), keys });
  return keys;
}

// Saf doğrulama: imza, süre, aud ve iss. Geçerliyse jetonun içeriğini döner, değilse null.
export async function verifyJwt(token, { keys, auds, issuer, now = Date.now() / 1000 }) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) return null;
  let header, payload;
  try {
    header = b64urlJson(parts[0]);
    payload = b64urlJson(parts[1]);
  } catch {
    return null;
  }
  if (header.alg !== "RS256") return null;
  const key = keys.get(header.kid);
  if (!key) return null;
  const ok = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    key,
    b64urlToBytes(parts[2]),
    new TextEncoder().encode(parts[0] + "." + parts[1]),
  );
  if (!ok) return null;
  if (typeof payload.exp !== "number" || payload.exp < now - 30) return null;
  if (typeof payload.nbf === "number" && payload.nbf > now + 30) return null;
  if (issuer && payload.iss !== issuer) return null;
  const tokenAuds = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!tokenAuds.some((a) => auds.includes(a))) return null;
  return payload;
}

function tokenFrom(request) {
  const h = request.headers.get("cf-access-jwt-assertion");
  if (h) return h;
  const cookie = request.headers.get("cookie") || "";
  const m = cookie.match(/(?:^|;\s*)CF_Authorization=([^;]+)/);
  return m ? m[1] : null;
}

export async function checkAccess(request, env) {
  const team = String(env.ACCESS_TEAM || "").trim().toLowerCase();
  const auds = String(env.ACCESS_AUD || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!/^[a-z0-9-]+$/.test(team) || !auds.length) return { ok: false, status: 503, reason: "locked" };
  const token = tokenFrom(request);
  if (!token) return { ok: false, status: 403, reason: "no-token" };
  const issuer = `https://${team}.cloudflareaccess.com`;
  let payload;
  try {
    let keys = await teamKeys(team);
    payload = await verifyJwt(token, { keys, auds, issuer });
    if (!payload) {
      // Anahtarlar yenilenmiş olabilir; bir kez tazele.
      let kid = null;
      try { kid = b64urlJson(token.split(".")[0]).kid; } catch {}
      if (kid && !keys.has(kid)) {
        keys = await teamKeys(team, true);
        payload = await verifyJwt(token, { keys, auds, issuer });
      }
    }
  } catch {
    return { ok: false, status: 503, reason: "certs" };
  }
  if (!payload) return { ok: false, status: 403, reason: "bad-token" };
  const email = String(payload.email || "").toLowerCase();
  const allowed = String(env.PANEL_EMAIL || "").trim().toLowerCase();
  if (allowed && email !== allowed) return { ok: false, status: 403, reason: "email" };
  if (!email) return { ok: false, status: 403, reason: "no-email" };
  return { ok: true, email };
}
