(async () => {
  for (const box of document.querySelectorAll("[data-ig]")) {
    const n = box.dataset.ig === "12" ? 12 : 3;
    try {
      const r = await fetch("/api/instagram?n=" + n, { cache: "no-store" });
      if (!r.ok) throw 0;
      const { posts } = await r.json();
      if (!posts || !posts.length) throw 0;
      const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
      box.innerHTML = posts.map((p) => `
        <a class="tile" data-tilt data-cursor="AÇ" data-cursor-en="OPEN" href="${p.link}" rel="noopener" target="_blank">
          <img src="${p.image}" alt="${esc(p.caption)}" referrerpolicy="no-referrer" loading="lazy">
          ${n === 12 ? `<span class="cap">${esc(p.caption)}</span>` : ""}
        </a>`).join("");
      box.querySelectorAll("[data-tilt]").forEach((el) => window.gbTilt && window.gbTilt(el));
      const fb = document.getElementById(box.dataset.fallback || "");
      if (fb) fb.hidden = true;
    } catch (e) {
      box.hidden = true;
    }
  }
})();
