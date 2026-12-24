// Panelin verisi: tek bir Durable Object içinde SQLite.
// Kayıtlar "items" tablosunda (tür + JSON), kapak görselleri "images" tablosunda tutulur.
import { DurableObject } from "cloudflare:workers";

const KINDS = new Set(["post", "idea", "lib", "link", "lead", "note", "month", "settings", "cnote", "dm", "proposal", "asset", "prod", "block", "pstate"]);
// Üretim paneli: içerik (asset, prod, block) Claude'dan gelir, Atakan'ın işaretleri ayrı "pstate" kaydında durur.
// Böylece içerik yenilenince onun işaretleri, sonuçları ve düzenlemeleri kaybolmaz.
const PRODUCTION = new Set(["asset", "prod", "block"]);
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_JSON = 200 * 1024;
const MAX_IMG = 1536 * 1024;
const IMG_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

export class PanelStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS items (
      id TEXT PRIMARY KEY, kind TEXT NOT NULL, data TEXT NOT NULL, updated INTEGER NOT NULL)`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS items_kind ON items(kind)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS images (
      id TEXT PRIMARY KEY, type TEXT NOT NULL, bytes BLOB NOT NULL, updated INTEGER NOT NULL)`);
  }

  allItems(lite = false) {
    const where = lite ? "WHERE kind NOT IN ('asset', 'prod', 'block')" : "";
    return this.sql.exec(`SELECT id, kind, data, updated FROM items ${where} ORDER BY updated`).toArray()
      .map((r) => ({ id: r.id, kind: r.kind, data: JSON.parse(r.data), updated: r.updated }));
  }

  putItem(id, kind, data) {
    if (!ID_RE.test(id)) throw new Error("id");
    if (!KINDS.has(kind)) throw new Error("kind");
    const text = JSON.stringify(data ?? {});
    if (text.length > MAX_JSON) throw new Error("size");
    const updated = Date.now();
    this.sql.exec(
      "INSERT INTO items (id, kind, data, updated) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, data=excluded.data, updated=excluded.updated",
      id, kind, text, updated,
    );
    return updated;
  }

  // Claude'un bıraktığı üretim paketi. Üretim içeriği yenilenir; gönderiler yalnız yoksa eklenir
  // ve her zaman "onay bekliyor" olarak açılır. Var olan gönderiye, karara ya da işarete dokunmaz.
  bulkProduction(body) {
    const out = { imported: 0, skipped: 0 };
    const kindOf = (id) => this.sql.exec("SELECT kind FROM items WHERE id = ?", id).toArray()[0]?.kind;
    this.ctx.storage.transactionSync(() => {
      for (const it of Array.isArray(body.items) ? body.items : []) {
        const id = String(it?.id || ""); const kind = String(it?.kind || "");
        const data = it?.data;
        if (!ID_RE.test(id) || !data || typeof data !== "object" || Array.isArray(data)) { out.skipped++; continue; }
        const cur = kindOf(id);
        if (PRODUCTION.has(kind) && (!cur || cur === kind)) { this.putItem(id, kind, data); out.imported++; }
        else if (kind === "post" && !cur) {
          const stage = ["fikir", "metin", "cekilecek", "kurguda", "hazir"].includes(data.stage) ? data.stage : "fikir";
          this.putItem(id, "post", { ...data, stage, decision: "bekliyor", approval: true, stageBy: "claude", stageAt: Date.now() });
          out.imported++;
        } else out.skipped++;
      }
      for (const id of Array.isArray(body.remove) ? body.remove : []) {
        if (ID_RE.test(String(id)) && PRODUCTION.has(kindOf(String(id)))) this.sql.exec("DELETE FROM items WHERE id = ?", String(id));
      }
    });
    return out;
  }

  async fetch(request) {
    const url = new URL(request.url);
    const parts = url.pathname.replace(/^\/api\/panel\//, "").split("/");
    const [section, id] = parts;
    try {
      if (section === "data" && request.method === "GET") {
        return json({ items: this.allItems(url.searchParams.get("lite") === "1") });
      }

      if (section === "production" && request.method === "POST") return json(this.bulkProduction(await request.json()));

      if (section === "items" && id) {
        if (!ID_RE.test(id)) return json({ error: "id" }, 400);
        if (request.method === "PUT") {
          const body = await request.json();
          const updated = this.putItem(id, body.kind, body.data);
          return json({ id, updated });
        }
        if (request.method === "DELETE") {
          this.sql.exec("DELETE FROM items WHERE id = ?", id);
          return json({ id, deleted: true });
        }
      }

      if (section === "img" && id) {
        if (!ID_RE.test(id)) return json({ error: "id" }, 400);
        if (request.method === "GET") {
          const row = this.sql.exec("SELECT type, bytes FROM images WHERE id = ?", id).toArray()[0];
          if (!row) return new Response("yok", { status: 404 });
          return new Response(row.bytes, { headers: { "content-type": row.type } });
        }
        if (request.method === "PUT") {
          const type = (request.headers.get("content-type") || "").split(";")[0].trim();
          if (!IMG_TYPES.has(type)) return json({ error: "type" }, 415);
          const bytes = await request.arrayBuffer();
          if (!bytes.byteLength || bytes.byteLength > MAX_IMG) return json({ error: "size" }, 413);
          this.sql.exec(
            "INSERT INTO images (id, type, bytes, updated) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET type=excluded.type, bytes=excluded.bytes, updated=excluded.updated",
            id, type, bytes, Date.now(),
          );
          return json({ id, url: `/api/panel/img/${id}` });
        }
        if (request.method === "DELETE") {
          this.sql.exec("DELETE FROM images WHERE id = ?", id);
          return json({ id, deleted: true });
        }
      }

      // Instagram'dan gelen DM ve yorumlar (sadece Worker'ın webhook'u yazar).
      if (section === "inbox" && request.method === "POST") {
        const body = await request.json();
        let added = 0;
        for (const ev of Array.isArray(body.events) ? body.events : []) {
          const id = String(ev.id || "");
          if (!ID_RE.test(id)) continue;
          const exists = this.sql.exec("SELECT 1 FROM items WHERE id = ?", id).toArray().length;
          if (exists) continue;
          this.putItem(id, "dm", { ...ev.data, read: false });
          added++;
        }
        return json({ added });
      }

      if (section === "export" && request.method === "GET") {
        const images = this.sql.exec("SELECT id, type, bytes FROM images").toArray().map((r) => {
          const arr = new Uint8Array(r.bytes);
          let bin = "";
          for (let i = 0; i < arr.length; i += 0x8000) bin += String.fromCharCode(...arr.subarray(i, i + 0x8000));
          return { id: r.id, type: r.type, b64: btoa(bin) };
        });
        return new Response(JSON.stringify({ version: 1, exported: new Date().toISOString(), items: this.allItems(), images }), {
          headers: {
            "content-type": "application/json",
            "content-disposition": `attachment; filename="gayetbasit-panel-${new Date().toISOString().slice(0, 10)}.json"`,
          },
        });
      }

      if (section === "import" && request.method === "POST") {
        const body = await request.json();
        const items = Array.isArray(body.items) ? body.items : [];
        const images = Array.isArray(body.images) ? body.images : [];
        let count = 0;
        this.ctx.storage.transactionSync(() => {
          if (body.replace === true) {
            this.sql.exec("DELETE FROM items");
            this.sql.exec("DELETE FROM images");
          }
          for (const it of items) {
            this.putItem(String(it.id), String(it.kind), it.data);
            count++;
          }
          for (const im of images) {
            if (!ID_RE.test(String(im.id)) || !IMG_TYPES.has(im.type)) continue;
            const bin = atob(String(im.b64 || ""));
            if (!bin.length || bin.length > MAX_IMG) continue;
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            this.sql.exec(
              "INSERT INTO images (id, type, bytes, updated) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET type=excluded.type, bytes=excluded.bytes, updated=excluded.updated",
              im.id, im.type, bytes.buffer, Date.now(),
            );
          }
        });
        return json({ imported: count });
      }

      return json({ error: "not-found" }, 404);
    } catch (e) {
      return json({ error: String(e.message || e) }, 400);
    }
  }
}
