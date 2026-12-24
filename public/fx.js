// Gayet Basit hareket katmanı: imleç, sahne fiziği, eğim, mıknatıs, belirme, canlı kicker.
// Hareket azaltma tercihi olanlarda sadece sakin hali gösterir.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  root.classList.add("fx");

  // Fare konumu, sayfa genelinde -1..1 aralığında CSS değişkeni olarak.
  const m = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0, sx: 0, sy: 0 };
  addEventListener("pointermove", (e) => {
    m.x = e.clientX; m.y = e.clientY;
    m.nx = (e.clientX / innerWidth) * 2 - 1;
    m.ny = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  // Canlı kicker: "Perşembe akşamı, saat 18:42" (İstanbul saati).
  const kick = () => {
    const en = root.lang === "en";
    const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Istanbul" }));
    const h = now.getHours(), hm = `${String(h).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const daysTr = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
    const daysEn = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const partTr = h < 5 ? "gecesi" : h < 11 ? "sabahı" : h < 14 ? "öğlesi" : h < 17 ? "öğleden sonrası" : h < 22 ? "akşamı" : "gecesi";
    const partEn = h < 5 ? "night" : h < 11 ? "morning" : h < 14 ? "noon" : h < 17 ? "afternoon" : h < 22 ? "evening" : "night";
    for (const el of document.querySelectorAll("[data-live-kicker]")) {
      el.textContent = en ? `${daysEn[now.getDay()]} ${partEn}, ${hm}` : `${daysTr[now.getDay()]} ${partTr}, saat ${hm}`;
    }
  };
  kick(); setInterval(kick, 20000);
  new MutationObserver(kick).observe(root, { attributes: true, attributeFilter: ["lang"] });

  // Belirme.
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: 0.15 });
  document.querySelectorAll("[data-reveal]").forEach((el, i) => {
    el.style.setProperty("--d", `${(Number(el.dataset.reveal) || 0) * 90}ms`);
    io.observe(el);
  });

  // İmleç.
  let cur, ring, label;
  if (fine && !reduce) {
    cur = document.createElement("div"); cur.className = "cur";
    ring = document.createElement("div"); ring.className = "cur-ring";
    label = document.createElement("span"); ring.appendChild(label);
    document.body.append(ring, cur);
    root.classList.add("has-cur");
    document.addEventListener("pointerover", (e) => {
      const t = e.target.closest("[data-cursor], a, button, input, textarea, select, label");
      ring.classList.toggle("big", !!t);
      label.textContent = t?.dataset.cursor ? (root.lang === "en" ? (t.dataset.cursorEn || t.dataset.cursor) : t.dataset.cursor) : "";
      ring.classList.toggle("txt", !!label.textContent);
    });
    addEventListener("pointerdown", () => ring.classList.add("down"));
    addEventListener("pointerup", () => ring.classList.remove("down"));
  }

  // Mıknatıs düğmeler.
  const mags = [...document.querySelectorAll("[data-magnetic], .btn")];
  // Eğim (polaroid, kart).
  const tilts = new Set(document.querySelectorAll("[data-tilt]"));
  window.gbTilt = (el) => tilts.add(el);

  // Sahne: sürüklenebilir, fırlatılabilir absürt objeler.
  const bodies = [];
  const scenes = [...document.querySelectorAll("[data-scene]")];
  function addBody(el, scene) {
    const depth = Number(el.dataset.depth || 1);
    const b = { el, scene, depth, x: 0, y: 0, vx: 0, vy: 0, r: Number(el.dataset.rot || 0), vr: 0, drag: false, px: 0, py: 0, ox: 0, oy: 0, lt: 0 };
    bodies.push(b);
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      b.drag = true; b.ox = e.clientX - b.x; b.oy = e.clientY - b.y; b.px = e.clientX; b.py = e.clientY; b.lt = performance.now();
      el.classList.add("grab");
      el.style.zIndex = String(++z);
    });
    el.addEventListener("pointermove", (e) => {
      if (!b.drag) return;
      const t = performance.now(), dt = Math.max(16, t - b.lt);
      b.vx = (e.clientX - b.px) / dt * 16; b.vy = (e.clientY - b.py) / dt * 16;
      b.vr = clamp(b.vx * 0.6, -12, 12);
      b.px = e.clientX; b.py = e.clientY; b.lt = t;
      b.x = e.clientX - b.ox; b.y = e.clientY - b.oy;
    });
    const up = () => { b.drag = false; el.classList.remove("grab"); };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    el.addEventListener("dblclick", () => { b.x = 0; b.y = 0; b.vx = b.vy = 0; b.r = Number(el.dataset.rot || 0); });
  }
  let z = 10;
  scenes.forEach((s) => s.querySelectorAll(".obj").forEach((el) => addBody(el, s)));

  let t0 = performance.now();
  function frame(t) {
    const dt = Math.min(2, (t - t0) / 16.67); t0 = t;
    m.sx = lerp(m.sx, m.nx, 0.08 * dt); m.sy = lerp(m.sy, m.ny, 0.08 * dt);
    root.style.setProperty("--mx", m.sx.toFixed(4));
    root.style.setProperty("--my", m.sy.toFixed(4));

    if (cur) {
      cur.style.transform = `translate(${m.x}px, ${m.y}px)`;
      const rx = lerp(parseFloat(ring.dataset.x || m.x), m.x, 0.2 * dt), ry = lerp(parseFloat(ring.dataset.y || m.y), m.y, 0.2 * dt);
      ring.dataset.x = rx; ring.dataset.y = ry;
      ring.style.transform = `translate(${rx}px, ${ry}px)`;
    }

    if (!reduce) {
      for (const el of mags) {
        const r = el.getBoundingClientRect(); if (!r.width) continue;
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = m.x - cx, dy = m.y - cy, d = Math.hypot(dx, dy);
        const k = d < 120 ? (1 - d / 120) : 0;
        el.style.translate = `${(dx * 0.25 * k).toFixed(1)}px ${(dy * 0.35 * k).toFixed(1)}px`;
      }
      for (const el of tilts) {
        const r = el.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
        const inside = m.x > r.left - 40 && m.x < r.right + 40 && m.y > r.top - 40 && m.y < r.bottom + 40;
        const tx = inside ? ((m.y - r.top) / r.height - 0.5) * -14 : 0;
        const ty = inside ? ((m.x - r.left) / r.width - 0.5) * 14 : 0;
        const cx = lerp(Number(el.dataset.tx || 0), tx, 0.12 * dt), cy = lerp(Number(el.dataset.ty || 0), ty, 0.12 * dt);
        el.dataset.tx = cx; el.dataset.ty = cy;
        el.style.setProperty("--rx", `${cx.toFixed(2)}deg`); el.style.setProperty("--ry", `${cy.toFixed(2)}deg`);
        el.style.setProperty("--gx", `${(((m.x - r.left) / r.width) * 100).toFixed(1)}%`);
        el.style.setProperty("--gy", `${(((m.y - r.top) / r.height) * 100).toFixed(1)}%`);
      }
      for (const b of bodies) {
        if (!b.drag) {
          b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
          b.vx *= Math.pow(0.94, dt); b.vy *= Math.pow(0.94, dt); b.vr *= Math.pow(0.9, dt);
          // Sahne sınırına çarpınca seker.
          const sr = b.scene.getBoundingClientRect(), er = b.el.getBoundingClientRect();
          if (er.left < sr.left) { b.x += sr.left - er.left; b.vx = Math.abs(b.vx) * 0.6; }
          if (er.right > sr.right) { b.x -= er.right - sr.right; b.vx = -Math.abs(b.vx) * 0.6; }
          if (er.top < sr.top) { b.y += sr.top - er.top; b.vy = Math.abs(b.vy) * 0.6; }
          if (er.bottom > sr.bottom) { b.y -= er.bottom - sr.bottom; b.vy = -Math.abs(b.vy) * 0.6; }
        }
        const px = m.sx * 26 * b.depth, py = m.sy * 18 * b.depth;
        const bob = Math.sin(t / 1000 * (0.6 + b.depth * 0.2) + b.depth * 3) * 6;
        b.el.style.transform = `translate(${(b.x + px).toFixed(1)}px, ${(b.y + py + bob).toFixed(1)}px) rotate(${b.r.toFixed(1)}deg)`;
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Kayan şerit: kaydırma hızıyla hızlanır.
  const marquees = [...document.querySelectorAll("[data-marquee]")];
  if (marquees.length && !reduce) {
    let last = scrollY, v = 0, off = 0;
    const loop = () => {
      v = lerp(v, Math.abs(scrollY - last), 0.1); last = scrollY;
      off -= 0.6 + v * 0.4;
      for (const mq of marquees) {
        const w = mq.firstElementChild.offsetWidth || 1;
        if (-off > w) off += w;
        mq.style.transform = `translateX(${off}px)`;
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
})();

// Film: kaydırma ilerlemesi videonun zamanını sürer (tek plan, tüm kareler anahtar kare).
(() => {
  const sec = document.querySelector("[data-film]");
  if (!sec) return;
  const v = sec.querySelector("video"), beats = [...sec.querySelectorAll(".film-beat")];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) { v.loop = true; v.play().catch(() => {}); return; }
  let target = 0, shown = 0, ready = false;
  v.addEventListener("loadedmetadata", () => { ready = true; });
  // iOS videoyu ancak bir kez oynatılınca sarmaya izin verir.
  const unlock = () => { v.play().then(() => v.pause()).catch(() => {}); removeEventListener("touchstart", unlock); };
  addEventListener("touchstart", unlock, { passive: true });
  const tick = () => {
    const r = sec.getBoundingClientRect(), total = r.height - innerHeight;
    target = Math.max(0, Math.min(1, -r.top / total));
    shown += (target - shown) * 0.12;
    sec.style.setProperty("--fp", shown.toFixed(4));
    if (ready && v.duration && Math.abs(v.currentTime - shown * v.duration) > 0.03) v.currentTime = shown * (v.duration - 0.05);
    let active = -1;
    beats.forEach((b, i) => { if (shown >= Number(b.dataset.at)) active = i; });
    beats.forEach((b, i) => b.classList.toggle("on", i === active && r.top < innerHeight * 0.5 && r.bottom > innerHeight));
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
