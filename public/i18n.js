// Dil seçimi (TR / EN). Seçim gayetbasit.com ve panel.gayetbasit.com'da hatırlanır.
(() => {
  const KEY = "gb_lang";
  const read = () => {
    const m = document.cookie.match(/(?:^|;\s*)gb_lang=(tr|en)/);
    if (m) return m[1];
    try { const v = localStorage.getItem(KEY); if (v === "tr" || v === "en") return v; } catch {}
    return "tr";
  };
  const save = (lang) => {
    const host = location.hostname.endsWith("gayetbasit.com") ? "; domain=.gayetbasit.com" : "";
    document.cookie = `gb_lang=${lang}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}${host}`;
    try { localStorage.setItem(KEY, lang); } catch {}
  };
  const apply = (lang) => {
    const root = document.documentElement;
    root.lang = lang;
    if (!root.dataset.titleTr) root.dataset.titleTr = document.title;
    if (root.dataset.titleEn) document.title = lang === "en" ? root.dataset.titleEn : root.dataset.titleTr;
    for (const el of document.querySelectorAll("[data-en]")) {
      if (el.dataset.tr === undefined) el.dataset.tr = el.textContent;
      el.textContent = lang === "en" ? el.dataset.en : el.dataset.tr;
    }
    for (const el of document.querySelectorAll("[data-en-label]")) {
      if (el.dataset.trLabel === undefined) el.dataset.trLabel = el.getAttribute("aria-label") || "";
      el.setAttribute("aria-label", lang === "en" ? el.dataset.enLabel : el.dataset.trLabel);
    }
    for (const b of document.querySelectorAll("[data-set-lang]")) b.setAttribute("aria-pressed", String(b.dataset.setLang === lang));
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-set-lang]");
    if (!b) return;
    save(b.dataset.setLang);
    apply(b.dataset.setLang);
  });
  apply(read());
})();
