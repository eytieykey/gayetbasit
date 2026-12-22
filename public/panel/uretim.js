// Üretim paneli: seri projeleri, ortak referans kütüphanesi, hareket/kamera bankası ve kredi takibi.
// İçerik "asset", "prod" ve "block" kayıtlarında durur; Atakan'ın işaretleri, düzenlemeleri ve
// kredi kayıtları ayrı "pstate" kayıtlarına yazılır, içerik yenilense de kaybolmaz.
(() => {
  "use strict";
  const G = window.GBPanel;
  if (!G) return;
  const { state, views, T, $, $$, esc, list, get, save, api, uid, toast, copy, shrink, niceDate, parse, ymd, addDays, mondayOf, todayStr, months, wd, safeUrl } = G;
  const HF = "https://higgsfield.ai/";
  state.st = { month: null, cat: "", q: "", safe: true, open: {} };

  Object.assign(G.EN, {
    "Projeler": "Projects", "Kütüphane ve etiketler": "Library and tags", "Hareket ve kamera": "Motion and camera", "Kredi": "Credits",
    "Henüz üretim projesi yok. Claude paketi gönderince burada görünür.": "No production projects yet. They appear here when Claude sends the package.",
    "Bölüm": "Episode", "Isınma": "Warm-up", "Trend": "Trend", "Gerçek çekim": "Real footage", "Gündem": "Trending topic", "Nasıl yaptım": "How I made it",
    "Karosel": "Carousel", "Sıradaki": "Up next", "Bu ay proje yok.": "No projects this month.", "Tümü": "All",
    "{a}/{b} adım": "{a}/{b} steps", "{n} kredi": "{n} credits", "tahmin {n}": "est. {n}", "harcanan {n}": "spent {n}", "sınır {n}": "limit {n}",
    "‹ Projeler": "‹ Projects", "‹ Kütüphane": "‹ Library", "Önceki": "Previous", "Sonraki": "Next", "Gönderi kartı": "Post card",
    "Senaryo": "Script", "Üretim adımları": "Production steps", "Metin ve hikayeler": "Copy and stories", "Çıktılar": "Outputs",
    "Özet": "Summary", "Kanca": "Hook", "Absürt kural": "Absurd rule", "Olay zinciri": "Chain of events", "Gayet basit not (katma değer)": "Gayet basit note (added value)", "Açıklamada geçecek soru": "Question used in the caption",
    "Slaytlar": "Slides", "Seslendirme ve altyazı": "Voice-over and captions", "Bütün slayt metinlerini kopyala": "Copy all slide texts", "Şerit renkleri": "Strip colors", "Görsel": "Image",
    "Higgsfield projesi": "Higgsfield project", "Klasörler": "Folders", "Adı kopyala": "Copy name", "Kopyala": "Copy", "Higgsfield'i aç": "Open Higgsfield",
    "Önce bunlar hazır olmalı": "These must be ready first", "Hepsi hazır.": "All ready.", "Eksik etiketler": "Missing tags", "hazır": "ready", "eksik": "missing",
    "Kredi onayı": "Credit approval", "Bu proje için kredi onayı yok. Onay vermeden üretim başlamaz.": "No credit approval for this project. Production won't start without it.",
    "En fazla {n} krediyi onayla": "Approve up to {n} credits", "Onaylandı: en fazla {n} kredi · {t}": "Approved: up to {n} credits · {t}", "Onayı geri al": "Withdraw approval",
    "Bu proje için Higgsfield'da en fazla {n} kredi harcanmasını onaylıyor musun?": "Do you approve spending up to {n} Higgsfield credits on this project?",
    "Sınıra yaklaşıldı": "Close to the limit", "Sınır aşıldı": "Over the limit", "Sınırın altında": "Within the limit",
    "Bitti": "Done", "Ücretsiz": "Free", "Model": "Model", "Alternatif": "Alternative", "Oran": "Ratio", "Çözünürlük": "Resolution", "Süre": "Length", "Referanslar": "References",
    "Promptu kopyala": "Copy prompt", "Promptu düzenle": "Edit prompt", "Düzenlemeyi kaydet": "Save edit", "Asıl prompta dön": "Restore original", "Vazgeç": "Cancel", "Düzenlendi": "Edited",
    "Prompt": "Prompt", "Sahne planı": "Shot plan", "Hareket": "Action", "Obje": "Object", "Kamera": "Camera", "Işık": "Light", "Ses": "Sound", "Efekt": "SFX",
    "Zaman saniye:salise olarak yazılır. 02:50 = 2,5 saniye.": "Times are seconds:hundredths. 02:50 = 2.5 seconds.",
    "Çıkan sonucu Higgsfield'da şu adla kaydet": "Save the result in Higgsfield under this name", "Sonraki promptlar bu adı kullanır.": "Later prompts use this name.",
    "Harcanan kredi": "Credits spent", "Sonuç linki": "Result link", "Sonucu yükle": "Upload result", "Sonucu kaldır": "Remove result", "Yükleniyor...": "Uploading...", "Yüklendi": "Uploaded",
    "Açıklama": "Caption", "Hikayeler (günde 4)": "Stories (4 a day)", "Otomatik": "Automatic", "Elle": "By hand",
    "4:5 alanını göster": "Show the 4:5 area", "Henüz sonuç yok. Üretim adımlarında yüklediğin görseller burada toplanır.": "No results yet. Images you upload in the steps are collected here.",
    "Claude'a not": "Note to Claude", "Bu proje için değişmesini istediğin şeyi yaz.": "Write what you want changed in this project.", "Notu gönder": "Send note", "Not kaydedildi, Claude görecek": "Note saved, Claude will see it",
    "Etiket ara": "Search tags", "Karakter": "Character", "Kıyafet": "Outfit", "Karakter sayfası": "Character sheet", "Mekan": "Location", "Absürt obje": "Absurd object", "Eşya": "Prop",
    "Kullanıldığı projeler": "Used in", "Hazır, Higgsfield'da kayıtlı": "Ready, saved in Higgsfield", "Bu adla kayıtlı değil": "Not saved yet", "Bu etiket kütüphanede yok.": "This tag isn't in the library.",
    "Etiketler Higgsfield'da Element adıdır. Seedream 5.5, Nano Banana 3 ve Happy Wan @ad ile okur. Soul 2.0 ve Soul Cinema @ad okumaz; onlarla ilk görünümü ararsın.": "Tags are Element names in Higgsfield. Seedream 5.5, Nano Banana 3 and Happy Wan read @names. Soul 2.0 and Soul Cinema don't; use them to look for the first look.",
    "Herhangi bir prompta eklenebilecek hazır cümleler. Dokun, kopyalansın.": "Ready lines you can add to any prompt. Tap to copy.",
    "Higgsfield bakiyesi": "Higgsfield balance", "Tahmini toplam": "Estimated total", "Şimdiye kadar harcanan": "Spent so far", "Tahmine göre kalan": "Left after estimate",
    "Karosel sınırı {a}, Reels sınırı {b} kredi. Sınırın %{p} üstüne çıkan proje turuncu olur.": "Carousel limit {a}, Reels limit {b} credits. A project above {p}% of its limit turns orange.",
    "Bakiyeyi güncelle": "Update balance", "Bakiye {t} tarihinde yazıldı.": "Balance entered on {t}.", "Ortak kütüphane": "Shared library", "Proje": "Project", "Tahmin": "Estimate", "Harcanan": "Spent", "Sınır": "Limit", "Onay": "Approval", "var": "yes", "yok": "no",
    "Kredi sınırına yaklaşıldı: {a} / {b}.": "Close to the credit limit: {a} / {b}.", "Etiketi kopyala": "Copy tag", "Tüm adımları aç": "Open all steps", "Tüm adımları kapat": "Close all steps",
    "Sıra": "Order", "Proje bulunamadı.": "Project not found.", "Tahmin, her görsel için bir yedek deneme içerir.": "The estimate includes one spare attempt per image.", "Bu hafta gerekenler": "Needed this week",
  });

  // ---------- Veri ----------
  const TUR = { bolum: "Bölüm", isinma: "Isınma", trend: "Trend", gercek: "Gerçek çekim", gundem: "Gündem", nasil: "Nasıl yaptım" };
  const CATS = [["karakter", "Karakter"], ["kiyafet", "Kıyafet"], ["sheet", "Karakter sayfası"], ["mekan", "Mekan"], ["obje", "Absürt obje"], ["esya", "Eşya"]];
  const prods = () => list("prod").sort((a, b) => (a.data.date + (a.data.time || "")).localeCompare(b.data.date + (b.data.time || "")));
  const assets = () => list("asset").sort((a, b) => (a.data.sira || 0) - (b.data.sira || 0));
  const assetByTag = (tag) => list("asset").find((a) => a.data.tag === tag);
  const conf = () => ({ karosel: 100, reel: 300, uyari: 80, bakiye: 0, ...(get("uretim-ayar")?.data || {}), ...(get("ps_uretim-ayar")?.data || {}) });
  const ps = (id) => get("ps_" + id)?.data || {};
  // Aynı kayda art arda yazarken önceki yazının üstüne binmemek için sırayla kaydet.
  let queue = Promise.resolve();
  const patch = (id, fn) => (queue = queue.then(() => save("ps_" + id, "pstate", fn({ ...ps(id) }))));
  const sum = (o) => Object.values(o || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  const nf = (n) => String(Math.round((Number(n) || 0) * 100) / 100).replace(".", G.lang() === "en" ? "." : ",");
  const ready = (tag) => { const a = assetByTag(tag); if (a) return !!(a.data.hazir || ps(a.id).done?.main); return prods().some((p) => (p.data.adimlar || []).some((s) => s.cikti === tag && ps(p.id).done?.[s.id])); };
  const limitOf = (d) => Number(d.limit) || (d.format === "reel" ? conf().reel : conf().karosel);
  const estOf = (d) => (d.adimlar || []).reduce((a, s) => a + (Number(s.kredi) || 0) * (Number(s.deneme) || 1), 0);
  function budget(p) {
    const est = estOf(p.data), spent = sum(ps(p.id).harcanan), lim = limitOf(p.data);
    const top = Math.max(est, spent), pct = lim ? (top / lim) * 100 : 0;
    return { est, spent, lim, pct, level: pct > 100 ? "over" : pct >= conf().uyari ? "near" : "ok" };
  }
  const steps = (p) => p.data.adimlar || [];
  const doneCount = (p) => steps(p).filter((s) => ps(p.id).done?.[s.id]).length;

  // ---------- Prompt ----------
  function shotsText(shots) {
    return (shots || []).map((s, i) => [`SHOT ${i + 1} / ${s.t}`, s.a && `ACTION: ${s.a}`, s.o && `OBJECT: ${s.o}`, s.k && `CAMERA: ${s.k}`, s.i && `LIGHT AND SHADOW: ${s.i}`, s.s && `SOUND: ${s.s}`, s.e && `SFX: ${s.e}`].filter(Boolean).join("\n")).join("\n\n");
  }
  function expand(text, step) {
    let out = String(text || "").replace("{{SHOTS}}", () => shotsText(step?.shots));
    for (let i = 0; i < 3 && out.includes("{{"); i++) out = out.replace(/\{\{([A-Z0-9_]+)\}\}/g, (m, k) => get("blk_" + k.toLowerCase())?.data?.text ?? m);
    return out;
  }
  const promptOf = (ownerId, step) => ps(ownerId).edits?.[step.id] ?? expand(step.prompt, step);
  const chipTag = (tag) => `<a class="tagc ${ready(tag) ? "on" : ""}" href="#/studyo/a/${esc(tag)}">@${esc(tag)}</a>`;
  const tagged = (text) => esc(text).replace(/@([a-z][a-z0-9_]+)/g, (m, t) => chipTag(t));
  const secs = (t) => { const m = /^(\d+):(\d+)$/.exec(String(t).trim()); return m ? Number(m[1]) + Number(m[2]) / 100 : 0; };

  // ---------- Parçalar ----------
  function meter(b) {
    const w = (n) => Math.min(100, b.lim ? (n / b.lim) * 100 : 0);
    return `<div class="meter ${b.level}" title="${esc(T(b.level === "over" ? "Sınır aşıldı" : b.level === "near" ? "Sınıra yaklaşıldı" : "Sınırın altında"))}"><i style="width:${w(b.est)}%"></i><u style="width:${w(b.spent)}%"></u></div>
      <p class="small muted">${T("tahmin {n}", { n: nf(b.est) })} · ${T("harcanan {n}", { n: nf(b.spent) })} · ${T("sınır {n}", { n: nf(b.lim) })}${b.level !== "ok" ? ` · <b class="warnt">${T(b.level === "over" ? "Sınır aşıldı" : "Sınıra yaklaşıldı")}</b>` : ""}</p>`;
  }
  const nav = (key) => `<div class="filters stnav">${[["", "Projeler"], ["kutuphane", "Kütüphane ve etiketler"], ["banka", "Hareket ve kamera"], ["kredi", "Kredi"]].map(([k, l]) => `<a href="#/studyo${k ? "/" + k : ""}" ${k === key ? 'aria-current="page"' : ""}>${T(l)}</a>`).join("")}</div>`;
  function firstImg(p) {
    const r = ps(p.id).sonuc || {};
    for (const s of steps(p)) if (s.tur === "gorsel" && r[s.id]?.img) return r[s.id].img;
    return "";
  }
  function projectCard(p) {
    const d = p.data, img = firstImg(p), n = steps(p).length, c = doneCount(p), b = budget(p);
    return `<a class="stcard f-${esc(d.format)}" href="#/studyo/p/${esc(p.id)}">
      <span class="stthumb">${img ? `<img src="/api/panel/img/${esc(img)}" alt="" loading="lazy">` : `<b>${esc(d.no || parse(d.date).getDate())}</b>`}</span>
      <span class="stbody"><span class="meta small muted">${esc(niceDate(d.date))} · ${esc(d.time || "")}</span><b>${esc(d.title)}</b>
      <span class="row" style="gap:.3rem"><span class="chip">${T(d.format === "reel" ? "Reels" : "Karosel")}</span><span class="chip">${T(TUR[d.tur] || d.tur)}${d.no ? " " + esc(d.no) : ""}</span><span class="chip">${T("{n} kredi", { n: nf(b.est) })}</span>${ps(p.id).onay ? `<span class="chip ok">${T("Kredi onayı")} ✓</span>` : ""}</span>
      <span class="bar2"><i style="width:${n ? (c / n) * 100 : 0}%"></i></span><span class="small muted">${T("{a}/{b} adım", { a: c, b: n })}</span></span></a>`;
  }

  // ---------- Projeler ----------
  function viewHome() {
    const all = prods();
    if (!all.length) return nav("") + `<div class="empty">${T("Henüz üretim projesi yok. Claude paketi gönderince burada görünür.")}</div>`;
    const t = todayStr();
    if (!state.st.month) { const n = all.find((p) => p.data.date >= t) || all[all.length - 1]; const x = parse(n.data.date); state.st.month = new Date(x.getFullYear(), x.getMonth(), 1); }
    const m = state.st.month, key = ymd(m).slice(0, 7);
    const next = all.filter((p) => p.data.date >= t && doneCount(p) < steps(p).length).slice(0, 3);
    const week = ymd(addDays(parse(t), 7));
    const need = [...new Set(all.filter((p) => p.data.date >= t && p.data.date <= week).flatMap((p) => p.data.ihtiyac || []))].filter((x) => !ready(x));
    const cells = [...Array(42)].map((_, i) => addDays(mondayOf(m), i));
    const inMonth = all.filter((p) => p.data.date.startsWith(key));
    return `${nav("")}
      <section><h2 class="sec">${T("Sıradaki")}</h2><div class="stgrid">${next.map(projectCard).join("")}</div></section>
      ${need.length ? `<section class="box"><h2 class="sec">${T("Bu hafta gerekenler")} (${need.length})</h2><div class="tags">${need.map(chipTag).join("")}</div></section>` : ""}
      <section class="grid"><div class="row"><button class="btn ghost sm" data-stmonth="-1">‹</button><span class="kicker" style="font-size:1.4rem">${months()[m.getMonth()]} ${m.getFullYear()}</span><button class="btn ghost sm" data-stmonth="1">›</button></div>
      <div class="stcal">${wd().map((w) => `<span class="wd">${w}</span>`).join("")}${cells.map((d) => {
        const s = ymd(d), p = all.find((x) => x.data.date === s), out = d.getMonth() !== m.getMonth();
        return p ? `<a class="stday f-${esc(p.data.format)} ${out ? "out" : ""} ${s === t ? "is-today" : ""}" href="#/studyo/p/${esc(p.id)}" title="${esc(p.data.title)}"><span>${d.getDate()}</span><b>${p.data.format === "reel" ? "R" : "K"}</b><small>${esc(p.data.title)}</small></a>` : `<span class="stday empty-day ${out ? "out" : ""} ${s === t ? "is-today" : ""}"><span>${d.getDate()}</span></span>`;
      }).join("")}</div></section>
      <section class="stgrid">${inMonth.map(projectCard).join("") || `<p class="muted small">${T("Bu ay proje yok.")}</p>`}</section>`;
  }

  // ---------- Adım ----------
  function resultHtml(ownerId, step) {
    const r = ps(ownerId).sonuc?.[step.id] || {};
    const img = r.img ? `<div class="stres"><img src="/api/panel/img/${esc(r.img)}?t=${esc(r.at || 0)}" alt="" loading="lazy"></div>` : "";
    return `<div class="stout">
      ${step.cikti ? `<div class="savetag"><span class="small">${T("Çıkan sonucu Higgsfield'da şu adla kaydet")}</span><div class="row"><b>@${esc(step.cikti)}</b><button class="btn sm" data-stcopy="${esc(step.cikti)}">${T("Adı kopyala")}</button></div><span class="small muted">${T("Sonraki promptlar bu adı kullanır.")}</span></div>` : ""}
      <div class="stresrow">${img}<div class="grid" style="gap:.5rem;flex:1">
        <div class="form"><label class="f">${T("Harcanan kredi")}<input type="number" min="0" step="0.1" inputmode="decimal" data-stcost="${esc(ownerId)}" data-step="${esc(step.id)}" value="${esc(ps(ownerId).harcanan?.[step.id] ?? "")}"></label>
        <label class="f">${T("Sonuç linki")}<input type="url" data-stlink="${esc(ownerId)}" data-step="${esc(step.id)}" value="${esc(r.link || "")}" placeholder="https://"></label></div>
        <div class="row"><label class="btn sm ghost" style="cursor:pointer">${T("Sonucu yükle")}<input type="file" accept="image/*" hidden data-stfile="${esc(ownerId)}" data-step="${esc(step.id)}"></label>${r.img ? `<button class="btn sm ghost" data-stunimg="${esc(ownerId)}" data-step="${esc(step.id)}">${T("Sonucu kaldır")}</button>` : ""}${safeUrl(r.link) ? `<a class="btn sm ghost" href="${esc(safeUrl(r.link))}" target="_blank" rel="noopener">↗</a>` : ""}</div>
      </div></div></div>`;
  }
  function shotPlan(shots) {
    if (!shots?.length) return "";
    const ends = shots.map((s) => String(s.t).split("-").map(secs)); const total = Math.max(...ends.map((e) => e[1])) || 1;
    const cols = ["var(--orange)", "var(--mustard)", "var(--teal)", "var(--sky)", "var(--brick)", "var(--ink)"];
    const line = (l, v) => (v ? `<div><dt>${T(l)}</dt><dd>${tagged(v)}</dd></div>` : "");
    return `<div class="shots"><h4>${T("Sahne planı")}</h4><div class="tl" aria-hidden="true">${ends.map((e, i) => `<i style="width:${((e[1] - e[0]) / total) * 100}%;background:${cols[i % 6]}">${i + 1}</i>`).join("")}</div>
      ${shots.map((s, i) => `<details class="shot" style="--c:${cols[i % 6]}"><summary><b>Shot ${i + 1} / ${esc(s.t)}</b><span>${esc(s.tr || "")}</span></summary><dl>${line("Hareket", s.a)}${line("Obje", s.o)}${line("Kamera", s.k)}${line("Işık", s.i)}${line("Ses", s.s)}${line("Efekt", s.e)}</dl></details>`).join("")}
      <p class="small muted">${T("Zaman saniye:salise olarak yazılır. 02:50 = 2,5 saniye.")}</p></div>`;
  }
  function promptBox(ownerId, step) {
    if (!step.prompt) return "";
    const key = ownerId + "/" + step.id, edited = ps(ownerId).edits?.[step.id] !== undefined, text = promptOf(ownerId, step);
    if (state.st.edit === key) return `<div class="pbox"><textarea id="stEdit" class="ptext">${esc(text)}</textarea><div class="row"><button class="btn sm" data-stsaveedit="${esc(ownerId)}" data-step="${esc(step.id)}">${T("Düzenlemeyi kaydet")}</button><button class="btn sm ghost" data-stcanceledit="1">${T("Vazgeç")}</button></div></div>`;
    return `<div class="pbox"><div class="row"><button class="btn orange" data-stprompt="${esc(ownerId)}" data-step="${esc(step.id)}">${T("Promptu kopyala")}</button><button class="btn sm ghost" data-stedit="${esc(key)}">${T("Promptu düzenle")}</button>${edited ? `<span class="chip warn">${T("Düzenlendi")}</span><button class="btn sm ghost" data-streset="${esc(ownerId)}" data-step="${esc(step.id)}">${T("Asıl prompta dön")}</button>` : ""}</div>
      <pre class="ptext" tabindex="0">${tagged(text)}</pre></div>`;
  }
  function specs(s) {
    const c = (Number(s.kredi) || 0) * (Number(s.deneme) || 1);
    return `<div class="row specs">${s.model ? `<span class="chip model">${esc(s.model)}</span>` : ""}${s.alt ? `<span class="chip">${T("Alternatif")}: ${esc(s.alt)}</span>` : ""}${s.oran ? `<span class="chip">${esc(s.oran)}</span>` : ""}${s.coz ? `<span class="chip">${esc(s.coz)}</span>` : ""}${s.sure ? `<span class="chip">${esc(s.sure)} sn</span>` : ""}<span class="chip ${c ? "cr" : "ok"}">${c ? (s.deneme > 1 ? `${nf(s.kredi)} × ${esc(s.deneme)} = ` : "") + T("{n} kredi", { n: nf(c) }) : T("Ücretsiz")}</span></div>`;
  }
  function stepHtml(p, s, i) {
    const key = p.id + "/" + s.id, done = !!ps(p.id).done?.[s.id], open = state.st.open[key] ?? false;
    return `<div class="step ${done ? "done" : ""}" id="st-${esc(s.id)}">
      <div class="shead"><label class="tick"><input type="checkbox" data-stdone="${esc(p.id)}" data-step="${esc(s.id)}" ${done ? "checked" : ""} aria-label="${T("Bitti")}"></label>
      <button class="sopen" data-sttoggle="${esc(key)}" aria-expanded="${open}"><span class="snum">${i + 1}</span><span><b>${esc(s.baslik)}</b>${s.cikti ? `<small>@${esc(s.cikti)}</small>` : ""}</span><span class="chev">${open ? "−" : "+"}</span></button></div>
      ${open ? `<div class="sbody">${specs(s)}
        ${s.refs?.length ? `<div><span class="small muted">${T("Referanslar")}</span><div class="tags">${s.refs.map(chipTag).join("")}</div></div>` : ""}
        ${s.ipucu?.length ? `<ol class="tips">${s.ipucu.map((x) => `<li>${tagged(x)}</li>`).join("")}</ol>` : ""}
        ${shotPlan(s.shots)}${promptBox(p.id, s)}${["gorsel", "video", "ses"].includes(s.tur) ? resultHtml(p.id, s) : ""}</div>` : ""}</div>`;
  }

  // ---------- Proje sayfası ----------
  const TABS = [["senaryo", "Senaryo"], ["adimlar", "Üretim adımları"], ["metin", "Metin ve hikayeler"], ["cikti", "Çıktılar"]];
  function viewProject(id, tab = "senaryo") {
    const p = get(id); if (!p || p.kind !== "prod") return nav("") + `<div class="empty">${T("Proje bulunamadı.")}</div>`;
    const d = p.data, all = prods(), ix = all.findIndex((x) => x.id === id), b = budget(p), st = ps(id);
    const go = (x, l) => (x ? `<a class="btn sm ghost" href="#/studyo/p/${esc(x.id)}/${esc(tab)}">${l}</a>` : "");
    const body = { senaryo: tabScript, adimlar: tabSteps, metin: tabCopy, cikti: tabOut }[tab] || tabScript;
    return `<div class="row"><a class="btn sm ghost" href="#/studyo">${T("‹ Projeler")}</a><span style="flex:1"></span>${go(all[ix - 1], "‹ " + T("Önceki"))}${go(all[ix + 1], T("Sonraki") + " ›")}</div>
      <section class="sthero f-${esc(d.format)}"><p class="kicker">${esc(niceDate(d.date))} · ${esc(d.time || "")}</p><h2>${esc(d.title)}</h2>
        <div class="row"><span class="chip">${T(d.format === "reel" ? "Reels" : "Karosel")}</span><span class="chip">${T(TUR[d.tur] || d.tur)}${d.no ? " " + esc(d.no) : ""}</span>${d.postId && get(d.postId) ? `<button class="btn sm ghost" data-open="${esc(d.postId)}">${T("Gönderi kartı")}</button>` : ""}</div>
        <div>${meter(b)}</div></section>
      <div class="box onay ${st.onay ? "yes" : ""}">${b.est ? (st.onay ? `<div class="row"><b>${T("Onaylandı: en fazla {n} kredi · {t}", { n: nf(st.onay.kredi), t: new Date(st.onay.at).toLocaleDateString(G.lang() === "en" ? "en-US" : "tr-TR") })}</b><button class="btn sm ghost" data-stunok="${esc(id)}">${T("Onayı geri al")}</button></div>` : `<div class="row"><span>${T("Bu proje için kredi onayı yok. Onay vermeden üretim başlamaz.")}</span><button class="btn sm orange" data-stok="${esc(id)}">${T("En fazla {n} krediyi onayla", { n: Math.ceil(b.est) })}</button></div>`) : `<b>${T("Ücretsiz")}</b>`}</div>
      <div class="filters stnav sticky">${TABS.map(([k, l]) => `<a href="#/studyo/p/${esc(id)}/${k}" ${k === tab ? 'aria-current="page"' : ""}>${T(l)}</a>`).join("")}</div>
      ${body(p)}
      <section class="box grid" style="gap:.5rem"><h2 class="sec">${T("Claude'a not")}</h2><textarea id="stNote" placeholder="${T("Bu proje için değişmesini istediğin şeyi yaz.")}"></textarea><div><button class="btn sm" data-stnote="${esc(id)}">${T("Notu gönder")}</button></div></section>`;
  }
  const strips = (a) => (a || []).map((c) => `<span class="strip c-${esc(c)}"></span>`).join("");
  function tabScript(p) {
    const s = p.data.senaryo || {}, sl = p.data.slaytlar || [], vo = p.data.vo || [];
    const row = (l, v) => (v ? `<div><dt>${T(l)}</dt><dd>${tagged(v)}</dd></div>` : "");
    return `<section class="box"><dl class="sdl">${row("Özet", s.ozet)}${row("Kanca", s.kanca)}${row("Absürt kural", s.kural)}</dl>
        ${s.zincir?.length ? `<h3>${T("Olay zinciri")}</h3><ol class="chain">${s.zincir.map((x) => `<li>${tagged(x)}</li>`).join("")}</ol>` : ""}</section>
      ${s.not?.length ? `<section class="box notbox"><h2 class="sec">${T("Gayet basit not (katma değer)")}</h2><ul class="tips">${s.not.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${s.soru ? `<p class="small"><span class="muted">${T("Açıklamada geçecek soru")}:</span> ${esc(s.soru)}</p>` : ""}</section>` : ""}
      ${sl.length ? `<section class="grid"><div class="row"><h2 class="sec" style="margin:0">${T("Slaytlar")} (${sl.length})</h2><span class="row" style="gap:.2rem" title="${T("Şerit renkleri")}">${strips(p.data.serit)}</span><button class="btn sm ghost" data-stslides="${esc(p.id)}">${T("Bütün slayt metinlerini kopyala")}</button></div><div class="slides">${sl.map((x, i) => `<div class="slide"><b>${i + 1}</b><p>${esc(x.metin)}</p><small>${T("Görsel")}: ${tagged(x.gorsel || "")}</small></div>`).join("")}</div></section>` : ""}
      ${vo.length ? `<section class="box"><h2 class="sec">${T("Seslendirme ve altyazı")}</h2><table class="votab"><tbody>${vo.map((x) => `<tr><td>${esc(x.t)}</td><td>${esc(x.metin)}</td></tr>`).join("")}</tbody></table></section>` : ""}`;
  }
  function tabSteps(p) {
    const d = p.data, need = d.ihtiyac || [], miss = need.filter((x) => !ready(x));
    const allOpen = steps(p).every((s) => state.st.open[p.id + "/" + s.id]);
    return `<section class="box grid" style="gap:.7rem"><h2 class="sec" style="margin:0">${T("Higgsfield projesi")}</h2><div class="row"><b class="projname">${esc(d.proje?.ad || "")}</b><button class="btn sm" data-stcopy="${esc(d.proje?.ad || "")}">${T("Kopyala")}</button><a class="btn sm ghost" href="${HF}" target="_blank" rel="noopener">${T("Higgsfield'i aç")}</a></div>
        <p class="small"><span class="muted">${T("Klasörler")}:</span> ${(d.proje?.klasor || []).map(esc).join(" · ")}</p>
        ${need.length ? `<div><span class="small" style="font-weight:600">${T("Önce bunlar hazır olmalı")}${miss.length ? ` · ${T("Eksik etiketler")}: ${miss.length}` : ` · ${T("Hepsi hazır.")}`}</span><div class="tags">${need.map(chipTag).join("")}</div></div>` : ""}
        <p class="small muted">${T("Tahmin, her görsel için bir yedek deneme içerir.")}</p></section>
      <div class="row"><button class="btn sm ghost" data-stall="${esc(p.id)}" data-on="${allOpen ? "" : "1"}">${T(allOpen ? "Tüm adımları kapat" : "Tüm adımları aç")}</button></div>
      <section class="steps">${steps(p).map((s, i) => stepHtml(p, s, i)).join("")}</section>`;
  }
  function tabCopy(p) {
    const cap = get(p.data.postId)?.data?.caption || p.data.caption || "";
    return `<section class="box grid" style="gap:.6rem"><div class="row"><h2 class="sec" style="margin:0">${T("Açıklama")}</h2><button class="btn sm" data-stcopy="${esc(cap)}">${T("Kopyala")}</button></div><div class="caption" style="max-height:none">${esc(cap)}</div><p class="small muted">${T("{n} karakter · {h} etiket", { n: cap.length, h: (cap.match(/#[^\s#]+/g) || []).length })}</p></section>
      ${(p.data.hikayeler || []).length ? `<section class="grid"><h2 class="sec" style="margin:0">${T("Hikayeler (günde 4)")}</h2><div class="stories">${p.data.hikayeler.map((h) => `<div class="story"><div class="row"><b>${esc(h.saat)}</b><span class="chip ${h.nasil === "oto" ? "ok" : "warn"}">${T(h.nasil === "oto" ? "Otomatik" : "Elle")}</span></div><p>${esc(h.metin)}</p><small>${T("Görsel")}: ${tagged(h.gorsel || "")}</small><button class="btn sm ghost" data-stcopy="${esc(h.metin)}">${T("Kopyala")}</button></div>`).join("")}</div></section>` : ""}`;
  }
  function tabOut(p) {
    const r = ps(p.id).sonuc || {}, imgs = steps(p).filter((s) => r[s.id]?.img || r[s.id]?.link);
    if (!imgs.length) return `<div class="empty">${T("Henüz sonuç yok. Üretim adımlarında yüklediğin görseller burada toplanır.")}</div>`;
    return `<label class="row small"><input type="checkbox" id="stSafe" ${state.st.safe ? "checked" : ""}> ${T("4:5 alanını göster")}</label>
      <section class="outs ${state.st.safe ? "safe" : ""}">${imgs.map((s) => `<figure><div class="phone">${r[s.id].img ? `<img src="/api/panel/img/${esc(r[s.id].img)}?t=${esc(r[s.id].at || 0)}" alt="">` : `<span class="small">${esc(s.baslik)}</span>`}</div><figcaption><b>${esc(s.baslik)}</b>${s.cikti ? `<br>@${esc(s.cikti)}` : ""}${safeUrl(r[s.id].link) ? `<br><a href="${esc(safeUrl(r[s.id].link))}" target="_blank" rel="noopener">${T("Sonuç linki")}</a>` : ""}</figcaption></figure>`).join("")}</section>`;
  }

  // ---------- Kütüphane ----------
  function assetCard(a) {
    const d = a.data, r = a.sonuc || ps(a.id).sonuc?.main || {}, on = ready(d.tag);
    return `<a class="acard ${on ? "on" : ""}" href="#/studyo/a/${esc(d.tag)}">${r.img ? `<img src="/api/panel/img/${esc(r.img)}?t=${esc(r.at || 0)}" alt="" loading="lazy">` : ""}<b>${esc(d.ad)}</b><span class="tagline">@${esc(d.tag)}</span><span class="small muted">${esc(d.model)} · ${d.hazir ? T("hazır") : T("{n} kredi", { n: nf(d.kredi) })}</span><span class="chip ${on ? "ok" : ""}">${on ? T("hazır") : T("eksik")}</span></a>`;
  }
  // Bölüme özel absürt objeler projede bir adımdır; kütüphanede de görünür.
  const projectObjects = () => prods().flatMap((p) => steps(p).filter((s) => /^obj_/.test(s.cikti || "")).map((s) => ({ id: p.id + "/" + s.id, sonuc: ps(p.id).sonuc?.[s.id] || {}, data: { ...s, tag: s.cikti, cat: "obje", ad: s.baslik.replace(/^[^:]*:\s*/, "") } })));
  function viewLib() {
    const { cat, q } = state.st, all = [...assets(), ...projectObjects()], n = q.toLocaleLowerCase("tr");
    const hit = all.filter((a) => (!cat || a.data.cat === cat) && (!n || (a.data.tag + " " + a.data.ad).toLocaleLowerCase("tr").includes(n)));
    const groups = CATS.filter(([k]) => !cat || k === cat).map(([k, l]) => [l, hit.filter((a) => a.data.cat === k)]).filter(([, x]) => x.length);
    return `${nav("kutuphane")}<p class="muted small">${T("Etiketler Higgsfield'da Element adıdır. Seedream 5.5, Nano Banana 3 ve Happy Wan @ad ile okur. Soul 2.0 ve Soul Cinema @ad okumaz; onlarla ilk görünümü ararsın.")}</p>
      <input type="search" id="stSearch" placeholder="${T("Etiket ara")}" value="${esc(q)}">
      <div class="filters">${[["", "Tümü"], ...CATS].map(([k, l]) => `<button data-stcat="${k}" aria-pressed="${cat === k}">${T(l)} (${all.filter((a) => !k || a.data.cat === k).length})</button>`).join("")}</div>
      ${groups.map(([l, x]) => {
        const by = new Map(); for (const a of x) { const g = a.data.grup || ""; by.set(g, [...(by.get(g) || []), a]); }
        return `<section><h2 class="sec">${T(l)} <span class="chip">${x.filter((a) => ready(a.data.tag)).length}/${x.length}</span></h2>${[...by].map(([g, y]) => `${g ? `<h3 class="grpname">${esc(g)}</h3>` : ""}<div class="agrid">${y.map(assetCard).join("")}</div>`).join("")}</section>`;
      }).join("")}`;
  }
  function viewAsset(tag) {
    const a = assetByTag(tag);
    if (!a) {
      const p = prods().find((x) => steps(x).some((s) => s.cikti === tag)); const s = p && steps(p).find((x) => x.cikti === tag);
      if (!p) return nav("kutuphane") + `<div class="empty">${T("Bu etiket kütüphanede yok.")}</div>`;
      state.st.open[p.id + "/" + s.id] = true;
      return `<div class="row"><a class="btn sm ghost" href="#/studyo/p/${esc(p.id)}/adimlar">‹ ${esc(p.data.title)}</a></div><section class="steps">${stepHtml(p, s, steps(p).indexOf(s))}</section>`;
    }
    const d = a.data, step = { ...d, id: "main", cikti: d.tag }, done = !!(d.hazir || ps(a.id).done?.main);
    const used = prods().filter((p) => (p.data.ihtiyac || []).includes(tag));
    const sib = assets().filter((x) => d.grup && x.data.grup === d.grup && x.id !== a.id);
    return `<div class="row"><a class="btn sm ghost" href="#/studyo/kutuphane">${T("‹ Kütüphane")}</a></div>
      <section class="sthero"><p class="kicker">${T((CATS.find(([k]) => k === d.cat) || [0, ""])[1])}${d.grup ? " · " + esc(d.grup) : ""}</p><h2>${esc(d.ad)}</h2><div class="row"><b class="projname">@${esc(d.tag)}</b><button class="btn sm" data-stcopy="${esc(d.tag)}">${T("Etiketi kopyala")}</button></div>${sib.length ? `<div class="tags">${sib.map((x) => chipTag(x.data.tag)).join("")}</div>` : ""}</section>
      <section class="box grid" style="gap:.8rem">${d.hazir ? `<b>${T("Hazır, Higgsfield'da kayıtlı")} ✓</b>` : `<label class="row"><input type="checkbox" data-stdone="${esc(a.id)}" data-step="main" ${done ? "checked" : ""}> <b>${done ? T("Hazır, Higgsfield'da kayıtlı") : T("Bu adla kayıtlı değil")}</b></label>`}
        ${d.hazir ? "" : specs(step)}${d.refs?.length ? `<div><span class="small muted">${T("Referanslar")}</span><div class="tags">${d.refs.map(chipTag).join("")}</div></div>` : ""}
        ${d.ipucu?.length ? `<ol class="tips">${d.ipucu.map((x) => `<li>${tagged(x)}</li>`).join("")}</ol>` : ""}${promptBox(a.id, step)}${resultHtml(a.id, step)}</section>
      ${used.length ? `<section><h2 class="sec">${T("Kullanıldığı projeler")} (${used.length})</h2><div class="stgrid">${used.slice(0, 12).map(projectCard).join("")}</div></section>` : ""}`;
  }
  function viewBank() {
    const g = get("uretim-banka")?.data?.gruplar || [];
    return `${nav("banka")}<p class="muted small">${T("Herhangi bir prompta eklenebilecek hazır cümleler. Dokun, kopyalansın.")}</p>${g.map((x) => `<section><h2 class="sec">${esc(x.ad)}</h2><div class="bank">${x.liste.map((y) => `<button data-stcopy="${esc(y.en)}"><b>${esc(y.ad)}</b><span>${esc(y.en)}</span></button>`).join("")}</div></section>`).join("")}`;
  }
  function viewCredit() {
    const c = conf(), all = prods(), pe = all.reduce((a, p) => a + budget(p).est, 0), psp = all.reduce((a, p) => a + budget(p).spent, 0);
    const as = assets().filter((a) => !a.data.hazir), ae = as.reduce((a, x) => a + (Number(x.data.kredi) || 0) * (Number(x.data.deneme) || 1), 0), asp = as.reduce((a, x) => a + sum(ps(x.id).harcanan), 0);
    const tile = (n, l, cls = "") => `<div class="box stat ${cls}"><b>${nf(n)}</b><span>${T(l)}</span></div>`;
    const left = c.bakiye - Math.max(0, pe + ae - psp - asp);
    return `${nav("kredi")}<section class="grid g4">${tile(c.bakiye, "Higgsfield bakiyesi")}${tile(pe + ae, "Tahmini toplam")}${tile(psp + asp, "Şimdiye kadar harcanan")}${tile(left, "Tahmine göre kalan", left < 0 ? "orange" : "")}</section>
      <div class="box row"><label class="f" style="flex:1">${T("Bakiyeyi güncelle")}<input type="number" min="0" step="0.1" id="stBal" value="${esc(c.bakiye)}"></label>${c.bakiyeAt ? `<span class="small muted">${T("Bakiye {t} tarihinde yazıldı.", { t: new Date(c.bakiyeAt).toLocaleDateString(G.lang() === "en" ? "en-US" : "tr-TR") })}</span>` : ""}</div>
      <p class="muted small">${T("Karosel sınırı {a}, Reels sınırı {b} kredi. Sınırın %{p} üstüne çıkan proje turuncu olur.", { a: c.karosel, b: c.reel, p: c.uyari })}</p>
      <div class="tablewrap"><table><thead><tr><th>${T("Proje")}</th><th>${T("Tahmin")}</th><th>${T("Harcanan")}</th><th>${T("Sınır")}</th><th>${T("Onay")}</th></tr></thead><tbody>
        <tr><td><a href="#/studyo/kutuphane">${T("Ortak kütüphane")}</a></td><td>${nf(ae)}</td><td>${nf(asp)}</td><td>-</td><td>-</td></tr>
        ${all.map((p) => { const b = budget(p); return `<tr class="lv-${b.level}"><td><a href="#/studyo/p/${esc(p.id)}/adimlar">${esc(p.data.title)}</a><div class="small muted">${esc(niceDate(p.data.date))}</div></td><td>${nf(b.est)}</td><td>${nf(b.spent)}</td><td>${nf(b.lim)}</td><td>${ps(p.id).onay ? T("var") : T("yok")}</td></tr>`; }).join("")}</tbody></table></div>`;
  }

  views.studyo = () => {
    const [a, b, c] = state.sub || [];
    if (a === "p" && b) return viewProject(b, c);
    if (a === "a" && b) return viewAsset(b);
    return ({ kutuphane: viewLib, banka: viewBank, kredi: viewCredit }[a] || viewHome)();
  };
  G.alertHooks.push(() => prods().map((p) => ({ p, b: budget(p) })).filter((x) => x.b.level !== "ok" && get(x.p.data.postId)).map(({ p, b }) => ({ p: get(p.data.postId), level: "warn", text: T("Kredi sınırına yaklaşıldı: {a} / {b}.", { a: nf(Math.max(b.est, b.spent)), b: nf(b.lim) }) })));

  // ---------- Olaylar ----------
  const SEL = "[data-stmonth],[data-stcopy],[data-stprompt],[data-stedit],[data-stsaveedit],[data-stcanceledit],[data-streset],[data-sttoggle],[data-stall],[data-stok],[data-stunok],[data-stnote],[data-stcat],[data-stslides],[data-stunimg]";
  document.addEventListener("click", async (e) => {
    const el = e.target.closest(SEL); if (!el) return;
    const ds = el.dataset, find = (id) => { const o = get(id); if (!o) return null; return o.kind === "asset" ? { ...o.data, id: "main" } : steps(o).find((s) => s.id === ds.step); };
    if (ds.stmonth) { const m = state.st.month; state.st.month = new Date(m.getFullYear(), m.getMonth() + Number(ds.stmonth), 1); G.render(); }
    else if (ds.stcopy !== undefined) copy(ds.stcopy);
    else if (ds.stprompt) copy(promptOf(ds.stprompt, find(ds.stprompt)));
    else if (ds.stslides) copy((get(ds.stslides).data.slaytlar || []).map((x, i) => `${i + 1}. ${x.metin}`).join("\n\n"));
    else if (ds.stedit) { state.st.edit = ds.stedit; G.render(); }
    else if (ds.stcanceledit) { state.st.edit = ""; G.render(); }
    else if (ds.stsaveedit) { const v = $("#stEdit").value; await patch(ds.stsaveedit, (s) => ({ ...s, edits: { ...(s.edits || {}), [ds.step]: v } })); state.st.edit = ""; G.render(); }
    else if (ds.streset) { await patch(ds.streset, (s) => { const x = { ...(s.edits || {}) }; delete x[ds.step]; return { ...s, edits: x }; }); G.render(); }
    else if (ds.sttoggle) { state.st.open[ds.sttoggle] = !state.st.open[ds.sttoggle]; G.render(); }
    else if (ds.stall) { for (const s of steps(get(ds.stall))) state.st.open[ds.stall + "/" + s.id] = !!ds.on; G.render(); }
    else if (ds.stok) {
      const n = Math.ceil(budget(get(ds.stok)).est);
      if (!confirm(T("Bu proje için Higgsfield'da en fazla {n} kredi harcanmasını onaylıyor musun?", { n }))) return;
      await patch(ds.stok, (s) => ({ ...s, onay: { kredi: n, at: Date.now() } })); G.render();
    }
    else if (ds.stunok) { await patch(ds.stunok, (s) => { const x = { ...s }; delete x.onay; return x; }); G.render(); }
    else if (ds.stunimg) { const id = ds.stunimg, r = ps(id).sonuc?.[ds.step]; if (r?.img) await api("img/" + r.img, { method: "DELETE" }).catch(() => {}); await patch(id, (s) => ({ ...s, sonuc: { ...(s.sonuc || {}), [ds.step]: { ...(s.sonuc?.[ds.step] || {}), img: "" } } })); G.render(); }
    else if (ds.stnote) {
      const text = $("#stNote").value.trim(); if (!text) return;
      const p = get(ds.stnote);
      if (await save(uid("cnote"), "cnote", { text: `[Üretim: ${p.data.title}, ${p.data.date}] ${text}`, postId: p.data.postId || "", status: "yeni", created: Date.now() })) { $("#stNote").value = ""; toast(T("Not kaydedildi, Claude görecek")); }
    }
    else if (ds.stcat !== undefined) { state.st.cat = ds.stcat; G.render(); }
  });
  document.addEventListener("change", async (e) => {
    const t = e.target, ds = t.dataset || {};
    if (ds.stdone) { await patch(ds.stdone, (s) => ({ ...s, done: { ...(s.done || {}), [ds.step]: t.checked } })); G.render(); }
    else if (ds.stcost) { const v = t.value === "" ? "" : Math.max(0, Number(t.value) || 0); await patch(ds.stcost, (s) => ({ ...s, harcanan: { ...(s.harcanan || {}), [ds.step]: v } })); G.render(); }
    else if (ds.stlink) { await patch(ds.stlink, (s) => ({ ...s, sonuc: { ...(s.sonuc || {}), [ds.step]: { ...(s.sonuc?.[ds.step] || {}), link: t.value.trim() } } })); G.render(); }
    else if (t.id === "stBal") { await patch("uretim-ayar", (s) => ({ ...s, bakiye: Number(t.value) || 0, bakiyeAt: Date.now() })); G.render(); }
    else if (t.id === "stSafe") { state.st.safe = t.checked; G.render(); }
    else if (ds.stfile && t.files[0]) {
      try {
        toast(T("Yükleniyor..."));
        const id = ds.stfile, imgId = ps(id).sonuc?.[ds.step]?.img || uid("img");
        await api("img/" + imgId, { method: "PUT", body: await shrink(t.files[0], 1080) });
        await patch(id, (s) => ({ ...s, done: { ...(s.done || {}), [ds.step]: true }, sonuc: { ...(s.sonuc || {}), [ds.step]: { ...(s.sonuc?.[ds.step] || {}), img: imgId, at: Date.now() } } }));
        toast(T("Yüklendi")); G.render();
      } catch (err) { toast(err.message); }
    }
  });
  let searchT;
  document.addEventListener("input", (e) => {
    if (e.target.id !== "stSearch") return;
    state.st.q = e.target.value; clearTimeout(searchT);
    searchT = setTimeout(() => { G.render(); const i = $("#stSearch"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250);
  });
})();
