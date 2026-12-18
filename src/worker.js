// Instagram ızgarasındaki ilk 3 gönderiyi sunar. Saatte bir yenilenir.
// Gerekli gizli anahtar: IG_TOKEN (Cloudflare > Settings > Variables and secrets).
// İsteğe bağlı: PINNED_IDS = "gonderiId1,gonderiId2" (sabitlemek istediklerin başa gelir).
const API = "https://graph.facebook.com/v21.0";
const FIELDS = "id,media_type,media_url,thumbnail_url,permalink,caption,timestamp";

async function loadFeed(env) {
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
    .slice(0, 3);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/instagram") return env.ASSETS.fetch(request);
    const cache = caches.default;
    const key = new Request(url.origin + "/api/instagram?v=2&p=" + encodeURIComponent(env.PINNED_IDS || ""));
    const hit = await cache.match(key);
    if (hit) return hit;
    try {
      const body = JSON.stringify({ posts: await loadFeed(env) });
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
  },
};
