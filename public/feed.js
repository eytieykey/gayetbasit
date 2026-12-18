(async () => {
  const box = document.getElementById("ig-feed");
  if (!box) return;
  try {
    const r = await fetch("/api/instagram", { cache: "no-store" });
    if (!r.ok) throw 0;
    const { posts } = await r.json();
    if (!posts || !posts.length) throw 0;
    box.innerHTML = posts.map((p) => `
      <a class="tile" href="${p.link}" rel="noopener" target="_blank">
        <img src="${p.image}" alt="${p.caption.replace(/"/g, "&quot;")}" referrerpolicy="no-referrer" loading="lazy">
      </a>`).join("");
  } catch (e) {
    box.hidden = true;
  }
})();
