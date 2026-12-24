// Gayet Basit sitesi: statik sayfalar + Instagram akışı + özel içerik paneli.
//
// /api/instagram : Instagram ızgarasındaki ilk 3 gönderiyi sunar. Saatte bir yenilenir.
//   Gerekli gizli anahtar: IG_TOKEN (Cloudflare > Settings > Variables and secrets).
//   İsteğe bağlı: PINNED_IDS = "gonderiId1,gonderiId2" (sabitlemek istediklerin başa gelir).
//
// Panel (PANEL_HOST üzerinde) : Sadece Cloudflare Access ile giriş yapan kişiye açık.
//   ACCESS_TEAM : Zero Trust takım adı (xxx.cloudflareaccess.com içindeki xxx)
//   ACCESS_AUD  : Access uygulamasının "Application Audience (AUD) Tag" değeri
//   İsteğe bağlı gizli anahtar PANEL_EMAIL : girişe izin verilen tek e-posta.
//   Bu değerler yoksa panel herkese kapalı kalır.
//   PANEL_HOST : panelin kendi alan adı (panel.gayetbasit.com). Panel sadece orada açılır,
//   ana sitede /panel ve /api/panel adresleri yoktur (404).
import { PanelStore } from "./panel-store.js";
import { checkAccess } from "./access.js";
import { metaWebhook } from "./meta.js";
import { runBridge } from "./bridge.js";

export { PanelStore };

const API = "https://graph.facebook.com/v21.0";
const FIELDS = "id,media_type,media_url,thumbnail_url,permalink,caption,timestamp";

async function loadFeed(env, n = 3) {
  if (!env.IG_TOKEN) throw new Error("IG_TOKEN tanımlı değil");
  const url = `${API}/${env.IG_USER_ID}/media?fields=${FIELDS}&limit=30&access_token=${encodeURIComponent(env.IG_TOKEN)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Instagram API ${res.status}`);
  const { data = [] } = await res.json();
  const pinned = (env.PINNED_IDS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const byId = new Map(data.map((m) => [m.id, m]));
  // Sabitlenen gönderiler eski olabilir; listede yoksa tek tek çek.
  const head = (await Promise.all(pinned.map(async (id) => {
    if (byId.has(id)) return byId.get(id);
    const r = await fetch(`${API}/${id}?fields=${FIELDS}&access_token=${encodeURIComponent(env.IG_TOKEN)}`);
    return r.ok ? r.json() : null;
  }))).filter(Boolean);
  const rest = data.filter((m) => !pinned.includes(m.id));
  return [...head, ...rest]
    .map((m) => ({
      id: m.id,
      type: m.media_type,
      image: m.media_type === "VIDEO" ? m.thumbnail_url : m.media_url,
      link: m.permalink,
      caption: (m.caption || "").split("\n")[0].slice(0, 120),
    }))
    .filter((m) => m.image)
    .slice(0, n);
}

async function instagram(request, env, ctx) {
  const url = new URL(request.url);
  const cache = caches.default;
  const n = url.searchParams.get("n") === "12" ? 12 : 3; // ana sayfa 3, Paylaşımlar 12
  const key = new Request(url.origin + "/api/instagram?v=3&n=" + n + "&p=" + encodeURIComponent(env.PINNED_IDS || ""));
  const hit = await cache.match(key);
  if (hit) return hit;
  try {
    const body = JSON.stringify({ posts: await loadFeed(env, n) });
    const res = new Response(body, {
      headers: { "content-type": "application/json", "cache-control": "public, max-age=300, s-maxage=3600" },
    });
    ctx.waitUntil(cache.put(key, res.clone()));
    return res;
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e.message) }), {
      status: 502,
      headers: { "content-type": "application/json", "cache-control": "no-store" },
    });
  }
}

const PRIVATE_HEADERS = {
  "cache-control": "no-store, private",
  "x-robots-tag": "noindex, nofollow",
  "x-frame-options": "DENY",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
};

function withHeaders(res) {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(PRIVATE_HEADERS)) out.headers.set(k, v);
  return out;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", ...PRIVATE_HEADERS } });
}

const langOf = (request) => (/(?:^|;\s*)gb_lang=en/.test(request.headers.get("cookie") || "") ? "en" : "tr");

function lockedPage(request, status, kind) {
  const en = langOf(request) === "en";
  const t = {
    kicker: en ? "Private area" : "Özel alan",
    title: kind === "locked" ? (en ? "PANEL LOCKED." : "PANEL KİLİTLİ.") : (en ? "THIS IS PRIVATE." : "BURASI ÖZEL."),
    text: kind === "locked" ? (en ? "SIGN-IN ISN'T OPEN YET." : "GİRİŞ HENÜZ AÇILMADI.") : (en ? "YOU NEED TO SIGN IN." : "GİRİŞ YAPMAN GEREK."),
  };
  const html = `<!DOCTYPE html><html lang="${en ? "en" : "tr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Panel | GAYET BASİT</title><link href="https://fonts.googleapis.com/css2?family=Anton&family=Archivo+Black&family=Crimson+Text:ital,wght@1,600&display=swap" rel="stylesheet"><link rel="stylesheet" href="/styles.css?v=2"></head><body><main class="hero"><p class="kicker">${t.kicker}</p><h1><span class="s s-cream">${t.title}</span><span class="s s-ink">${t.text}</span></h1></main></body></html>`;
  return new Response(html, { status, headers: { "content-type": "text/html; charset=utf-8", ...PRIVATE_HEADERS } });
}

async function panel(request, env, url) {
  const isApi = url.pathname.startsWith("/api/panel/");
  const auth = await checkAccess(request, env);
  if (!auth.ok) {
    if (isApi) return json({ error: auth.reason }, auth.status);
    return lockedPage(request, auth.status, auth.status === 503 ? "locked" : "private");
  }
  if (isApi) {
    // Yazma isteklerinde başka siteden gelen istekleri reddet.
    if (request.method !== "GET" && request.method !== "HEAD") {
      const origin = request.headers.get("origin");
      if (origin && origin !== url.origin) return json({ error: "origin" }, 403);
      if (request.headers.get("x-panel") !== "1") return json({ error: "header" }, 403);
    }
    if (url.pathname === "/api/panel/me") return json({ email: auth.email || null });
    if (url.pathname === "/api/panel/sync" && request.method === "POST") return json(await runBridge(env));
    const stub = env.PANEL.get(env.PANEL.idFromName("main"));
    return withHeaders(await stub.fetch(request));
  }
  // Panel alan adında kök adres panelin kendisi.
  if (url.pathname === "/" && isPanelHost(url, env)) {
    return withHeaders(await env.ASSETS.fetch(new Request(url.origin + "/panel/", request)));
  }
  if (url.pathname === "/panel") return Response.redirect(url.origin + "/panel/", 302);
  return withHeaders(await env.ASSETS.fetch(request));
}

async function notFound(request, env, url) {
  const res = await env.ASSETS.fetch(new Request(url.origin + "/__yok__", { headers: request.headers }));
  return new Response(res.body, { status: 404, headers: res.headers });
}

const panelHost = (env) => String(env.PANEL_HOST || "").trim().toLowerCase();
const isPanelHost = (url, env) => !!panelHost(env) && url.hostname === panelHost(env);
const isPanelPath = (p) => p === "/panel" || p.startsWith("/panel/") || p.startsWith("/api/panel/");

export default {
  // Claude köprüsü 10 dakikada bir eşitlenir (wrangler.jsonc > triggers).
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runBridge(env));
  },

  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const p = url.pathname;

    // panel.gayetbasit.com: sadece panel. Herkese açık sitenin sayfaları burada açılmaz.
    if (isPanelHost(url, env)) {
      if (p === "/styles.css" || p === "/assets/favicon.svg") return env.ASSETS.fetch(request);
      if (p === "/" || isPanelPath(p)) return panel(request, env, url);
      return new Response(langOf(request) === "en" ? "Not found" : "Bulunamadı", { status: 404, headers: { "content-type": "text/plain; charset=utf-8", "x-robots-tag": "noindex, nofollow" } });
    }

    // Ana sitede panel yok: bu adresler sıradan bir olmayan sayfa gibi 404 döner.
    if (isPanelPath(p)) return notFound(request, env, url);
    if (p === "/api/instagram") return instagram(request, env, ctx);
    if (p === "/api/meta/webhook") return metaWebhook(request, env);
    return env.ASSETS.fetch(request);
  },
};
