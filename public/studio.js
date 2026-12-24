// Kapak stüdyosu: kendi Gayet Basit kapağını yap, şeritleri sürükle, PNG indir.
// Fotoğraf sadece tarayıcıda kalır, hiçbir yere gönderilmez.
(() => {
  const S = document.getElementById("studio");
  if (!S) return;
  const $ = (q) => S.querySelector(q);
  const cover = $(".cover");
  const C = { orange: "#E8682C", cream: "#F7F4EE", ink: "#161412", mustard: "#F4C430", teal: "#36B5C8", brick: "#C4402E", sky: "#4A80D6" };
  // Şerit eşleşmeleri (marka kiti s.8): açık şeritte siyah yazı, siyah ve tuğla şeritte krem yazı.
  const PAIRS = [
    { id: "krem-siyah", a: "cream", b: "ink" },
    { id: "hardal-siyah", a: "mustard", b: "ink" },
    { id: "krem-tugla", a: "cream", b: "brick" },
    { id: "turkuaz-siyah", a: "teal", b: "ink" },
    { id: "gok-krem", a: "sky", b: "cream" },
  ];
  const textOn = (c) => (c === "ink" || c === "brick" ? C.cream : C.ink);
  const st = { bg: "orange", photo: null, pair: PAIRS[0], swipe: true };
  const pieces = { kick: $(".c-kick"), l1: $(".c-l1"), l2: $(".c-l2") };
  const pos = { kick: [6, 52], l1: [5, 60], l2: [9, 73] };

  const upTr = (s) => s.toLocaleUpperCase("tr-TR");
  function render() {
    const k = $("#s-kick").value.trim(), a = $("#s-l1").value.trim(), b = $("#s-l2").value.trim();
    pieces.kick.textContent = k || " ";
    pieces.kick.hidden = !k;
    pieces.l1.textContent = upTr(a) || " ";
    pieces.l2.textContent = upTr(b) || " ";
    pieces.l1.style.background = C[st.pair.a]; pieces.l1.style.color = textOn(st.pair.a);
    pieces.l2.style.background = C[st.pair.b]; pieces.l2.style.color = textOn(st.pair.b);
    pieces.l1.style.transform = "rotate(-2.2deg)"; pieces.l2.style.transform = "rotate(1.6deg)";
    for (const [k2, el] of Object.entries(pieces)) { el.style.setProperty("--x", pos[k2][0] + "%"); el.style.setProperty("--y", pos[k2][1] + "%"); }
    cover.style.backgroundColor = C[st.bg];
    cover.style.backgroundImage = st.photo ? `url(${st.photo.src})` : "none";
    $(".c-swipe").hidden = !st.swipe;
    // Yayın öncesi kontrol (marka kiti s.17'den otomatik olanlar).
    const words = (a + " " + b).split(/\s+/).filter(Boolean).length;
    const accents = new Set([st.pair.a, st.pair.b, st.photo ? null : st.bg].filter((c) => c && c !== "cream" && c !== "ink"));
    const checks = {
      two: !!a && !!b,
      words: words >= 2 && words <= 7,
      kick: k.length > 0 && /[.:]$/.test(k),
      colors: accents.size <= 2,
      dot: !/\bBAS[I]T\b/.test(upTr(a + " " + b)) || /BASİT/.test(upTr(a + " " + b)),
    };
    for (const [id, ok] of Object.entries(checks)) {
      const li = S.querySelector(`[data-check=${id}]`);
      li.classList.toggle("ok", ok); li.classList.toggle("no", !ok);
    }
  }

  // Şerit sürükleme.
  for (const [key, el] of Object.entries(pieces)) {
    let sx, sy, ox, oy, on = false;
    el.addEventListener("pointerdown", (e) => {
      on = true; el.setPointerCapture(e.pointerId); el.classList.add("grab");
      sx = e.clientX; sy = e.clientY; ox = pos[key][0]; oy = pos[key][1];
    });
    el.addEventListener("pointermove", (e) => {
      if (!on) return;
      const r = cover.getBoundingClientRect();
      pos[key][0] = Math.max(0, Math.min(90, ox + ((e.clientX - sx) / r.width) * 100));
      pos[key][1] = Math.max(0, Math.min(90, oy + ((e.clientY - sy) / r.height) * 100));
      el.style.setProperty("--x", pos[key][0] + "%"); el.style.setProperty("--y", pos[key][1] + "%");
    });
    const up = () => { on = false; el.classList.remove("grab"); };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  }

  // Zemin renkleri.
  const sw = $(".swatches");
  for (const name of ["orange", "mustard", "teal", "sky", "brick", "ink", "cream"]) {
    const b = document.createElement("button");
    b.type = "button"; b.style.background = C[name]; b.setAttribute("aria-label", name); b.setAttribute("aria-pressed", String(name === st.bg));
    b.onclick = () => { st.bg = name; st.photo = null; sw.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); render(); };
    sw.appendChild(b);
  }
  // Şerit eşleşmeleri.
  const pr = $(".pairs");
  PAIRS.forEach((p, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.setAttribute("aria-pressed", String(i === 0));
    b.innerHTML = `<span style="display:inline-block;width:14px;height:14px;background:${C[p.a]};border:1px solid #fff5;vertical-align:-2px"></span> <span style="display:inline-block;width:14px;height:14px;background:${C[p.b]};border:1px solid #fff5;vertical-align:-2px"></span>`;
    b.setAttribute("aria-label", p.id);
    b.onclick = () => { st.pair = p; pr.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); render(); };
    pr.appendChild(b);
  });
  $("#s-photo").addEventListener("change", (e) => {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image(); img.onload = () => { st.photo = img; render(); };
    img.src = URL.createObjectURL(f);
  });
  $("#s-swipe").addEventListener("change", (e) => { st.swipe = e.target.checked; render(); });
  ["#s-kick", "#s-l1", "#s-l2"].forEach((q) => $(q).addEventListener("input", render));
  $("#s-random").addEventListener("click", () => {
    const en = document.documentElement.lang === "en";
    const ideas = en ? [
      ["Monday, 8:58 AM.", "MOTIVATION", "ISN'T A BUS."], ["When it snows, everyone asks.", "WHERE IS", "THE CAR?"], ["Sunday evening, 9:40 PM.", "YOU REHEATED", "THE TEA AGAIN."],
    ] : [
      ["Pazartesi, saat 08:58.", "MOTİVASYON", "OTOBÜS DEĞİL."], ["Kar yağınca herkes aynı soruyu sorar.", "ARABA", "NEREDE?"], ["Pazar akşamı, saat 21:40.", "ÇAYI ÜÇ KEZ", "ISITTIN."],
      ["Cuma gecesi.", "PLAN YOK,", "EN İYİ PLAN BU."], ["Eve girince.", "ANAHTAR KİLİTTE,", "GİRMEDİN."],
    ];
    const [k, a, b] = ideas[Math.floor(Math.random() * ideas.length)];
    $("#s-kick").value = k; $("#s-l1").value = a; $("#s-l2").value = b; render();
  });

  // PNG çıktısı: 1080x1350, yırtık kenarlı şeritlerle.
  function torn(ctx, x, y, w, h, seed) {
    let r = seed; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    ctx.beginPath(); ctx.moveTo(x, y + rnd() * 6);
    for (let i = 1; i <= 16; i++) ctx.lineTo(x + (w * i) / 16, y + rnd() * 8);
    for (let i = 1; i <= 4; i++) ctx.lineTo(x + w - rnd() * 6, y + (h * i) / 4);
    for (let i = 15; i >= 0; i--) ctx.lineTo(x + (w * i) / 16, y + h - rnd() * 8);
    for (let i = 3; i >= 1; i--) ctx.lineTo(x + rnd() * 6, y + (h * i) / 4);
    ctx.closePath();
  }
  async function exportPng() {
    await Promise.all(["400 120px Anton", "italic 600 40px 'Crimson Text'", "400 30px 'Archivo Black'"].map((f) => document.fonts.load(f)));
    const W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = C[st.bg]; ctx.fillRect(0, 0, W, H);
    if (st.photo) {
      const im = st.photo, s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
      ctx.drawImage(im, (W - im.naturalWidth * s) / 2, (H - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s);
    }
    const cr = cover.getBoundingClientRect(), k = W / cr.width;
    const strip = (el, font, bg, fg, rot, seed, alpha) => {
      if (el.hidden || !el.textContent.trim()) return;
      const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      const x = (r.left - cr.left) * k, y = (r.top - cr.top) * k;
      const w = el.offsetWidth * k, h = el.offsetHeight * k;
      ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate((rot * Math.PI) / 180);
      ctx.globalAlpha = alpha; ctx.shadowColor = "#0005"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
      ctx.fillStyle = bg; torn(ctx, -w / 2, -h / 2, w, h, seed); ctx.fill();
      ctx.globalAlpha = 1; ctx.shadowColor = "transparent";
      ctx.fillStyle = fg; ctx.font = font.replace("{s}", parseFloat(cs.fontSize) * k + "px");
      ctx.textBaseline = "middle"; ctx.textAlign = "left";
      ctx.fillText(el.textContent, -w / 2 + parseFloat(cs.paddingLeft) * k, 0 + h * 0.04);
      ctx.restore();
    };
    const op = st.photo ? 0.9 : 1;
    strip(pieces.kick, "italic 600 {s} 'Crimson Text'", C.cream, C.ink, -1.4, 7, op);
    strip(pieces.l1, "400 {s} Anton", C[st.pair.a], textOn(st.pair.a), -2.2, 11, op);
    strip(pieces.l2, "400 {s} Anton", C[st.pair.b], textOn(st.pair.b), 1.6, 23, op);
    const tag = (txt, right) => {
      ctx.font = "400 30px 'Archivo Black'"; const tw = ctx.measureText(txt).width + 30;
      const x = right ? W - 43 - tw : 43, y = H - 47 - 46;
      ctx.fillStyle = C.cream; ctx.fillRect(x, y, tw, 46); ctx.fillStyle = C.ink; ctx.textBaseline = "middle"; ctx.fillText(txt, x + 15, y + 24);
    };
    tag("@gayetbasit", false);
    if (st.swipe) tag(document.documentElement.lang === "en" ? "Swipe >" : "Kaydır >", true);
    const a = document.createElement("a");
    a.download = "gayetbasit-kapak.png"; a.href = cv.toDataURL("image/png"); a.click();
  }
  $("#s-download").addEventListener("click", exportPng);
  document.fonts.ready.then(render);
  render();
})();
