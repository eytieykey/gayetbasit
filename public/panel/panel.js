// Gayet Basit içerik paneli. Veriler /api/panel üzerinden, giriş Cloudflare Access ile.
(() => {
  "use strict";

  // ---------- Sabitler ----------
  const STAGES = [
    ["fikir", "Fikir"],
    ["metin", "Metin hazır"],
    ["cekilecek", "Üretilecek"],
    ["kurguda", "Üretildi, kurguda"],
    ["hazir", "Kurgulandı, hazır"],
    ["yayinda", "Yayında"],
  ];
  const TYPES = [
    ["vitrin", "Vitrin"],
    ["nasil", "Nasıl yaptım"],
    ["gundem", "Gündem"],
    ["diger", "Diğer"],
  ];
  const FORMATS = [
    ["reel", "Reel"],
    ["karosel", "Karosel"],
    ["tekli", "Tekli görsel"],
    ["story", "Story"],
  ];
  const AUTOMATION = [
    ["yok", "Yok"],
    ["kurulacak", "Kurulacak"],
    ["hazir", "Kuruldu"],
  ];
  const PLATFORMS = [
    ["instagram", "Instagram"],
    ["tiktok", "TikTok"],
    ["youtube", "YouTube Shorts"],
    ["threads", "Threads"],
    ["linkedin", "LinkedIn"],
    ["pinterest", "Pinterest"],
  ];
  const LIB_CATS = ["Referans", "Karakter", "Mekan", "Obje", "Kıyafet", "Prompt", "Müzik", "Şablon", "Diğer"];
  const LEAD_STATUS = [
    ["taslak", "Taslak"],
    ["hazir", "Hazır"],
    ["yayinda", "Sitede"],
  ];
  const STRATEGY = [
    ["hedefler", "Hedefler", "Kasım 2027 hedefleri, ara hedefler, ölçütler."],
    ["kitle", "Kitle", "Kimin için üretiyoruz, ne arıyorlar, neden takip ederler."],
    ["karisim", "İçerik karışımı", "Vitrin, nasıl yaptım ve gündem oranları; hangi gün hangisi."],
    ["seriler", "Seriler", "Sektör serileri, hayali markalar, sıra."],
    ["ton", "Ses ve ton", "Nasıl konuşuyoruz, caption kuralları, dil."],
    ["gorsel", "Görsel dil", "Renkler, kapak düzeni, yazı kullanımı."],
    ["ritim", "Yayın ritmi", "Haftada kaç gönderi, saatler, story planı."],
    ["kurallar", "Kurallar", "Asla yapmadıklarımız, dikkat edilecekler."],
  ];
  const DEFAULT_SETTINGS = {
    series: ["Kahve", "Tatil", "Giyim", "Takı", "Emlak"],
    defaultTime: "19:00",
    mix: { vitrin: 60, nasil: 30, gundem: 10 },
  };
  const WD = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
  const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

  // ---------- Durum ----------
  const state = { items: new Map(), email: null, weekStart: null, monthCursor: null, libFilter: "", feedOnlyIg: true, prodFilter: "" };
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const label = (list, key) => (list.find((x) => x[0] === key) || [null, key || ""])[1];
  const uid = (p) => p + "_" + (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, "").slice(0, 16) : Math.random().toString(36).slice(2, 18));
  const safeUrl = (u) => (/^https?:\/\//i.test(String(u || "").trim()) ? String(u).trim() : "");

  // ---------- Tarih ----------
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const mondayOf = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const w = (x.getDay() + 6) % 7; return addDays(x, -w); };
  const todayStr = () => ymd(new Date());
  const niceDate = (s) => { if (!s) return "Tarih yok"; const d = parse(s); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${WD[(d.getDay() + 6) % 7]}`; };

  // ---------- Sunucu ----------
  async function api(path, opts = {}) {
    const headers = { "x-panel": "1" };
    let body = opts.body;
    if (body !== undefined && !(body instanceof Blob)) { headers["content-type"] = "application/json"; body = JSON.stringify(body); }
    if (body instanceof Blob) headers["content-type"] = body.type;
    let res;
    try {
      res = await fetch("/api/panel/" + path, { method: opts.method || "GET", headers, body, credentials: "same-origin", redirect: "manual" });
    } catch (e) {
      throw new Error("Bağlantı yok ya da oturum bitti. Sayfayı yenile.");
    }
    if (res.type === "opaqueredirect" || res.status === 401 || res.status === 403) throw new Error("Oturumun bitmiş olabilir. Sayfayı yenileyip tekrar giriş yap.");
    if (!res.ok) { let m = res.status; try { m = (await res.json()).error || m; } catch {} throw new Error("Kaydedilemedi: " + m); }
    return res.json();
  }

  function setSync(text) { $("#sync").textContent = text; }
  let toastTimer;
  function toast(text) {
    const t = $("#toast"); t.textContent = text; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), 2600);
  }

  const list = (kind) => [...state.items.values()].filter((i) => i.kind === kind);
  const get = (id) => state.items.get(id);
  const settings = () => ({ ...DEFAULT_SETTINGS, ...(get("settings")?.data || {}) });

  async function save(id, kind, data) {
    setSync("Kaydediliyor...");
    try {
      const r = await api("items/" + id, { method: "PUT", body: { kind, data } });
      state.items.set(id, { id, kind, data, updated: r.updated });
      setSync("Kaydedildi");
      return true;
    } catch (e) { setSync(""); toast(e.message); return false; }
  }
  async function remove(id) {
    try { await api("items/" + id, { method: "DELETE" }); state.items.delete(id); return true; }
    catch (e) { toast(e.message); return false; }
  }

  // ---------- Gönderi yardımcıları ----------
  const posts = () => list("post").sort((a, b) => ((a.data.date || "9999") + (a.data.time || "")).localeCompare((b.data.date || "9999") + (b.data.time || "")));
  const postsOn = (day) => posts().filter((p) => p.data.date === day);
  const isLate = (p) => p.data.date && p.data.date < todayStr() && p.data.stage !== "yayinda";
  function coverHtml(p, cls = "") {
    const d = p.data;
    const img = d.coverImg ? `<img src="/api/panel/img/${esc(d.coverImg)}" alt="" loading="lazy">` : "";
    return `<div class="cover t-${esc(d.type || "diger")} ${cls}">${img}${img ? "" : esc(d.coverText || d.title || "Kapak yok")}</div>`;
  }
  function pcard(p, opts = {}) {
    const d = p.data;
    const late = isLate(p) ? `<span class="chip warn">Gecikti</span>` : "";
    const appr = d.approval ? `<span class="chip warn">Onay bekliyor</span>` : "";
    return `<button class="pcard t-${esc(d.type || "diger")}" data-open="${esc(p.id)}">
      ${opts.thumb ? coverHtml(p, "thumb") : ""}
      <span class="pt">${esc(d.title || "Adsız gönderi")}</span>
      <span class="meta">${d.time ? `<b>${esc(d.time)}</b>` : ""}<span>${esc(label(FORMATS, d.format))}</span>${d.series ? `<span>· ${esc(d.series)}</span>` : ""}</span>
      <span class="meta"><span class="chip st-${esc(d.stage)}">${esc(label(STAGES, d.stage))}</span>${late}${appr}</span>
    </button>`;
  }

  // ---------- Menü ----------
  const ROUTES = [
    ["Günlük", null],
    ["", "Ana sayfa"], ["takvim", "Takvim"], ["uretim", "Üretim"], ["metinler", "Metinler"], ["platformlar", "Platformlar"], ["feed", "Feed önizleme"],
    ["Plan", null],
    ["aylik", "Aylık plan"], ["strateji", "Strateji"], ["lead", "Lead magnet"], ["fikir", "Fikir masası"],
    ["Diğer", null],
    ["bildirimler", "Bildirimler"], ["kutuphane", "Kütüphane"], ["baglantilar", "Bağlantılar"], ["nasil", "Nasıl çalışır"], ["ayarlar", "Ayarlar"],
  ];
  function alerts() {
    const t = todayStr(); const tomorrow = ymd(addDays(new Date(), 1));
    const out = [];
    for (const p of posts()) {
      const d = p.data;
      if (isLate(p)) out.push({ p, level: "warn", text: `Tarihi geçti, hala "${label(STAGES, d.stage)}" aşamasında.` });
      else if (d.date === t && d.stage !== "yayinda" && d.stage !== "hazir") out.push({ p, level: "warn", text: "Bugün paylaşılacak ama hazır değil." });
      else if (d.date === tomorrow && !String(d.caption || "").trim()) out.push({ p, level: "info", text: "Yarın paylaşılacak, caption boş." });
      if (d.approval) out.push({ p, level: "info", text: "Onay bekliyor." });
      if (d.keyword && d.automation !== "hazir" && d.stage !== "yayinda" && d.date && d.date <= ymd(addDays(new Date(), 3))) out.push({ p, level: "info", text: `"${d.keyword}" kelimesi için DM otomasyonu henüz kurulmadı.` });
    }
    return out;
  }
  function renderMenu(active) {
    const n = alerts().filter((a) => a.level === "warn").length;
    $("#menu").innerHTML = ROUTES.map(([k, t]) => t === null
      ? `<div class="grp">${esc(k)}</div>`
      : `<a href="#/${k}" ${k === active ? 'aria-current="page"' : ""}><span>${esc(t)}</span>${k === "bildirimler" && n ? `<span class="count">${n}</span>` : ""}</a>`).join("");
  }

  // ---------- Görünümler ----------
  const views = {};

  views[""] = () => {
    const t = todayStr();
    const todays = postsOn(t);
    const next = [1, 2, 3].map((i) => ymd(addDays(new Date(), i)));
    const all = posts();
    const waiting = all.filter((p) => p.data.approval);
    const late = all.filter(isLate);
    const counts = STAGES.map(([k, l]) => [l, all.filter((p) => p.data.stage === k).length]);
    const todayHtml = todays.length ? todays.map((p) => {
      const d = p.data;
      return `<div class="box today">${coverHtml(p)}<div class="grid" style="gap:.5rem">
        <div class="row"><b style="font-family:Anton;font-size:1.6rem;font-weight:400">${esc(d.time || "--:--")}</b><span class="chip st-${esc(d.stage)}">${esc(label(STAGES, d.stage))}</span><span class="chip">${esc(label(TYPES, d.type))}</span><span class="chip">${esc(label(FORMATS, d.format))}</span></div>
        <h3>${esc(d.title || "Adsız gönderi")}</h3>
        ${d.caption ? `<div class="caption">${esc(d.caption)}</div>` : `<p class="muted small">Caption henüz yok.</p>`}
        <div class="row">${d.caption ? `<button class="btn sm" data-copy="${esc(p.id)}">Caption'ı kopyala</button>` : ""}<button class="btn sm ghost" data-open="${esc(p.id)}">Aç</button>${safeUrl(d.designLink) ? `<a class="btn sm ghost" href="${esc(safeUrl(d.designLink))}" target="_blank" rel="noopener">Tasarım</a>` : ""}</div>
      </div></div>`;
    }).join("") : `<div class="empty">Bugün için planlı gönderi yok.</div>`;
    return `
      <section><p class="kicker">${esc(niceDate(t))}</p><h2 class="sec">Bugünün paylaşımı</h2><div class="grid">${todayHtml}</div></section>
      <section class="grid g4">
        <a class="box stat orange" href="#/bildirimler" style="text-decoration:none"><b>${waiting.length}</b><span>onay bekleyen</span></a>
        <a class="box stat ink" href="#/bildirimler" style="text-decoration:none"><b>${late.length}</b><span>geciken</span></a>
        <div class="box stat"><b>${all.filter((p) => p.data.stage === "hazir").length}</b><span>yayına hazır</span></div>
        <div class="box stat"><b>${all.filter((p) => p.data.stage === "yayinda").length}</b><span>yayında</span></div>
      </section>
      <section><h2 class="sec">Sonraki 3 gün</h2><div class="grid g3">${next.map((d) => `<div class="day"><h3><span>${esc(niceDate(d))}</span></h3>${postsOn(d).map((p) => pcard(p)).join("") || `<p class="muted small">Boş</p>`}<button class="add" data-new="${d}">+ Ekle</button></div>`).join("")}</div></section>
      <section class="grid g2">
        <div class="box"><h2 class="sec">Aşamalar</h2><table><tbody>${counts.map(([l, n]) => `<tr><td>${esc(l)}</td><td class="c"><b>${n}</b></td></tr>`).join("")}</tbody></table></div>
        <div class="box"><h2 class="sec">Bu ayın karışımı</h2>${mixHtml(new Date())}</div>
      </section>`;
  };

  function mixHtml(date) {
    const key = `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
    const ps = posts().filter((p) => (p.data.date || "").startsWith(key) && p.data.format !== "story");
    const total = ps.length;
    const target = settings().mix || {};
    if (!total) return `<p class="muted small">Bu ay için planlı gönderi yok. Hedef: vitrin %${target.vitrin ?? 0}, nasıl yaptım %${target.nasil ?? 0}, gündem %${target.gundem ?? 0}.</p>`;
    return `<div class="mix">${TYPES.filter(([k]) => k !== "diger").map(([k, l]) => {
      const n = ps.filter((p) => p.data.type === k).length; const pct = Math.round((n / total) * 100); const tg = Number(target[k] || 0);
      return `<div><div class="lab"><span>${esc(l)} · ${n} gönderi</span><span>%${pct} / hedef %${tg}</span></div><div class="bar2"><i style="width:${pct}%"></i><u style="left:${Math.min(tg, 100)}%"></u></div></div>`;
    }).join("")}<p class="muted small">Story'ler sayılmaz. Toplam ${total} gönderi.</p></div>`;
  }

  views.takvim = () => {
    if (!state.weekStart) state.weekStart = mondayOf(new Date());
    const days = [...Array(7)].map((_, i) => addDays(state.weekStart, i));
    const end = days[6];
    const t = todayStr();
    return `
      <div class="row"><button class="btn ghost sm" data-week="-1">‹ Önceki</button><button class="btn ghost sm" data-week="0">Bu hafta</button><button class="btn ghost sm" data-week="1">Sonraki ›</button>
      <span class="kicker">${days[0].getDate()} ${MONTHS[days[0].getMonth()]} - ${end.getDate()} ${MONTHS[end.getMonth()]} ${end.getFullYear()}</span></div>
      <div class="week">${days.map((d, i) => { const s = ymd(d); return `<div class="day ${s === t ? "is-today" : ""}"><h3><span>${WD[i]}</span><b>${d.getDate()}</b></h3>${postsOn(s).map((p) => pcard(p, { thumb: true })).join("")}<button class="add" data-new="${s}">+ Ekle</button></div>`; }).join("")}</div>
      <p class="muted small">Tarihsiz gönderiler Üretim sayfasında durur.</p>`;
  };

  views.uretim = () => {
    const f = state.prodFilter;
    const ps = posts().filter((p) => !f || p.data.series === f);
    const series = settings().series || [];
    return `
      <div class="filters"><button data-pf="" aria-pressed="${!f}">Tümü</button>${series.map((s) => `<button data-pf="${esc(s)}" aria-pressed="${f === s}">${esc(s)}</button>`).join("")}</div>
      <div class="kanban">${STAGES.map(([k, l], i) => {
        const col = ps.filter((p) => p.data.stage === k);
        return `<div class="col"><h3><span>${esc(l)}</span><span class="chip">${col.length}</span></h3>${col.map((p) => `<div>${pcard(p)}<div class="mv">${i > 0 ? `<button data-mv="${esc(p.id)}" data-to="${STAGES[i - 1][0]}" aria-label="Önceki aşama">‹</button>` : "<span></span>"}${i < STAGES.length - 1 ? `<button data-mv="${esc(p.id)}" data-to="${STAGES[i + 1][0]}" aria-label="Sonraki aşama">›</button>` : ""}</div></div>`).join("")}${k === "fikir" ? `<button class="add" data-new="">+ Ekle</button>` : ""}</div>`;
      }).join("")}</div>`;
  };

  views.metinler = () => {
    const ps = posts().filter((p) => p.data.stage !== "yayinda" || p.data.date >= ymd(addDays(new Date(), -14)));
    if (!ps.length) return `<div class="empty">Henüz gönderi yok.</div>`;
    return `<div class="list">${ps.map((p) => {
      const d = p.data;
      return `<div class="item"><div style="flex:1;min-width:0" class="grid">
        <div class="row"><b>${esc(niceDate(d.date))} ${esc(d.time || "")}</b><span class="chip st-${esc(d.stage)}">${esc(label(STAGES, d.stage))}</span>${d.keyword ? `<span class="chip">Kelime: ${esc(d.keyword)}</span>` : ""}</div>
        <h3>${esc(d.title || "Adsız gönderi")}</h3>
        ${d.coverText ? `<p><span class="muted small">Kapak metni:</span> ${esc(d.coverText)}</p>` : ""}
        ${d.caption ? `<div class="caption">${esc(d.caption)}</div>` : `<p class="muted small">Caption yok.</p>`}
      </div><div class="acts" style="flex-direction:column">${d.caption ? `<button class="btn sm" data-copy="${esc(p.id)}">Kopyala</button>` : ""}<button class="btn sm ghost" data-open="${esc(p.id)}">Düzenle</button></div></div>`;
    }).join("")}</div>`;
  };

  views.platformlar = () => {
    const ps = posts().filter((p) => p.data.format !== "story");
    if (!ps.length) return `<div class="empty">Henüz gönderi yok.</div>`;
    return `<p class="muted small">Hangi gönderi hangi platforma da gidecek? İşaretlediğin anda kaydedilir.</p>
      <div class="tablewrap"><table><thead><tr><th>Gönderi</th>${PLATFORMS.map(([, l]) => `<th class="c">${esc(l)}</th>`).join("")}</tr></thead><tbody>
      ${ps.map((p) => `<tr><td><a href="#/platformlar" data-open="${esc(p.id)}">${esc(p.data.title || "Adsız")}</a><div class="muted small">${esc(niceDate(p.data.date))}</div></td>${PLATFORMS.map(([k]) => `<td class="c"><input type="checkbox" data-plat="${esc(p.id)}" data-k="${k}" ${(p.data.platforms || {})[k] ? "checked" : ""} aria-label="${esc(k)}"></td>`).join("")}</tr>`).join("")}
      </tbody></table></div>`;
  };

  views.feed = () => {
    const ps = posts().filter((p) => p.data.format !== "story" && (!state.feedOnlyIg || (p.data.platforms || {}).instagram !== false)).reverse();
    return `<p class="muted small">Instagram ızgarasının planlı haliyle nasıl görüneceği. En yeni sol üstte. Kapak görseli eklemediğin gönderilerde kapak metni görünür.</p>
      <div class="feed">${ps.map((p) => `<div data-open="${esc(p.id)}" style="position:relative">${coverHtml(p)}<span class="chip lbl st-${esc(p.data.stage)}">${esc(p.data.date ? parse(p.data.date).getDate() + " " + MONTHS[parse(p.data.date).getMonth()].slice(0, 3) : "?")}</span></div>`).join("") || `<p class="muted small" style="grid-column:1/-1;padding:1rem">Henüz gönderi yok.</p>`}</div>`;
  };

  views.aylik = () => {
    if (!state.monthCursor) { const n = new Date(); state.monthCursor = new Date(n.getFullYear(), n.getMonth(), 1); }
    const m = state.monthCursor;
    const key = `${m.getFullYear()}-${pad(m.getMonth() + 1)}`;
    const start = mondayOf(m);
    const t = todayStr();
    const cells = [...Array(42)].map((_, i) => addDays(start, i));
    const note = get("month-" + key)?.data || {};
    return `
      <div class="row"><button class="btn ghost sm" data-month="-1">‹</button><span class="kicker" style="font-size:1.4rem">${MONTHS[m.getMonth()]} ${m.getFullYear()}</span><button class="btn ghost sm" data-month="1">›</button></div>
      <div class="month">${WD.map((w) => `<div class="wd">${w}</div>`).join("")}${cells.map((d) => { const s = ymd(d); return `<div class="mday ${d.getMonth() !== m.getMonth() ? "out" : ""} ${s === t ? "is-today" : ""}" data-gotoweek="${s}"><span class="n">${d.getDate()}</span>${postsOn(s).map((p) => `<span class="dot t-${esc(p.data.type || "diger")}" title="${esc(p.data.title)}">${esc(p.data.time || "")} ${esc(p.data.title || "Adsız")}</span>`).join("")}</div>`; }).join("")}</div>
      <section class="grid g2">
        <div class="box note"><h2 class="sec">Bu ayın odağı</h2>
          <label class="f">Ana hedef<input type="text" data-month-field="goal" data-key="${key}" value="${esc(note.goal || "")}" placeholder="Bu ay neyi başarmak istiyoruz?"></label>
          <label class="f" style="margin-top:.6rem">Seriler ve notlar<textarea data-month-field="notes" data-key="${key}" placeholder="Hangi seri, hangi hafta, neye dikkat edeceğiz?">${esc(note.notes || "")}</textarea></label>
        </div>
        <div class="box"><h2 class="sec">Karışım</h2>${mixHtml(m)}</div>
      </section>`;
  };

  views.strateji = () => `<p class="muted small">Yazdıkların, alandan çıkınca kendiliğinden kaydedilir.</p>
    <div class="grid g2">${STRATEGY.map(([k, t, hint]) => `<div class="box note"><h2 class="sec">${esc(t)}</h2><textarea data-note="strategy-${k}" data-title="${esc(t)}" placeholder="${esc(hint)}">${esc(get("strategy-" + k)?.data?.body || "")}</textarea></div>`).join("")}</div>`;

  views.lead = () => {
    const leads = list("lead").sort((a, b) => (a.data.title || "").localeCompare(b.data.title || "", "tr"));
    return `<div class="row"><button class="btn" data-newkind="lead">+ Lead magnet</button><span class="muted small">Yorum kelimesiyle DM'den gönderilecek kaynaklar: kılavuz, paket, şablon. Panel kelimeyi ve linki saklar, DM'i kendisi göndermez.</span></div>
      <div class="list">${leads.map((l) => {
        const d = l.data; const used = d.keyword ? posts().filter((p) => (p.data.keyword || "").toLowerCase() === d.keyword.toLowerCase()) : [];
        return `<div class="item"><div style="flex:1;min-width:0"><h3>${esc(d.title || "Adsız")}</h3>
          <div class="row small"><span class="chip">${esc(label(LEAD_STATUS, d.status))}</span>${d.keyword ? `<span class="chip">Kelime: ${esc(d.keyword)}</span>` : ""}${safeUrl(d.link) ? `<a href="${esc(safeUrl(d.link))}" target="_blank" rel="noopener">Kaynağı aç</a>` : ""}</div>
          ${d.note ? `<p class="small" style="margin-top:.4rem">${esc(d.note)}</p>` : ""}
          ${used.length ? `<p class="muted small" style="margin-top:.4rem">Kullanan gönderiler: ${used.map((p) => `<a href="#/lead" data-open="${esc(p.id)}">${esc(p.data.title || "Adsız")}</a>`).join(", ")}</p>` : ""}
        </div><div class="acts"><button class="btn sm ghost" data-edit="${esc(l.id)}">Düzenle</button></div></div>`;
      }).join("") || `<div class="empty">Henüz lead magnet yok.</div>`}</div>`;
  };

  views.fikir = () => {
    const ideas = list("idea").sort((a, b) => b.updated - a.updated);
    return `<div class="row"><button class="btn" data-newkind="idea">+ Fikir</button><span class="muted small">Aklına geleni buraya at. Olgunlaşınca "Gönderiye çevir" ile takvime taşı.</span></div>
      <div class="grid g3">${ideas.map((i) => {
        const d = i.data;
        return `<div class="box grid" style="gap:.4rem"><div class="row">${d.type ? `<span class="chip">${esc(label(TYPES, d.type))}</span>` : ""}${d.series ? `<span class="chip">${esc(d.series)}</span>` : ""}</div>
          <h3>${esc(d.title || "Adsız fikir")}</h3>${d.note ? `<p class="small">${esc(d.note)}</p>` : ""}${safeUrl(d.link) ? `<a class="small" href="${esc(safeUrl(d.link))}" target="_blank" rel="noopener">Referans</a>` : ""}
          <div class="row"><button class="btn sm" data-topost="${esc(i.id)}">Gönderiye çevir</button><button class="btn sm ghost" data-edit="${esc(i.id)}">Düzenle</button></div></div>`;
      }).join("") || `<div class="empty">Fikir masası boş.</div>`}</div>`;
  };

  views.bildirimler = () => {
    const a = alerts();
    return `<div class="list">${a.map((x) => `<div class="item"><div><div class="row"><span class="chip ${x.level === "warn" ? "warn" : ""}">${x.level === "warn" ? "Acil" : "Bilgi"}</span><b>${esc(x.p.data.title || "Adsız")}</b><span class="muted small">${esc(niceDate(x.p.data.date))}</span></div><p class="small" style="margin-top:.3rem">${esc(x.text)}</p></div><div class="acts"><button class="btn sm ghost" data-open="${esc(x.p.id)}">Aç</button></div></div>`).join("") || `<div class="empty">Her şey yolunda. Bekleyen bir şey yok.</div>`}</div>`;
  };

  views.kutuphane = () => {
    const f = state.libFilter;
    const items = list("lib").filter((i) => !f || i.data.cat === f).sort((a, b) => (a.data.name || "").localeCompare(b.data.name || "", "tr"));
    return `<div class="row"><button class="btn" data-newkind="lib">+ Kayıt</button><span class="muted small">Referanslar, karakterler, mekanlar, promptlar, müzikler, şablonlar.</span></div>
      <div class="filters"><button data-lf="" aria-pressed="${!f}">Tümü</button>${LIB_CATS.map((c) => `<button data-lf="${esc(c)}" aria-pressed="${f === c}">${esc(c)}</button>`).join("")}</div>
      <div class="grid g3">${items.map((i) => { const d = i.data; return `<div class="box grid" style="gap:.35rem"><span class="chip" style="width:fit-content">${esc(d.cat || "Diğer")}</span><h3>${esc(d.name || "Adsız")}</h3>${d.note ? `<p class="small" style="white-space:pre-wrap">${esc(d.note)}</p>` : ""}<div class="row">${safeUrl(d.link) ? `<a class="btn sm" href="${esc(safeUrl(d.link))}" target="_blank" rel="noopener">Aç</a>` : ""}${d.note ? `<button class="btn sm ghost" data-copytext="${esc(i.id)}">Metni kopyala</button>` : ""}<button class="btn sm ghost" data-edit="${esc(i.id)}">Düzenle</button></div></div>`; }).join("") || `<div class="empty">Bu bölümde kayıt yok.</div>`}</div>`;
  };

  views.baglantilar = () => {
    const items = list("link").sort((a, b) => (a.data.name || "").localeCompare(b.data.name || "", "tr"));
    return `<div class="row"><button class="btn" data-newkind="link">+ Bağlantı</button><span class="muted small">Sık açtığın sayfalar: Drive klasörleri, Canva, Higgsfield, Magnific, Instagram.</span></div>
      <div class="list">${items.map((i) => `<div class="item"><div><h3>${safeUrl(i.data.url) ? `<a href="${esc(safeUrl(i.data.url))}" target="_blank" rel="noopener">${esc(i.data.name || i.data.url)}</a>` : esc(i.data.name || "Adsız")}</h3>${i.data.note ? `<p class="muted small">${esc(i.data.note)}</p>` : ""}</div><div class="acts"><button class="btn sm ghost" data-edit="${esc(i.id)}">Düzenle</button></div></div>`).join("") || `<div class="empty">Henüz bağlantı yok.</div>`}</div>`;
  };

  views.nasil = () => `<div class="box help grid" style="gap:1rem">
    <div><h2 class="sec">Gönderinin yolu</h2><ol>
      <li><b>Fikir:</b> Fikir masasına at ya da doğrudan "+ Gönderi" ile aç.</li>
      <li><b>Metin hazır:</b> Kapak metni ve caption yazıldı.</li>
      <li><b>Üretilecek:</b> Görsel ya da video üretimi bekliyor.</li>
      <li><b>Üretildi, kurguda:</b> Üretim bitti, kurgu sürüyor.</li>
      <li><b>Kurgulandı, hazır:</b> Paylaşıma hazır. Kapak görselini eklemeyi unutma.</li>
      <li><b>Yayında:</b> Paylaşıldı. Gönderi linkini ekle.</li>
    </ol></div>
    <div><h2 class="sec">Yorum kelimesi ve DM</h2><p>Gönderiye bir yorum kelimesi ve gönderilecek link yazarsın. Panel bunları saklar ve otomasyon kurulmadıysa seni uyarır. DM'i gönderen ayrı bir Instagram aracıdır; panel kendisi mesaj göndermez.</p></div>
    <div><h2 class="sec">Seriler ve türler</h2><p>Her gönderinin bir türü (vitrin, nasıl yaptım, gündem) ve istersen bir serisi olur. Serileri Ayarlar'dan değiştirebilirsin. Ana sayfadaki karışım çubuğu bu ayın oranını hedefle karşılaştırır.</p></div>
    <div><h2 class="sec">Giriş ve güvenlik</h2><p>Panele yalnızca senin e-postanla, Cloudflare'in gönderdiği tek kullanımlık kodla girilir. Veriler sitenin herkese açık kodunda değil, ayrı ve korumalı bir depoda durur. Ayarlar'dan yedeğini indirebilirsin.</p></div>
    <div><h2 class="sec">Claude ile</h2><p>Planı Claude ile konuştuğunda, hazırlanan yedek dosyasını Ayarlar'daki "Yedeği yükle" ile panele ekleyebilirsin.</p></div>
  </div>`;

  views.ayarlar = () => {
    const s = settings();
    return `<div class="grid g2">
      <div class="box grid" style="gap:.7rem"><h2 class="sec">Seriler ve saat</h2>
        <label class="f">Seriler (virgülle ayır)<input type="text" id="setSeries" value="${esc((s.series || []).join(", "))}"></label>
        <label class="f">Varsayılan paylaşım saati<input type="time" id="setTime" value="${esc(s.defaultTime || "")}"></label>
        <h2 class="sec" style="margin-top:.4rem">Karışım hedefi (%)</h2>
        <div class="form">${TYPES.filter(([k]) => k !== "diger").map(([k, l]) => `<label class="f">${esc(l)}<input type="number" min="0" max="100" data-mix="${k}" value="${esc((s.mix || {})[k] ?? 0)}"></label>`).join("")}</div>
        <div><button class="btn" id="saveSettings">Ayarları kaydet</button></div>
      </div>
      <div class="box grid" style="gap:.7rem"><h2 class="sec">Yedek</h2>
        <p class="small">Tüm panel verisini (gönderiler, fikirler, kapaklar) tek dosya olarak indir ya da bir yedeği geri yükle.</p>
        <div class="row"><a class="btn" href="/api/panel/export">Yedeği indir</a><label class="btn ghost" style="cursor:pointer">Yedeği yükle<input type="file" id="importFile" accept="application/json,.json" hidden></label></div>
        <label class="checks"><label><input type="checkbox" id="importReplace"> Yüklerken mevcut verinin tamamını sil</label></label>
        <h2 class="sec" style="margin-top:.4rem">Oturum</h2>
        <p class="small">Giriş yapan: <b>${esc(state.email || "bilinmiyor")}</b></p>
        <div><a class="btn ghost" href="/cdn-cgi/access/logout">Çıkış yap</a></div>
      </div>
    </div>`;
  };

  // ---------- Düzenleyiciler ----------
  const SCHEMAS = {
    idea: { title: "Fikir", fields: [["title", "Başlık", "text"], ["type", "Tür", "select", TYPES], ["series", "Seri", "series"], ["link", "Referans linki", "url"], ["note", "Not", "textarea"]] },
    lib: { title: "Kütüphane kaydı", fields: [["name", "Ad", "text"], ["cat", "Kategori", "select", LIB_CATS.map((c) => [c, c])], ["link", "Link", "url"], ["note", "Not ya da prompt metni", "textarea"]] },
    link: { title: "Bağlantı", fields: [["name", "Ad", "text"], ["url", "Adres", "url"], ["note", "Not", "text"]] },
    lead: { title: "Lead magnet", fields: [["title", "Ad", "text"], ["status", "Durum", "select", LEAD_STATUS], ["keyword", "Yorum kelimesi", "text"], ["link", "Kaynak linki", "url"], ["note", "Not", "textarea"]] },
  };

  function field([k, l, type, opts], d) {
    const v = d[k] ?? "";
    const wide = type === "textarea" ? " wide" : "";
    if (type === "select") return `<label class="f${wide}">${esc(l)}<select name="${k}"><option value="">Seç</option>${opts.map(([o, ol]) => `<option value="${esc(o)}" ${o === v ? "selected" : ""}>${esc(ol)}</option>`).join("")}</select></label>`;
    if (type === "series") return `<label class="f">${esc(l)}<input type="text" name="${k}" list="seriesList" value="${esc(v)}"></label>`;
    if (type === "textarea") return `<label class="f wide">${esc(l)}<textarea name="${k}">${esc(v)}</textarea></label>`;
    return `<label class="f${wide}">${esc(l)}<input type="${type === "url" ? "url" : type}" name="${k}" value="${esc(v)}"${type === "url" ? ' placeholder="https://"' : ""}></label>`;
  }
  const seriesDatalist = () => `<datalist id="seriesList">${(settings().series || []).map((s) => `<option value="${esc(s)}">`).join("")}</datalist>`;

  function openModal(title, html) {
    $("#modalTitle").textContent = title;
    $("#modalBody").innerHTML = html;
    $("#modal").hidden = false;
    const first = $("#modalBody input, #modalBody textarea, #modalBody select"); if (first) first.focus();
  }
  function closeModal() { $("#modal").hidden = true; $("#modalBody").innerHTML = ""; }

  function editGeneric(kind, id) {
    const sc = SCHEMAS[kind]; const it = id ? get(id) : null; const d = it ? it.data : {};
    openModal(sc.title, `<form id="gform" class="form">${sc.fields.map((f) => field(f, d)).join("")}${seriesDatalist()}</form>
      <div class="mfoot"><div>${it ? `<button class="btn danger" id="gdel">Sil</button>` : ""}</div><div class="row"><button class="btn ghost" id="gcancel">Vazgeç</button><button class="btn" id="gsave">Kaydet</button></div></div>`);
    $("#gcancel").onclick = closeModal;
    $("#gsave").onclick = async () => {
      const data = { ...d }; for (const el of $$("#gform [name]")) data[el.name] = el.value.trim();
      if (await save(id || uid(kind), kind, data)) { closeModal(); render(); }
    };
    if (it) $("#gdel").onclick = async () => { if (confirm("Silinsin mi? Bu geri alınamaz.")) { if (await remove(id)) { closeModal(); render(); } } };
  }

  function editPost(id, preset = {}) {
    const it = id ? get(id) : null;
    const s = settings();
    const d = it ? { ...it.data } : { title: "", date: "", time: s.defaultTime || "", type: "vitrin", format: "reel", stage: "fikir", platforms: { instagram: true }, automation: "yok", ...preset };
    const pid = id || uid("post");
    let coverImg = d.coverImg || "";
    const f = (k, l, type, opts) => field([k, l, type, opts], d);
    openModal(it ? "Gönderi" : "Yeni gönderi", `<form id="pform" class="grid" style="gap:1rem">
      <div class="form">
        <label class="f wide">Başlık<input type="text" name="title" value="${esc(d.title)}" placeholder="Kısa, kendine not gibi"></label>
        ${f("date", "Tarih", "date")}${f("time", "Saat", "time")}
        ${f("type", "Tür", "select", TYPES)}${f("format", "Format", "select", FORMATS)}
        ${f("series", "Seri", "series")}
        <label class="f"><span>Onay</span><span class="checks"><label><input type="checkbox" name="approval" ${d.approval ? "checked" : ""}> Onay bekliyor</label></span></label>
      </div>
      <div><span class="small" style="font-weight:600">Aşama</span><div class="stages" id="stages">${STAGES.map(([k, l]) => `<button type="button" data-stage="${k}" aria-pressed="${d.stage === k}">${esc(l)}</button>`).join("")}</div></div>
      <div class="coverbox"><div id="coverPrev">${coverHtml({ data: { ...d, coverImg } })}</div><div class="grid" style="gap:.5rem;flex:1">
        <label class="f">Kapak metni<input type="text" name="coverText" value="${esc(d.coverText || "")}"></label>
        <div class="row"><label class="btn sm ghost" style="cursor:pointer">Kapak görseli yükle<input type="file" id="coverFile" accept="image/*" hidden></label>${coverImg ? `<button type="button" class="btn sm ghost" id="coverDel">Görseli kaldır</button>` : ""}<span class="muted small">Telefonda küçük önizleme için. Asıl dosya Drive'da kalsın.</span></div>
      </div></div>
      <div class="form">
        <label class="f wide">Caption<textarea name="caption" style="min-height:150px">${esc(d.caption || "")}</textarea></label>
        ${f("keyword", "Yorum kelimesi", "text")}${f("automation", "DM otomasyonu", "select", AUTOMATION)}
        ${f("dmLink", "DM'de gönderilecek link", "url")}${f("designLink", "Tasarım linki (Canva, Drive)", "url")}
        ${f("assetsLink", "Üretim dosyaları linki", "url")}${f("igLink", "Yayınlanan gönderi linki", "url")}
        <label class="f wide">Platformlar<span class="checks">${PLATFORMS.map(([k, l]) => `<label><input type="checkbox" data-pl="${k}" ${(d.platforms || {})[k] ? "checked" : ""}> ${esc(l)}</label>`).join("")}</span></label>
        <label class="f wide">Notlar (senaryo, sahne listesi, müzik)<textarea name="notes">${esc(d.notes || "")}</textarea></label>
      </div>${seriesDatalist()}
    </form>
    <div class="mfoot"><div class="row">${it ? `<button class="btn danger" id="pdel">Sil</button><button class="btn ghost" id="pdup">Kopyasını oluştur</button>` : ""}</div><div class="row"><button class="btn ghost" id="pcopy">Caption'ı kopyala</button><button class="btn ghost" id="pcancel">Vazgeç</button><button class="btn" id="psave">Kaydet</button></div></div>`);

    let stage = d.stage || "fikir";
    $$("#stages button").forEach((b) => (b.onclick = () => { stage = b.dataset.stage; $$("#stages button").forEach((x) => x.setAttribute("aria-pressed", x === b)); }));
    const collect = () => {
      const out = { ...d, stage, coverImg };
      for (const el of $$("#pform [name]")) out[el.name] = el.type === "checkbox" ? el.checked : el.value.trim();
      out.platforms = {}; for (const el of $$("#pform [data-pl]")) out.platforms[el.dataset.pl] = el.checked;
      return out;
    };
    $("#pcancel").onclick = closeModal;
    $("#pcopy").onclick = () => copy($("#pform [name=caption]").value);
    $("#psave").onclick = async () => { if (await save(pid, "post", collect())) { closeModal(); render(); } };
    if (it) {
      $("#pdel").onclick = async () => { if (confirm("Gönderi silinsin mi? Bu geri alınamaz.")) { if (d.coverImg) await api("img/" + d.coverImg, { method: "DELETE" }).catch(() => {}); if (await remove(pid)) { closeModal(); render(); } } };
      $("#pdup").onclick = async () => { const c = collect(); c.title = (c.title || "") + " (kopya)"; c.stage = "fikir"; c.igLink = ""; c.coverImg = ""; const nid = uid("post"); if (await save(nid, "post", c)) { closeModal(); render(); editPost(nid); } };
    }
    $("#coverFile").onchange = async (e) => {
      const file = e.target.files[0]; if (!file) return;
      try {
        setSync("Görsel yükleniyor...");
        const blob = await shrink(file, 720);
        const imgId = coverImg || uid("img");
        await api("img/" + imgId, { method: "PUT", body: blob });
        coverImg = imgId + "";
        // Önbelleği aşmak için yeni bir sürüm adı yerine sayfadaki görseli tazele.
        $("#coverPrev").innerHTML = coverHtml({ data: { ...d, coverImg } });
        const im = $("#coverPrev img"); if (im) im.src = `/api/panel/img/${imgId}?t=${Date.now()}`;
        setSync("Görsel yüklendi, kaydetmeyi unutma");
      } catch (err) { setSync(""); toast(err.message || "Görsel yüklenemedi"); }
    };
    const cd = $("#coverDel");
    if (cd) cd.onclick = () => { coverImg = ""; $("#coverPrev").innerHTML = coverHtml({ data: { ...d, coverImg: "" } }); cd.remove(); };
  }

  async function shrink(file, max) {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Görsel işlenemedi"))), "image/jpeg", 0.82));
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text || ""); toast("Kopyalandı"); }
    catch { const t = document.createElement("textarea"); t.value = text || ""; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); toast("Kopyalandı"); }
  }

  // ---------- Olaylar ----------
  document.addEventListener("click", async (e) => {
    const el = e.target.closest("[data-open],[data-new],[data-copy],[data-copytext],[data-mv],[data-week],[data-month],[data-gotoweek],[data-newkind],[data-edit],[data-topost],[data-lf],[data-pf]");
    if (!el || el.closest("#modal") && !el.matches("[data-open]")) return;
    const ds = el.dataset;
    if (ds.open !== undefined) { e.preventDefault(); editPost(ds.open); }
    else if (ds.new !== undefined) editPost(null, ds.new ? { date: ds.new } : {});
    else if (ds.copy) copy(get(ds.copy)?.data?.caption);
    else if (ds.copytext) copy(get(ds.copytext)?.data?.note);
    else if (ds.mv) { const p = get(ds.mv); if (p && await save(p.id, "post", { ...p.data, stage: ds.to })) render(); }
    else if (ds.week !== undefined) { const n = Number(ds.week); state.weekStart = n === 0 ? mondayOf(new Date()) : addDays(state.weekStart, 7 * n); render(); }
    else if (ds.month) { const m = state.monthCursor; state.monthCursor = new Date(m.getFullYear(), m.getMonth() + Number(ds.month), 1); render(); }
    else if (ds.gotoweek) { if (e.target.closest(".dot")) { const day = ds.gotoweek; const first = postsOn(day)[0]; if (first) return editPost(first.id); } state.weekStart = mondayOf(parse(ds.gotoweek)); location.hash = "#/takvim"; }
    else if (ds.newkind) editGeneric(ds.newkind);
    else if (ds.edit) editGeneric(get(ds.edit).kind, ds.edit);
    else if (ds.topost) {
      const i = get(ds.topost); if (!i) return;
      const nid = uid("post");
      const data = { title: i.data.title, type: i.data.type || "vitrin", series: i.data.series || "", notes: [i.data.note, i.data.link].filter(Boolean).join("\n"), stage: "fikir", format: "reel", time: settings().defaultTime || "", platforms: { instagram: true }, automation: "yok", fromIdea: i.id };
      if (await save(nid, "post", data)) { await remove(i.id); render(); editPost(nid); toast("Gönderiye çevrildi, tarih ver"); }
    }
    else if (ds.lf !== undefined) { state.libFilter = ds.lf; render(); }
    else if (ds.pf !== undefined) { state.prodFilter = ds.pf; render(); }
  });

  document.addEventListener("change", async (e) => {
    const t = e.target;
    if (t.matches("[data-plat]")) {
      const p = get(t.dataset.plat); if (!p) return;
      await save(p.id, "post", { ...p.data, platforms: { ...(p.data.platforms || {}), [t.dataset.k]: t.checked } });
    } else if (t.matches("[data-note]")) {
      await save(t.dataset.note, "note", { title: t.dataset.title, body: t.value });
    } else if (t.matches("[data-month-field]")) {
      const id = "month-" + t.dataset.key; const cur = get(id)?.data || {};
      await save(id, "month", { ...cur, [t.dataset.monthField]: t.value });
    } else if (t.id === "importFile" && t.files[0]) {
      try {
        const data = JSON.parse(await t.files[0].text());
        const replace = $("#importReplace").checked;
        if (replace && !confirm("Mevcut tüm veri silinip yedek yüklenecek. Emin misin?")) return;
        const r = await api("import", { method: "POST", body: { items: data.items || [], images: data.images || [], replace } });
        toast(`${r.imported} kayıt yüklendi`); await load(); render();
      } catch (err) { toast(err.message || "Dosya okunamadı"); }
      t.value = "";
    }
  });

  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#modal").hidden) closeModal(); });
  $("#modalClose").onclick = closeModal;
  $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeModal(); });
  $("#newPost").onclick = () => editPost(null, {});
  $("#menuBtn").onclick = () => { const s = $("#side"); const open = !s.classList.contains("open"); s.classList.toggle("open", open); $("#menuBtn").setAttribute("aria-expanded", open); };
  $("#side").addEventListener("click", (e) => { if (e.target.closest("a")) $("#side").classList.remove("open"); });

  document.addEventListener("click", async (e) => {
    if (e.target.id !== "saveSettings") return;
    const series = $("#setSeries").value.split(",").map((x) => x.trim()).filter(Boolean);
    const mix = {}; for (const el of $$("[data-mix]")) mix[el.dataset.mix] = Number(el.value || 0);
    const sum = Object.values(mix).reduce((a, b) => a + b, 0);
    if (await save("settings", "settings", { series, defaultTime: $("#setTime").value, mix })) toast(sum === 100 ? "Ayarlar kaydedildi" : `Kaydedildi. Karışım toplamı %${sum}, 100 olması iyi olur.`);
  });

  // ---------- Çizim ----------
  function render() {
    const route = (location.hash.replace(/^#\/?/, "").split("?")[0]) || "";
    const key = views[route] ? route : "";
    renderMenu(key);
    const r = ROUTES.find(([k, t]) => k === key && t);
    $("#title").textContent = r ? r[1] : "Ana sayfa";
    document.title = `${r ? r[1] : "Panel"} | GAYET BASİT`;
    const y = window.scrollY;
    $("#view").innerHTML = views[key]();
    if (state.lastRoute === key) window.scrollTo(0, y); else window.scrollTo(0, 0);
    state.lastRoute = key;
  }

  async function load() {
    const { items } = await api("data");
    state.items = new Map(items.map((i) => [i.id, i]));
  }

  window.addEventListener("hashchange", render);
  (async () => {
    try {
      const [, me] = await Promise.all([load(), api("me")]);
      state.email = me.email;
      $("#who").innerHTML = `${esc(me.email || "")}<br><a href="/cdn-cgi/access/logout">Çıkış yap</a>`;
      render();
    } catch (e) {
      $("#view").innerHTML = `<div class="empty">${esc(e.message)}</div>`;
    }
  })();
})();
