// Claude köprüsü: panel ile özel GitHub deposu arasında eşitleme.
// Anahtarı Claude tutmaz. Panel depoya kendi gizli anahtarıyla yazar,
// Claude depoyu kendi GitHub erişimiyle okur ve claude/gelen/ klasörüne dosya bırakır.
//
// Gizli anahtar (Cloudflare > Settings > Variables and secrets, Atakan girer):
//   GITHUB_TOKEN : sadece köprü deposuna "Contents: Read and write" izni olan anahtar
// Değişken: BRIDGE_REPO = "kullanici/depo"

const KINDS_EDITABLE = new Set(["post", "idea", "lib", "link", "lead", "note", "month"]);
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_FILES = 25;

const enc = new TextEncoder();
const dec = new TextDecoder();
const b64encode = (str) => { const bytes = enc.encode(str); let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(bin); };
const b64decode = (b64) => { const bin = atob(String(b64).replace(/\s/g, "")); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return dec.decode(out); };

function gh(env) {
  const base = `https://api.github.com/repos/${env.BRIDGE_REPO}/contents/`;
  const headers = {
    authorization: `Bearer ${env.GITHUB_TOKEN}`,
    accept: "application/vnd.github+json",
    "user-agent": "gayetbasit-panel",
    "x-github-api-version": "2022-11-28",
  };
  const path = (p) => base + p.split("/").map(encodeURIComponent).join("/");
  return {
    async get(p) {
      const r = await fetch(path(p), { headers });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`GitHub GET ${p} ${r.status}`);
      return r.json();
    },
    // Büyük dosyalar için: içeriği çözmeden, olduğu gibi verir.
    async raw(p) {
      const r = await fetch(path(p), { headers: { ...headers, accept: "application/vnd.github.raw+json" } });
      if (!r.ok) throw new Error(`GitHub RAW ${p} ${r.status}`);
      return r.arrayBuffer();
    },
    async put(p, text, message, sha) {
      const r = await fetch(path(p), { method: "PUT", headers, body: JSON.stringify({ message, content: b64encode(text), ...(sha ? { sha } : {}) }) });
      if (!r.ok) throw new Error(`GitHub PUT ${p} ${r.status}`);
    },
    async del(p, message, sha) {
      const r = await fetch(path(p), { method: "DELETE", headers, body: JSON.stringify({ message, sha }) });
      if (!r.ok && r.status !== 404) throw new Error(`GitHub DELETE ${p} ${r.status}`);
    },
  };
}

// Git'in dosya kimliği. GitHub 1 MB üstü dosyada içeriği boş döndürdüğü için karşılaştırma bununla yapılır.
async function blobSha(text) {
  const body = enc.encode(text); const head = enc.encode(`blob ${body.length}\0`);
  const all = new Uint8Array(head.length + body.length); all.set(head); all.set(body, head.length);
  return [...new Uint8Array(await crypto.subtle.digest("SHA-1", all))].map((x) => x.toString(16).padStart(2, "0")).join("");
}

async function writeIfChanged(api, path, text, message) {
  const cur = await api.get(path);
  if (cur && cur.sha === await blobSha(text)) return false;
  await api.put(path, text, message, cur?.sha);
  return true;
}

function summary(items, media = null, igError = "") {
  const by = (k) => items.filter((i) => i.kind === k);
  const fmt = (t) => new Date(t).toISOString().replace("T", " ").slice(0, 16) + " UTC";
  const today = new Date().toISOString().slice(0, 10);
  const week = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const dms = by("dm").filter((m) => !m.data.read && !m.data.outgoing).sort((a, b) => (b.data.time || 0) - (a.data.time || 0));
  const notes = by("cnote").filter((n) => n.data.status === "yeni" && n.data.from !== "claude").sort((a, b) => (a.data.created || 0) - (b.data.created || 0));
  const upcoming = by("post").filter((p) => p.data.date && p.data.date >= today && p.data.date <= week).sort((a, b) => (a.data.date + (a.data.time || "")).localeCompare(b.data.date + (b.data.time || "")));
  const decisionOf = (d) => d.decision || (d.approval ? "bekliyor" : (d.stage === "planlandi" || d.stage === "yayinda" ? "onaylandi" : "bekliyor"));
  const waiting = by("post").filter((p) => p.data.stage !== "yayinda" && decisionOf(p.data) === "bekliyor");
  const decided = by("post").filter((p) => p.data.decidedAt && p.data.decidedAt >= Date.now() - 7 * 864e5 && decisionOf(p.data) !== "bekliyor").sort((a, b) => b.data.decidedAt - a.data.decidedAt);
  const one = (s) => String(s || "").replace(/\s+/g, " ").slice(0, 280);
  const lines = [
    "# Panel özeti",
    "",
    "Bu dosyayı panel kendisi yazar. Elle değiştirme; değişiklikleri claude/gelen/ klasörüne bırak (README.md).",
    "",
    `## Okunmamış DM ve yorumlar (${dms.length})`,
    ...dms.slice(0, 30).map((m) => `- ${m.id} · ${m.data.source === "comment" ? "yorum" : "DM"} · ${m.data.username ? "@" + m.data.username : "#" + String(m.data.senderId || "").slice(-6)} · ${fmt(m.data.time || m.updated)}: ${one(m.data.text)}`),
    "",
    `## Claude'a yeni notlar (${notes.length})`,
    ...notes.map((n) => `- ${n.id}${n.data.postId ? " (gönderi " + n.data.postId + ")" : ""}: ${one(n.data.text)}`),
    "",
    `## Önümüzdeki 7 gün (${upcoming.length})`,
    ...upcoming.map((p) => `- ${p.id} · ${p.data.date} ${p.data.time || ""} · ${p.data.stage || ""} (${p.data.stageBy || "-"}) · ${decisionOf(p.data)} · ${one(p.data.title)}`),
    "",
    `## Onay bekleyen gönderiler (${waiting.length})`,
    ...waiting.map((p) => `- ${p.id} · ${p.data.date || "tarihsiz"} · ${one(p.data.title)}`),
    "",
    ...(() => {
      const ps = by("pstate").filter((x) => x.data.onay || x.data.not || Object.keys(x.data.done || {}).length || Object.keys(x.data.harcanan || {}).length);
      const sum = (o) => Object.values(o || {}).reduce((a, b) => a + (Number(b) || 0), 0);
      return [
        `## Üretim paneli (${ps.length})`,
        ...ps.map((x) => `- ${x.id.replace(/^ps_/, "")} · ${Object.values(x.data.done || {}).filter(Boolean).length} adım bitti · harcanan ${sum(x.data.harcanan)} · ${x.data.onay ? `kredi onayı ${x.data.onay.kredi} (${fmt(x.data.onay.at)})` : "kredi onayı yok"}${x.data.not ? " · not: " + one(x.data.not) : ""}`),
        "",
      ];
    })(),
    `## Instagram'da son paylaşımlar (${media ? media.length : 0})${igError ? " · hata: " + igError : ""}`,
    ...(media || []).slice(0, 15).map((m) => {
      const p = items.find((i) => i.kind === "post" && i.data.igId === m.id);
      return `- ${fmt(m.at)} · ${p ? p.id : "panelde eşleşmedi"} · ${one(m.head)}`;
    }),
    "",
    `## Atakan'ın onay kararları, son 7 gün (${decided.length})`,
    ...decided.map((p) => `- ${fmt(p.data.decidedAt)} · ${decisionOf(p.data) === "onaylandi" ? "ONAYLANDI" : "REDDEDİLDİ"} · ${p.id} · ${p.data.date || "tarihsiz"} ${p.data.time || ""} · ${one(p.data.title)}`),
    "",
  ];
  return lines.join("\n");
}

// claude/gelen/ içindeki bir dosyayı panel kaydına çevirir. Gönderi ve diğer içerik
// değişiklikleri doğrudan uygulanmaz, "Claude'dan gelenler" listesine öneri olarak düşer.
function toActions(obj, items) {
  const list = Array.isArray(obj) ? obj : [obj];
  const byId = new Map(items.map((i) => [i.id, i]));
  const out = [];
  for (const a of list.slice(0, 50)) {
    if (!a || typeof a !== "object") continue;
    const text = (v, n) => String(v ?? "").slice(0, n);
    if (a.type === "note-reply" && ID_RE.test(String(a.noteId)) && byId.get(a.noteId)?.kind === "cnote") {
      const n = byId.get(a.noteId);
      out.push({ id: n.id, kind: "cnote", data: { ...n.data, reply: text(a.reply, 8000), status: n.data.status === "yapildi" ? "yapildi" : "okundu", repliedAt: Date.now() } });
    } else if (a.type === "message") {
      out.push({ id: "cnote_c" + crypto.randomUUID().replace(/-/g, "").slice(0, 15), kind: "cnote", data: { from: "claude", text: text(a.text, 8000), postId: ID_RE.test(String(a.postId || "")) ? a.postId : "", status: "yeni", created: Date.now() } });
    } else if (a.type === "dm-draft" && ID_RE.test(String(a.dmId)) && byId.get(a.dmId)?.kind === "dm") {
      const m = byId.get(a.dmId);
      out.push({ id: m.id, kind: "dm", data: { ...m.data, suggested: text(a.draft, 2000) } });
    } else if (a.type === "stage" && ID_RE.test(String(a.postId)) && byId.get(a.postId)?.kind === "post" && ["planlandi", "yayinda"].includes(a.stage)) {
      const p = byId.get(a.postId);
      const link = /^https:\/\/www\.instagram\.com\/(p|reel)\/[A-Za-z0-9_-]+\/?$/.test(String(a.igLink || "")) ? a.igLink : "";
      const patch = { stage: a.stage, ...(link ? { igLink: link } : {}) };
      if (p.data.stageBy === "atakan") {
        out.push({ id: "prop_" + crypto.randomUUID().replace(/-/g, "").slice(0, 16), kind: "proposal", data: { kind: "post", targetId: p.id, newId: "", data: { ...patch, stageBy: "claude", stageAt: Date.now() }, summary: text(a.summary || "Aşama önerisi: " + a.stage, 500), status: "bekliyor", created: Date.now() } });
      } else {
        out.push({ id: p.id, kind: "post", data: { ...p.data, ...patch, stageBy: "claude", stageAt: Date.now() } });
      }
    } else if (a.type === "upsert" && (KINDS_EDITABLE.has(a.kind) || (a.kind === "settings" && a.id === "rules")) && a.data && typeof a.data === "object" && !Array.isArray(a.data)) {
      const validId = ID_RE.test(String(a.id || "")) && a.id !== "bridge" && a.id !== "settings";
      const cur = validId ? byId.get(a.id) : null;
      if (cur && cur.kind !== a.kind) continue;
      const target = cur ? a.id : "";
      const newId = !cur && validId ? a.id : "";
      const size = JSON.stringify(a.data).length;
      if (size > 100000) continue;
      out.push({ id: "prop_" + crypto.randomUUID().replace(/-/g, "").slice(0, 16), kind: "proposal", data: { kind: a.kind, targetId: target, newId, data: a.data, summary: text(a.summary, 500), status: "bekliyor", created: Date.now() } });
    }
  }
  return out;
}

// ---------- Instagram doğrulaması ----------
// Gönderinin gerçekten yayınlandığını Instagram'ın kendi listesinden kontrol eder.
// Eşleşme: açıklamanın ilk 40 harf/rakamı aynı, paylaşım zamanı gönderi tarihinin 1 gün öncesi ile 3 gün sonrası arasında.
// Atakan aşamayı paylaşımdan SONRA elle değiştirdiyse onun seçimi kalır.
const normCap = (t) => String(t || "").toLocaleLowerCase("tr").replace(/[^\p{L}\p{N}]+/gu, "").slice(0, 40);
async function igMedia(env) {
  if (!env.IG_TOKEN || !env.IG_USER_ID) return null;
  const r = await fetch(`https://graph.facebook.com/v21.0/${env.IG_USER_ID}/media?fields=id,permalink,caption,timestamp&limit=50&access_token=${encodeURIComponent(env.IG_TOKEN)}`);
  if (!r.ok) throw new Error(`Instagram ${r.status}`);
  const { data = [] } = await r.json();
  return data.map((m) => ({ id: m.id, link: m.permalink, cap: normCap(m.caption), at: Date.parse(m.timestamp) || 0, head: String(m.caption || "").split("\n")[0].slice(0, 80) }));
}
function igUpdates(items, media) {
  const out = [];
  if (!media || !media.length) return out;
  const used = new Set(items.filter((i) => i.kind === "post" && i.data.igId).map((i) => i.data.igId));
  for (const p of items.filter((i) => i.kind === "post")) {
    const d = p.data; const key = normCap(d.caption);
    if (key.length < 20 || !d.date) continue;
    const day = Date.parse(d.date + "T00:00:00+03:00");
    const m = media.find((x) => x.cap === key && x.at >= day - 864e5 && x.at <= day + 3 * 864e5 && !used.has(x.id));
    if (!m) continue;
    used.add(m.id);
    const decided = d.decision === "reddedildi";
    if (d.stage === "yayinda") {
      if (!d.igLink || !d.publishedAt) out.push({ id: p.id, data: { ...d, igLink: d.igLink || m.link, publishedAt: d.publishedAt || m.at, igId: m.id } });
      continue;
    }
    if (decided) continue;
    if (d.stageBy === "atakan" && (d.stageAt || 0) > m.at) continue;
    out.push({ id: p.id, data: { ...d, stage: "yayinda", stageBy: "instagram", stageAt: Date.now(), igLink: d.igLink || m.link, publishedAt: m.at, igId: m.id } });
  }
  return out;
}

export async function runBridge(env) {
  const stub = env.PANEL.get(env.PANEL.idFromName("main"));
  const call = (path, init) => stub.fetch(new Request("https://panel.internal/api/panel/" + path, init));
  const saveStatus = (data) => call("items/bridge", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "settings", data }) });

  // 0) Instagram doğrulaması (köprü deposu olmasa da çalışır).
  let media = null; let igError = "";
  try {
    media = await igMedia(env);
    if (media) {
      const { items } = await (await call("data?lite=1")).json();
      for (const u of igUpdates(items, media)) await call("items/" + u.id, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "post", data: u.data }) });
    }
  } catch (e) { igError = String(e.message || e).slice(0, 120); }

  if (!env.GITHUB_TOKEN || !env.BRIDGE_REPO) {
    await saveStatus({ configured: false, lastRun: Date.now(), igError });
    return { ok: false, reason: "not-configured" };
  }
  const api = gh(env);
  const started = Date.now();
  let imported = 0;
  try {
    let { items } = await (await call("data?lite=1")).json();

    // 1a) Claude'dan gelen görseller (claude/gelen/img/<kimlik>.jpg|png|webp, en fazla 1 MB).
    const imgDir = await api.get("claude/gelen/img");
    const IMG_EXT = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
    for (const f of (Array.isArray(imgDir) ? imgDir : []).filter((x) => x.type === "file").slice(0, MAX_FILES)) {
      const m = /^([A-Za-z0-9_-]{1,64})\.(jpg|jpeg|png|webp)$/i.exec(f.name);
      const file = await api.get(f.path);
      if (m && file && file.content) {
        const bin = atob(String(file.content).replace(/\s/g, ""));
        const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const res = await call("img/" + m[1], { method: "PUT", headers: { "content-type": IMG_EXT[m[2].toLowerCase()] }, body: bytes });
        if (res.ok) imported++;
      }
      if (file) await api.del(f.path, `Panel aldı: ${f.name}`, file.sha);
    }

    // 1b) Claude'dan gelen kayıt dosyaları.
    const dir = await api.get("claude/gelen");
    const files = (Array.isArray(dir) ? dir : []).filter((f) => f.type === "file" && f.name.endsWith(".json")).slice(0, MAX_FILES);
    for (const f of files) {
      const file = await api.get(f.path);
      let actions = [];
      try { actions = toActions(JSON.parse(b64decode(file.content)), items); } catch { actions = []; }
      for (const a of actions) {
        await call("items/" + a.id, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: a.kind, data: a.data }) });
        imported++;
      }
      await api.del(f.path, `Panel aldı: ${f.name}`, file.sha);
    }

    // 1c) Üretim paneli paketleri (claude/gelen/uretim/*.json): { items: [...], remove: [...] }.
    const pdir = await api.get("claude/gelen/uretim");
    for (const f of (Array.isArray(pdir) ? pdir : []).filter((x) => x.type === "file" && x.name.endsWith(".json")).slice(0, 10)) {
      const res = await call("production", { method: "POST", headers: { "content-type": "application/json" }, body: await api.raw(f.path) });
      if (res.ok) imported += (await res.json()).imported;
      await api.del(f.path, res.ok ? `Panel aldı: ${f.name}` : `Panel okuyamadı: ${f.name}`, f.sha);
    }
    if (imported) ({ items } = await (await call("data?lite=1")).json());

    // 2) Panelin güncel halini depoya yaz (değişmediyse yazmaz).
    const keep = items.filter((i) => i.id !== "bridge").map(({ id, kind, data, updated }) => ({ id, kind, data, updated }));
    await writeIfChanged(api, "panel/veri.json", JSON.stringify({ items: keep }, null, 1) + "\n", "Panel verisi");
    await writeIfChanged(api, "panel/ozet.md", summary(keep, media, igError), "Panel özeti");

    await saveStatus({ configured: true, lastRun: started, ok: true, imported, error: "", igError });
    return { ok: true, imported };
  } catch (e) {
    await saveStatus({ configured: true, lastRun: started, ok: false, imported, error: String(e.message || e).slice(0, 200) });
    return { ok: false, error: String(e.message || e) };
  }
}
