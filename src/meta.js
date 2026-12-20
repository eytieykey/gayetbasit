// Instagram (Meta) webhook: gelen DM ve yorumları panele yazar.
// Panel hiçbir DM'yi kendisi göndermez; yanıtlar Atakan'ın onayıyla, Instagram'dan gider.
//
// Gizli anahtarlar (Cloudflare > Settings > Variables and secrets, Atakan girer):
//   META_VERIFY_TOKEN : Meta'daki webhook ayarına yazdığı doğrulama kelimesiyle aynı
//   META_APP_SECRET   : Meta uygulamasının "App secret" değeri (imza kontrolü için)

const enc = new TextEncoder();

async function hmacHex(secret, text) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(text));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

async function idFor(prefix, raw) {
  const h = await crypto.subtle.digest("SHA-256", enc.encode(String(raw)));
  return prefix + "_" + [...new Uint8Array(h)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const clip = (s, n) => String(s ?? "").slice(0, n);

// Meta'nın gönderdiği gövdeden panel kayıtları çıkarır.
export async function eventsFrom(payload) {
  const out = [];
  for (const entry of Array.isArray(payload?.entry) ? payload.entry : []) {
    for (const m of Array.isArray(entry.messaging) ? entry.messaging : []) {
      const msg = m.message;
      if (!msg || !msg.mid) continue;
      out.push({
        id: await idFor("dm", msg.mid),
        data: {
          source: "dm",
          outgoing: !!msg.is_echo,
          senderId: clip(m.sender?.id, 64),
          recipientId: clip(m.recipient?.id, 64),
          text: clip(msg.text, 4000),
          attachments: (Array.isArray(msg.attachments) ? msg.attachments : []).slice(0, 5).map((a) => ({ type: clip(a.type, 20) })),
          time: Number(m.timestamp) || Date.now(),
        },
      });
    }
    for (const ch of Array.isArray(entry.changes) ? entry.changes : []) {
      if (ch.field !== "comments" && ch.field !== "live_comments") continue;
      const v = ch.value || {};
      if (!v.id) continue;
      out.push({
        id: await idFor("cm", v.id),
        data: {
          source: "comment",
          outgoing: false,
          senderId: clip(v.from?.id, 64),
          username: clip(v.from?.username, 64),
          mediaId: clip(v.media?.id, 64),
          text: clip(v.text, 4000),
          attachments: [],
          time: (Number(entry.time) || Math.floor(Date.now() / 1000)) * 1000,
        },
      });
    }
  }
  return out;
}

export async function metaWebhook(request, env) {
  const url = new URL(request.url);
  const plain = (body, status) => new Response(body, { status, headers: { "content-type": "text/plain", "cache-control": "no-store" } });

  if (request.method === "GET") {
    const ok = env.META_VERIFY_TOKEN
      && url.searchParams.get("hub.mode") === "subscribe"
      && safeEqual(String(url.searchParams.get("hub.verify_token") || ""), String(env.META_VERIFY_TOKEN));
    return ok ? plain(String(url.searchParams.get("hub.challenge") || ""), 200) : plain("forbidden", 403);
  }
  if (request.method !== "POST") return plain("method", 405);
  if (!env.META_APP_SECRET) return plain("not configured", 503);

  const raw = await request.text();
  if (raw.length > 512 * 1024) return plain("too large", 413);
  const sig = String(request.headers.get("x-hub-signature-256") || "");
  const expected = "sha256=" + (await hmacHex(env.META_APP_SECRET, raw));
  if (!safeEqual(sig, expected)) return plain("bad signature", 401);

  let payload;
  try { payload = JSON.parse(raw); } catch { return plain("bad json", 400); }
  const events = await eventsFrom(payload);
  if (events.length) {
    const stub = env.PANEL.get(env.PANEL.idFromName("main"));
    await stub.fetch(new Request("https://panel.internal/api/panel/inbox", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ events }),
    }));
  }
  return plain("EVENT_RECEIVED", 200);
}
