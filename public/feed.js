(async () => {
  const box = document.getElementById("ig-feed");
  if (!box) return;
  try {
    const r = await fetch("/api/instagram");
    if (!r.ok) throw 0;
    const { posts } = await r.json();
    if (!posts || !posts.length) throw 0;
    box.innerHTML = posts.map((p, i) => `
      <a class="photo p${i + 1}" href="${p.link}" rel="noopener" target="_blank">
        <img src="${p.image}" alt="${p.caption.replace(/"/g, "&quot;")}" referrerpolicy="no-referrer" loading="lazy">
        <span class="tag">${p.type === "VIDEO" ? "Reels" : "Gönderi"}</span>
      </a>`).join("");
  } catch (e) {
    box.hidden = true;
  }
})();
