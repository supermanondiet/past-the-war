/* =========================================================
   PAST THE WAR · the scroll engine
   Scroll is the camera. Cues in the story change the world
   (environment, light, sound, weather). Panels tilt and drift
   past like pages caught in wind. Sequences hold the frame
   while the image breathes.
   ========================================================= */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeIO = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const pair = (s, d = "0,0") => (s || d).split(",").map(Number);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touch = matchMedia("(hover: none)").matches;
  const smallMQ = matchMedia("(max-width: 820px)");          // must match the <picture> sources in index.html
  const saveData = !!(navigator.connection && navigator.connection.saveData);

  const body = document.body;
  const world = $("#world"), story = $("#story"), flashEl = $("#flash"), progressEl = $("#progress");
  const fxBack = $("#fx-back"), fxFront = $("#fx-front");

  let vh = innerHeight, vw = innerWidth, sy = scrollY, docH = 1;
  let portrait = vw / vh < 1, narrow = vw < 700;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  let started = false, shake = 0, autoScroll = false, autoY = null, lastT = performance.now();

  /* ---------- shake ----------
     Each shaking thing draws from its own channel, a value in -0.5..0.5. On a desktop that is a fresh random every
     frame. On a phone or tablet it is a tremor instead: random values eased into one another about 14 times a
     second, so the frame shakes like a handheld camera at any refresh rate, and the eye can still hold on to it. */
  const jolt = () => {
    if (!touch) return () => Math.random() - 0.5;
    let a = 0, b = Math.random() - 0.5, ph = 0;
    return dt => { ph += dt * 14; while (ph >= 1) { ph -= 1; a = b; b = Math.random() - 0.5; } return a + (b - a) * ph * ph * (3 - 2 * ph); };
  };
  // shake is sized in desktop pixels; a phone or tablet takes the same share of its own, smaller screen
  let qx = 1, qy = 1;
  const worldJ = [jolt(), jolt()], storyJ = [jolt(), jolt()];

  /* ---------- grain texture (generated, no asset) ---------- */
  (() => {
    const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d");
    const d = x.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); $("#grain").style.backgroundImage = `url(${c.toDataURL()})`;
    $("#grain").style.inset = "-10%";
  })();

  /* ---------- small-screen copy ---------- */
  if (touch) {
    const l = $("[data-start-label]"); if (l) l.textContent = "Tap to begin";
    const h = $("[data-lantern-hint]"); if (h) h.textContent = "Tap the river to light a lantern";
  }

  /* ---------- environments ---------- */
  const envs = {};
  $$(".env").forEach(el => {
    envs[el.dataset.env] = { el, layers: $$(".layer", el).map(l => ({ el: l, depth: +l.dataset.depth || 0, drift: +l.dataset.drift || 0, ground: +l.dataset.ground || 0, jx: jolt(), jy: jolt() })) };
  });

  /* ---------- drifting cloud bands (the sky never stops moving) ---------- */
  const cloudReady = [];
  const cloudBands = $$(".clouds").map(el => {
    const url = smallMQ.matches ? el.dataset.src.replace(/\.webp$/, "-m.webp") : el.dataset.src;
    const track = document.createElement("div"); track.className = "track";
    track.style.backgroundImage = `url("${url}")`; el.appendChild(track);
    const c = { el, track, env: el.closest(".env"), speed: +el.dataset.speed || 10, off: Math.random() * 5000, ar: 2, tile: 0, map: null, mw: 0, mh: 0, rect: null, op: 1 };
    const im = new Image();
    cloudReady.push(new Promise(res => {
      im.onload = () => {
        c.ar = im.naturalWidth / im.naturalHeight; sizeCloud(c);
        // a tiny alpha map of the painting, so planes can tell when they are inside the cloud
        c.mw = 256; c.mh = 40;
        const cv = document.createElement("canvas"); cv.width = c.mw; cv.height = c.mh;
        const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(im, 0, 0, c.mw, c.mh);
        const d = cx.getImageData(0, 0, c.mw, c.mh).data; c.map = new Uint8Array(c.mw * c.mh);
        for (let i = 0; i < c.map.length; i++) c.map[i] = d[i * 4 + 3];
        c.op = parseFloat(getComputedStyle(el).opacity) || 1;
        res();
      };
      im.onerror = res;
    }));
    im.src = url;
    return c;
  });
  // how much cloud (0..1) covers a point on screen, for one band
  function cloudAt(c, x, y) {
    const r = c.rect; if (!c.map || !r || y < r.top || y > r.bottom || !c.tile) return 0;
    const v = (y - r.top) / r.height;
    const u = ((((x - r.left + (c.off % c.tile)) % c.tile) + c.tile) % c.tile) / c.tile;
    return (c.map[Math.min(c.mh - 1, (v * c.mh) | 0) * c.mw + Math.min(c.mw - 1, (u * c.mw) | 0)] / 255) * c.op;
  }
  function sizeCloud(c) {
    c.tile = Math.max(1, c.el.offsetHeight * c.ar);
    const need = Math.max(c.el.offsetWidth, innerWidth * 1.2) + c.tile * 2;   // always at least one spare tile beyond the edge
    c.track.style.width = Math.ceil(Math.ceil(need / c.tile) * c.tile) + "px";
  }
  function tickClouds(dt) {
    for (const c of cloudBands) {
      if (!c.env.classList.contains("on") || !c.tile) continue;
      c.off += c.speed * dt * (vw / 1440);
      c.track.style.transform = `translate3d(${(-(c.off % c.tile)).toFixed(1)}px,0,0)`;
    }
  }
  // where the cloud bands and bomber tiers sit on screen, read once at the top of the frame, before any style is
  // written: reading a box after a write makes the browser recompute every style first, on every read
  function readSky() {
    for (const c of cloudBands) c.rect = c.tile && c.env.classList.contains("on") ? c.el.getBoundingClientRect() : null;
    for (const h of flyerHosts) h.rect = h.env.classList.contains("on") ? h.el.getBoundingClientRect() : null;
  }

  /* ---------- lightning: the sky lights up behind the bombers, and for an instant you see their shape ---------- */
  const bolts = $$(".lightning").map(el => ({ el, env: el.closest(".env"), next: 0 }));
  function tickLightning(t) {
    for (const b of bolts) {
      if (!b.env.classList.contains("on") || !started) continue;
      if (!b.next) b.next = t + 2500 + Math.random() * 4000;
      if (t < b.next) continue;
      b.next = t + 5000 + Math.random() * 9000;
      b.el.style.setProperty("--lx", (15 + Math.random() * 70).toFixed(0) + "%");
      b.el.style.setProperty("--ly", (5 + Math.random() * 30).toFixed(0) + "%");
      const k = 0.55 + Math.random() * 0.45;
      // with reduced motion: one slow glow instead of a flicker (no rapid flashes)
      b.el.animate(reduced
        ? [{ opacity: 0 }, { opacity: 0.32 * k, offset: 0.3 }, { opacity: 0 }]
        : [{ opacity: 0 }, { opacity: 0.95 * k, offset: 0.04 }, { opacity: 0.15, offset: 0.12 }, { opacity: 0.8 * k, offset: 0.2 },
           { opacity: 0.05, offset: 0.34 }, { opacity: 0.45 * k, offset: 0.42 }, { opacity: 0 }],
        { duration: reduced ? 1800 : 900 + Math.random() * 500, easing: "linear" });
      Sound.thunder(0.4 + Math.random() * 2.2, 0.45 + k * 0.4);
    }
  }

  /* ---------- the bomber sky: five depth tiers, from specks at the horizon to shadows overhead ----------
     Each tier is its own parallax layer (scroll + pointer) and also flies at its own speed, so the
     sky has real depth: far planes crawl, near planes sweep past. The sky never empties. */
  const PLANES = ["assets/layers/plane_side.webp", "assets/layers/plane_below.webp"];
  const TIERS = [
    //  width vw     top vh      speed vw/s     count  opacity blur  bomb depth   cell  cloud density that swallows it
    { w: [3, 4.2],  y: [34, 48], v: [0.5, 0.75], n: 15, op: 0.3,  bl: 1.1, z: null,        cell: 3, hide: [0.3, 0.52] },
    { w: [6, 8.5],  y: [26, 42], v: [0.85, 1.2], n: 10, op: 0.42, bl: 0.7, z: [0.06, 0.12], cell: 3, hide: [0.48, 0.58] },
    { w: [11, 15],  y: [17, 34], v: [1.4, 1.9],  n: 7,  op: 0.6,  bl: 0.35, z: [0.12, 0.25], cell: 3, hide: [0.4, 0.56] },
    { w: [22, 30],  y: [10, 26], v: [2.3, 3.0],  n: 4,  op: 0.82, bl: 0,   z: [0.28, 0.5],  cell: 2, hide: [0.11, 0.19] },
    { w: [54, 72],  y: [12, 28], v: [3.6, 4.6],  n: 1,  op: 0.97, bl: 0,   z: [0.5, 0.85],  cell: 1, hide: null },
  ];
  // on a tall, narrow screen a "vw" is tiny: planes are drawn larger and the sky holds fewer of them
  const NARROW_W = [1.9, 1.75, 1.55, 1.35, 1.12], NARROW_N = [0.45, 0.55, 0.7, 0.75, 1];
  const tierN = (h) => narrow ? Math.max(1, Math.round(h.tier.n * NARROW_N[h.ti])) : h.tier.n;
  const tierW = (h) => narrow ? NARROW_W[h.ti] : 1;
  const PLANE_AR = [393 / 1395, 653 / 1334];   // height / width of each silhouette
  const rnd = (a) => a[0] + Math.random() * (a[1] - a[0]);
  const flyerHosts = $$(".flyers").map(el => {
    // the cloud bands painted in front of this tier: these are what can swallow its planes
    const occ = cloudBands.filter(c => c.env === el.closest(".env") && (el.compareDocumentPosition(c.el) & Node.DOCUMENT_POSITION_FOLLOWING));
    return { el, tier: TIERS[+el.dataset.tier], ti: +el.dataset.tier, env: el.closest(".env"), planes: [], cool: 0, inited: false, occ: occ.slice(0, 2) };
  });
  window.__sky = { flyerHosts, cloudAt };   // inspection hook for tuning
  function addPlane(h, x, y, w, v) {
    const T = h.tier;
    const img = document.createElement("img"); img.alt = ""; img.className = "plane"; img.decoding = "async";
    const kind = h.ti >= 2 && Math.random() < 0.3 ? 1 : 0;
    img.src = PLANES[kind];
    img.style.width = w.toFixed(2) + "vw"; img.style.opacity = T.op;
    if (T.bl && !narrow) img.style.filter = `blur(${T.bl}px)`;   // blur is costly on phones; size and haze already tell the distance
    h.el.appendChild(img);
    h.planes.push({ img, x, y, w, v, ar: PLANE_AR[kind], vis: 1, drop: 0.5 + Math.random() * 2, stick: 0, phase: Math.random() * 6 });
  }
  // sample the clouds in front of a plane at its tail, belly and nose: deep cloud hides it
  function occlusion(h, p, hr, yy) {
    if (!h.occ.length) return 0;
    const pw = p.w * vw / 100, ph = pw * p.ar;
    const x0 = hr.left + p.x * vw / 100, cy = hr.top + yy * vh / 100 + ph * 0.5;
    let sum = 0;
    for (const f of [0.18, 0.5, 0.82]) {
      let a = 0; for (const c of h.occ) a = Math.max(a, cloudAt(c, x0 + pw * f, cy));
      sum += a;
    }
    return sum / 3;
  }
  function spawnCell(h, x) {
    const T = h.tier, k0 = tierW(h), w = rnd(T.w) * k0, y = rnd(T.y), v = rnd(T.v);
    const k = Math.min(T.cell, tierN(h) - h.planes.length);
    for (let i = 0; i < k; i++) {   // an echelon: each wingman behind and stepped up or down
      const s = 1 - i * 0.1;
      addPlane(h, x - i * w * 0.95, y + (i ? (i % 2 ? 1 : -1) * w * 0.32 * (narrow ? vw / vh : 1) : 0), w * s, v);
    }
    if (h.ti >= 3 && started && h.env.classList.contains("on")) Sound.bomber((104 + w * k) / v, h.ti === 4 ? 0.55 : 0.22);
  }
  function tickFlyers(t, dt) {
    const lvl = FX.bombLevel;
    for (const h of flyerHosts) {
      if (!h.env.classList.contains("on")) continue;
      const T = h.tier, N = tierN(h), maxW = T.w[1] * tierW(h);
      if (!h.inited) {   // the sky is already full when you arrive
        h.inited = true;
        let guard = 0;
        while (h.planes.length < N && guard++ < 20) spawnCell(h, -10 + Math.random() * 105);
      }
      h.cool -= dt;
      if (h.planes.length < N && h.cool <= 0) {
        spawnCell(h, -maxW - 4 - Math.random() * 8);
        const travel = (104 + maxW) / ((T.v[0] + T.v[1]) / 2);
        h.cool = (travel / N) * Math.min(T.cell, N) * (0.5 + Math.random());
      }
      const hr = h.rect || h.el.getBoundingClientRect();   // (no rect yet only on the frame the set comes on stage)
      for (let i = h.planes.length - 1; i >= 0; i--) {
        const p = h.planes[i];
        p.x += p.v * dt;
        const bob = Math.sin(t / 2100 + p.phase) * (0.15 + h.ti * 0.12);
        p.img.style.transform = `translate3d(${p.x.toFixed(2)}vw,${(p.y + bob).toFixed(2)}vh,0) rotate(${(Math.sin(t / 2900 + p.phase) * 0.6).toFixed(2)}deg)`;
        // fly into the cloud and vanish; come out of it and harden again
        // thin cloud only veils (the cloud layer in front does that); only the dense heart of a cloud swallows a plane
        p.occ = T.hide ? occlusion(h, p, hr, p.y + bob) : 0;
        const want = T.hide ? 1 - clamp((p.occ - T.hide[0]) / (T.hide[1] - T.hide[0]), 0, 0.95) : 1;
        p.vis += (want - p.vis) * Math.min(1, dt * 5);
        p.img.style.opacity = (T.op * p.vis).toFixed(3);
        if (p.x > 104) { p.img.remove(); h.planes.splice(i, 1); continue; }
        // sticks of bombs from the bay while the raid is on
        if (T.z && lvl > 0.15 && started && p.x > -p.w * 0.5 && p.x < 96) {
          p.drop -= dt;
          if (p.drop <= 0) {
            if (p.stick <= 0) p.stick = 4 + h.ti * 3 + Math.floor(Math.random() * 8);
            p.stick--;
            p.drop = p.stick > 0 ? 0.08 + Math.random() * 0.05 : (1.5 + Math.random() * 3.5 + (4 - h.ti)) / Math.max(0.3, lvl);
            // the bomb bay, worked out from where the plane was just placed (no layout read)
            const pw = p.w * vw / 100, ph = pw * p.ar;
            FX.dropFrom(hr.left + p.x * vw / 100 + pw * (0.42 + Math.random() * 0.1), hr.top + (p.y + bob) * vh / 100 + ph * 0.62, rnd(T.z), p.v * vw / 100);
          }
        }
      }
    }
  }
  let envName = null;
  function setEnv(name) {
    if (!name || envName === name) return;
    envName = name;
    Object.entries(envs).forEach(([k, v]) => v.el.classList.toggle("on", k === name));
  }

  /* ---------- cues: the director ---------- */
  const cues = $$(".cue").map(el => ({
    el, top: 0,
    spec: {
      env: el.dataset.env, theme: el.dataset.theme,
      beds: el.dataset.beds ? JSON.parse(el.dataset.beds) : undefined,
      fx: el.dataset.fx ? JSON.parse(el.dataset.fx) : undefined,
      muffle: el.dataset.muffle ? +el.dataset.muffle : undefined,
      on: el.dataset.on,
    },
  }));
  // cumulative state at every cue, so scrolling backwards restores the world exactly
  const states = [];
  cues.reduce((prev, c) => {
    const s = {
      env: c.spec.env || prev.env, theme: c.spec.theme || prev.theme,
      beds: c.spec.beds !== undefined ? c.spec.beds : prev.beds,
      fx: Object.assign({}, prev.fx, c.spec.fx || {}),
      muffle: c.spec.muffle !== undefined ? c.spec.muffle : prev.muffle,
    };
    states.push(s); return s;
  }, { env: "storm", theme: "dark", beds: {}, fx: {}, muffle: 20000 });

  let cueIdx = -1;
  const themeMeta = $('meta[name="theme-color"]');
  function applyState(i, cut) {
    const s = states[i]; if (!s) return;
    setEnv(s.env);
    if (body.dataset.theme !== s.theme) {
      body.dataset.theme = s.theme;
      themeMeta?.setAttribute("content", s.theme === "light" ? "#f3f1ec" : "#0b0b0b");
    }
    if (cut) FX.cut(s.fx); else FX.set(s.fx);
    if (started) { Sound.setBeds(s.beds, cut ? 1.2 : 2.4); Sound.setMuffle(s.muffle, 2); }
  }
  function updateCues(force, cut) {
    const line = sy + vh * 0.62;
    let i = -1; for (let k = 0; k < cues.length; k++) { if (cues[k].top <= line) i = k; else break; }
    if (i < 0) i = 0;
    if (i !== cueIdx || force) {
      const prev = cueIdx; cueIdx = i; applyState(i, cut);
      if (started && !cut && prev >= 0 && i > prev && i - prev <= 2) for (let k = prev + 1; k <= i; k++) fire(cues[k].spec.on);
    }
  }

  /* ---------- one-shot events ---------- */
  let fluteBtnTimer = 0;
  function playFlute(opts) {
    const ms = Sound.flute(opts);
    const btn = $("[data-flute]");
    if (ms && btn) { btn.classList.add("playing"); btn.querySelector("span").textContent = I18N.tr("Tuấn is playing…"); clearTimeout(fluteBtnTimer); fluteBtnTimer = setTimeout(() => { btn.classList.remove("playing"); btn.querySelector("span").textContent = I18N.tr("Hear Tuấn play"); }, ms); }
  }
  // phones feel the bombs (only while sound is on, and never with reduced motion)
  let lastBuzz = 0;
  function buzz(pattern, gap = 700) {
    const t = performance.now();
    if (!navigator.vibrate || !started || !Sound.enabled || reduced || t - lastBuzz < gap) return;
    lastBuzz = t; try { navigator.vibrate(pattern); } catch (e) { /* not allowed here */ }
  }
  function fire(name) {
    if (!name) return;
    switch (name) {
      case "whiteout":
        flash(reduced ? 0.55 : 1, reduced ? 2600 : 3200, "#fff"); Sound.deafen(9); shake = reduced ? 0 : 30;
        FX.snap({ rain: 0, bombMix: 0 }); buzz([90, 60, 220], 0);
        break;
      case "heartbeat": Sound.heartbeat(9, 60, 0.9); break;
      case "heartbeat-soft": Sound.heartbeat(4, 56, 0.55); break;
      case "flute": playFlute(); break;
      case "flute-muffled": playFlute({ muffled: true, vol: 0.2, bpm: 58 }); break;
      case "flute-sour": playFlute({ sour: 0.55, bpm: 56, vol: 0.2 }); break;
      case "jet": Sound.jet(6.5); if (!reduced) shake = Math.max(shake, 4); break;
      case "danbau": Sound.danbau(); break;
      case "firefight": Sound.gunfire(10, 0.5); break;
    }
  }

  /* ---------- flash & shake ---------- */
  function flash(peak = 0.6, dur = 400, color = "#fff") {
    flashEl.style.background = color;
    flashEl.animate([{ opacity: peak }, { opacity: 0 }], { duration: dur, easing: "cubic-bezier(.2,.7,.3,1)" });
  }
  let boomBudget = 0;
  FX.onImpact = (z, xn) => {
    if (!started) return;
    if (z < 0) { if (Math.random() < 0.3) Sound.whistle(1.1 + Math.random() * 0.9, 0.04 + -z * 0.07); return; }
    if (boomBudget > 7) return; boomBudget++;
    Sound.boom(0.3 + z * 0.8, 1 - z, (xn - 0.5) * 1.5);
    if (!reduced) shake = Math.max(shake, z > 0.6 ? z * z * 24 : z * 5);
    if (z > 0.82 && !reduced) flash(0.18 * z, 380);
    if (z > 0.8) buzz(Math.round(14 + z * 24), 900);
  };
  FX.onMuzzle = () => { if (started && Math.random() < 0.6) Sound.gunfire(2 + Math.floor(Math.random() * 7), Math.random() * 0.8); };

  const shakers = $$("[data-shake]:not(.seq)").map(el => ({ el, k: +el.dataset.shake, top: 0, h: 0 }));

  /* ---------- panels ---------- */
  const panels = $$(".panel").map(el => ({ el, img: $(".crop img", el), rot: pair(el.dataset.rot), x: pair(el.dataset.x), par: +(el.dataset.par || 0), top: 0, h: 0 }));
  // paintings fade up from the paper as they arrive, instead of popping in
  const markLoaded = img => img && img.classList.add("loaded");
  // each panel button is named after its picture, in the reader's language
  function labelPanels() { panels.forEach(p => { if (p.img) p.el.setAttribute("aria-label", I18N.tr("View panel:") + " " + (p.img.alt || I18N.tr("illustration"))); }); }
  panels.forEach(p => {
    const i = p.img; if (!i) return;
    if (i.complete && i.naturalWidth) markLoaded(i);
    else { i.addEventListener("load", () => markLoaded(i), { once: true }); i.addEventListener("error", () => markLoaded(i), { once: true }); }
    // every panel opens in the viewer: the art is worth a closer look, especially on a phone
    p.el.tabIndex = 0; p.el.setAttribute("role", "button"); p.el.setAttribute("aria-haspopup", "dialog");
    p.el.addEventListener("click", e => { if (!e.target.closest(".play")) openViewer(p); });
    p.el.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target === p.el) { e.preventDefault(); openViewer(p); } });
  });

  /* ---------- the panel viewer ---------- */
  const lb = $("#lightbox"), lbImg = $("img", lb), lbCap = $(".lb-cap", lb), lbScroll = $(".lb-scroll", lb), lbClose = $(".lb-close", lb);
  let lbFrom = null, lbWasAuto = false, lbDrag = null;
  function openViewer(p) {
    if (!lb.hidden) return;
    lbFrom = p;
    lbWasAuto = autoScroll; setAuto(false);
    const shown = p.img.currentSrc || p.img.src, full = p.img.getAttribute("src");
    lbImg.src = shown; lbImg.alt = p.img.alt;
    if (full && full !== shown) { const hi = new Image(); hi.onload = () => { if (lbFrom === p) lbImg.src = full; }; hi.src = full; }
    const cap = $(".cap", p.el);
    lbCap.textContent = (cap ? cap.textContent.trim() + " · " : "") + p.img.alt;
    lb.hidden = false; body.classList.add("viewing");
    requestAnimationFrame(() => {
      lb.classList.add("open");
      if (portrait) { lbScroll.scrollLeft = (lbScroll.scrollWidth - lbScroll.clientWidth) / 2; lbImg.animate([{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(.16,1,.3,1)" }); }
      else if (!reduced) {
        // the panel flies off the page and into the light
        const a = p.el.getBoundingClientRect(), b = lbImg.getBoundingClientRect();
        if (b.width && a.width) {
          const dx = a.left + a.width / 2 - (b.left + b.width / 2), dy = a.top + a.height / 2 - (b.top + b.height / 2);
          lbImg.animate([{ transform: `translate(${dx}px,${dy}px) scale(${a.width / b.width})` }, { transform: "none" }], { duration: 560, easing: "cubic-bezier(.16,1,.3,1)" });
        }
      }
      lbClose.focus({ preventScroll: true });
    });
  }
  function closeViewer() {
    if (lb.hidden) return;
    lb.classList.remove("open"); body.classList.remove("viewing");
    const from = lbFrom; lbFrom = null;
    setTimeout(() => { lb.hidden = true; lbImg.removeAttribute("src"); }, 360);
    if (from) from.el.focus({ preventScroll: true });
    if (lbWasAuto) setAuto(true);
  }
  // swipe-to-look on a tall screen (and drag with a mouse); a tap without movement closes
  lbScroll.addEventListener("pointerdown", e => { lbDrag = { x: e.clientX, y: e.clientY, s: lbScroll.scrollLeft, moved: false, mouse: e.pointerType === "mouse" }; });
  lbScroll.addEventListener("pointermove", e => {
    if (!lbDrag) return;
    if (Math.abs(e.clientX - lbDrag.x) + Math.abs(e.clientY - lbDrag.y) > 6) lbDrag.moved = true;
    if (lbDrag.mouse && lbDrag.moved && portrait) lbScroll.scrollLeft = lbDrag.s - (e.clientX - lbDrag.x);
  });
  lbScroll.addEventListener("scroll", () => { if (lbDrag) lbDrag.moved = true; }, { passive: true });
  lb.addEventListener("click", e => {
    if (e.target.closest(".lb-close")) return closeViewer();
    if (lbDrag && lbDrag.moved) { lbDrag = null; return; }
    lbDrag = null; closeViewer();
  });
  addEventListener("keydown", e => {
    if (lb.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); closeViewer(); }
    if (e.key === "Tab") { e.preventDefault(); lbClose.focus(); }   // a one-button dialog keeps focus on its button
  });

  /* ---------- soft-looping videos (Flow animations) ----------
     A short clip fades in and out against its still painting at every loop seam,
     so five seconds of motion breathes forever without a visible jump. */
  const skipDesktopVideo = smallMQ.matches || saveData;
  const videos = $$("video[data-soft]").filter(v => {
    if (v.hasAttribute("data-desktop") && skipDesktopVideo) { v.remove(); return false; }   // phones keep the still painting
    return true;
  }).map(v => {
    const max = +(v.dataset.soft || 1);
    v.muted = true; v.playsInline = true; v.loop = true;
    v.addEventListener("error", () => v.remove());
    return { v, max, wanted: false, primed: false, env: v.closest(".env"), seq: null };
  });
  function tickVideos() {
    for (const o of videos) {
      const v = o.v; if (!v.isConnected) continue;
      const on = o.wanted && started && !document.hidden;
      if (on && v.paused) v.play().catch(() => {});
      if (!on && !v.paused) v.pause();
      const d = v.duration || 0, t = v.currentTime || 0, edge = 0.9;
      const a = d ? Math.min(1, t / edge, (d - t) / edge) : 0;
      v.style.opacity = (on ? a * o.max : 0).toFixed(3);
    }
  }

  /* ---------- sequences ---------- */
  const seqs = $$(".seq").map(el => ({
    el, top: 0, h: 0, stageH: 0, stage: $(".seq-stage", el), img: $(".seq-img", el), vid: $(".seq-video", el), caps: $$(".seq-cap", el).map(c => ({ el: c, a: +c.dataset.in, b: +c.dataset.out })),
    zoom: pair(el.dataset.zoom, "1,1"), pan: pair(el.dataset.pan, "0,0"), shake: +(el.dataset.shake || 0), jit: jolt(),
    focus: el.dataset.focus ? pair(el.dataset.focus) : [50, 50],
    booms: el.dataset.booms, book: el.hasAttribute("data-book"), lanterns: el.hasAttribute("data-lanterns"), p: -1, nextBoom: 0,
  }));
  videos.forEach(o => { o.seq = o.env ? null : seqs.find(q => q.vid === o.v) || null; });
  // later sequences load lazily; start fetching each one a few screens before it arrives
  seqs.slice(2).forEach(s => { if (s.img) s.img.loading = "lazy"; });

  /* the notebook */
  const book = $(".book"), cover = $(".book .cover"), words = [];
  const en = $("[data-words]");
  if (en) { en.innerHTML = en.innerHTML.trim().split(/<br\s*\/?>/i).map(line => line.trim().split(/\s+/).filter(Boolean).map(w => `<span class="w">${w}</span>`).join(" ")).join("<br>"); words.push(...$$(".w", en)); }
  const photo = $(".book .photo");
  if (photo) { const pi = $("img", photo); pi.loading = "lazy"; pi.src = pi.getAttribute("src").replace(/\.webp$/, "-m.webp"); }
  let wordsOn = -1;

  /* the lanterns */
  let lanternsSeeded = false;
  const lanternUI = $(".lantern-ui"), lanternCount = $("[data-count]");
  // a tap lights a lantern; a swipe that scrolls the page does not
  $(".lantern-hit")?.addEventListener("click", e => { FX.addLantern(e.clientX, e.clientY); });
  $(".lantern-ui form")?.addEventListener("submit", e => {
    e.preventDefault(); const inp = e.target.querySelector("input"); const name = inp.value.trim();
    FX.addLantern(vw * (0.25 + Math.random() * 0.5), vh * (0.82 + Math.random() * 0.1), name); inp.value = "";
    if (touch) inp.blur();
  });
  let shownCount = -1;
  setInterval(() => { if (lanternCount && FX.lanternCount !== shownCount) lanternCount.textContent = shownCount = FX.lanternCount; }, 500);

  /* ---------- quiet zones: rain, bombs and fire pass behind the words, never over them ---------- */
  const TEXTY = ".narr p, .shout span, .card > div, .final, .title-card .credits, .title-card .scrollhint, .diptych-cap, .book-caption, .post h3, .post p";
  const BOXY = ".seq-cap, .fact, .letter, .lantern-ui, .credits-roll, .panel .cap, .panel .play, #hud, #now";
  const quietSet = new Set();
  const quietIO = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? quietSet.add(e.target) : quietSet.delete(e.target)), { rootMargin: "20% 0px" });
  const textRange = document.createRange();
  $$(TEXTY).forEach(el => { el._quietText = true; quietIO.observe(el); });
  $$(BOXY).forEach(el => quietIO.observe(el));
  let nowUnder = false;
  function collectQuiet() {
    const out = []; let under = false;
    for (const el of quietSet) {
      if ((el.classList.contains("seq-cap") || el.classList.contains("lantern-ui")) && !el.classList.contains("in")) continue;
      let r;
      if (el._quietText) { textRange.selectNodeContents(el); r = textRange.getBoundingClientRect(); } else r = el.getBoundingClientRect();
      if (!r.width || r.bottom < -40 || r.top > vh + 40) continue;
      out.push({ x: r.left - 8, y: r.top - 6, w: r.width + 16, h: r.height + 12 });
      if (el.id !== "hud" && el.id !== "now" && r.top < 46 && r.bottom > 0 && r.left < 360) under = true;
    }
    FX.quiet = out; nowUnder = under;
  }

  /* ---------- measure ---------- */
  const cards = $$(".card, .title-card").map(el => ({ el, top: 0, h: 0 }));
  function measure() {
    vh = innerHeight; vw = innerWidth;
    portrait = vw / vh < 1; narrow = vw < 700;
    if (touch) { qx = Math.min(1, vw / 1440); qy = Math.min(1, vh / 900); }
    docH = document.documentElement.scrollHeight;
    cues.forEach(c => (c.top = c.el.getBoundingClientRect().top + scrollY));
    panels.forEach(p => { const r = p.el.getBoundingClientRect(); p.top = r.top + scrollY; p.h = r.height; });
    seqs.forEach(s => { const r = s.el.getBoundingClientRect(); s.top = r.top + scrollY; s.h = r.height; s.stageH = s.stage ? s.stage.clientHeight : vh; });
    chapters.forEach(c => (c.top = c.el.getBoundingClientRect().top + scrollY));
    cards.forEach(c => { const r = c.el.getBoundingClientRect(); c.top = r.top + scrollY; c.h = r.height; });
    shakers.forEach(s => { const r = s.el.getBoundingClientRect(); s.top = r.top + scrollY; s.h = r.height; });
    cloudBands.forEach(sizeCloud);
  }

  /* ---------- reveal on view ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("in", e.isIntersecting)), { rootMargin: "-12% 0px -12% 0px" });
  $$(".reveal").forEach(el => io.observe(el));

  /* ---------- chapter nav ---------- */
  const nav = $("#chapters");
  const labels = { ch0: "Prologue", ch1: "1", ch2: "2", ch3: "3", ch4: "4", ch5: "5", ch6: "6", ch7: "Epilogue" };
  const chapters = $$("section.chapter").filter(s => labels[s.id]).map(el => {
    const b = document.createElement("button"); b.type = "button";
    b.addEventListener("click", () => jumpTo(el)); nav.appendChild(b);
    return { el, btn: b, top: 0, key: labels[el.id], num: "", title: "" };
  });
  const nowEl = $("#now"), nowNum = $("[data-now-num]"), nowTitle = $("[data-now-title]");
  let chShown = -1;
  // the rail and the running head, in the reader's language
  function labelChapters() {
    for (const c of chapters) {
      const digit = /^\d$/.test(c.key);
      c.title = I18N.tr(c.el.dataset.title);
      c.num = digit ? I18N.tr("Chapter") + " " + c.key : I18N.tr(c.key);
      c.btn.innerHTML = `<span><b>${digit ? c.key : c.key === "Prologue" ? "·" : I18N.tr("E")}</b>${c.title}</span>`;
      c.btn.setAttribute("aria-label", c.num + ": " + c.title);
    }
    if (chShown >= 0) { nowNum.textContent = chapters[chShown].num; nowTitle.textContent = chapters[chShown].title; }
  }
  function jumpTo(el) {
    closeViewer();
    flashEl.style.background = "#000";
    const a = flashEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, fill: "forwards" });
    a.onfinish = () => {
      world.classList.add("cut");
      scrollTo(0, el.getBoundingClientRect().top + scrollY + 2); sy = scrollY; autoY = null; updateCues(true, true);
      requestAnimationFrame(() => requestAnimationFrame(() => world.classList.remove("cut")));
      flashEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, fill: "forwards" }).onfinish = () => { a.cancel(); };
    };
  }

  /* ---------- HUD ---------- */
  const autoBtn = $('[data-toggle="auto"]'), soundBtn = $('[data-toggle="sound"]'), fullBtn = $('[data-toggle="full"]');
  const setPressed = (b, on) => { b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); };
  function setAuto(on) { autoScroll = on; autoY = null; setPressed(autoBtn, on); }
  const root = document.documentElement;
  const canFull = !!(root.requestFullscreen || root.webkitRequestFullscreen);
  if (!canFull) fullBtn.hidden = true;   // iPhone Safari cannot go full screen
  $$("[data-toggle]").forEach(b => b.addEventListener("click", () => {
    const k = b.dataset.toggle;
    if (k === "sound") { Sound.setEnabled(!Sound.enabled); setPressed(b, Sound.enabled); }
    if (k === "auto") setAuto(!autoScroll);
    if (k === "lang") setLang(I18N.lang === "vi" ? "en" : "vi", true);
    if (k === "full") {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      if (!fsEl) (root.requestFullscreen ? root.requestFullscreen() : root.webkitRequestFullscreen?.())?.catch?.(() => {});
      else (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
    }
  }));
  ["fullscreenchange", "webkitfullscreenchange"].forEach(ev => document.addEventListener(ev, () => setPressed(fullBtn, !!(document.fullscreenElement || document.webkitFullscreenElement))));
  ["wheel", "touchstart", "keydown"].forEach(ev => addEventListener(ev, e => {
    if (autoScroll && (ev !== "keydown" || ["ArrowUp", "ArrowDown", "PageUp", "PageDown", " ", "Home", "End"].includes(e.key))) setAuto(false);
  }, { passive: true }));
  $("[data-flute]")?.addEventListener("click", () => playFlute());
  $("[data-restart]")?.addEventListener("click", () => jumpTo($("#ch0")));

  /* ---------- language ----------
     English or Tiếng Việt, chosen on the start screen or in the controls and remembered on this device.
     ?lang=vi or ?lang=en in the address picks one for a shared link. */
  const LANG_KEY = "ptw-lang", langBtn = $('[data-toggle="lang"]');
  function firstLang() {
    const q = new URLSearchParams(location.search).get("lang");
    if (q === "vi" || q === "en") return q;
    try { const v = localStorage.getItem(LANG_KEY); if (v === "vi" || v === "en") return v; } catch (e) { /* storage blocked */ }
    return (navigator.languages || [navigator.language]).some(l => /^vi\b/i.test(l || "")) ? "vi" : "en";
  }
  function setLang(next, chosen) {
    // keep the reader's place: whatever sits at mid-screen stays put while the words change length
    const anchor = started ? $$("#story > section > *").find(e => e.getBoundingClientRect().bottom > vh * 0.5) : null;
    const before = anchor ? anchor.getBoundingClientRect().top : 0;
    I18N.apply(next);
    if (chosen) try { localStorage.setItem(LANG_KEY, I18N.lang); } catch (e) { /* storage blocked */ }
    const other = I18N.lang === "vi" ? "en" : "vi";
    if (langBtn) {   // the switch names the language it switches to, in that language
      langBtn.lang = other;
      langBtn.setAttribute("aria-label", other === "vi" ? "Đọc bằng tiếng Việt" : "Read in English");
      langBtn.querySelector(".ico").textContent = other.toUpperCase();
      langBtn.querySelector("span").textContent = other === "vi" ? "Tiếng Việt" : "English";
    }
    $$("[data-set-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.setLang === I18N.lang ? "true" : "false"));
    if (I18N.lang === "vi" && document.fonts?.load) document.fonts.load('1em "Sriracha"', "Ấ").catch(() => {});
    labelChapters(); labelPanels();
    if (anchor) { scrollTo({ top: scrollY + anchor.getBoundingClientRect().top - before, behavior: "instant" }); sy = scrollY; }
    measure(); updateCues(true);
  }
  $$("[data-set-lang]").forEach(b => b.addEventListener("click", () => setLang(b.dataset.setLang, true)));

  /* ---------- input ---------- */
  addEventListener("mousemove", e => { mouse.x = (e.clientX / vw) * 2 - 1; mouse.y = (e.clientY / vh) * 2 - 1; }, { passive: true });
  addEventListener("deviceorientation", e => { if (e.gamma == null) return; mouse.x = clamp(e.gamma / 30, -1, 1); mouse.y = clamp((e.beta - 45) / 30, -1, 1); }, { passive: true });
  let resizeRaf = 0;
  addEventListener("resize", () => { cancelAnimationFrame(resizeRaf); resizeRaf = requestAnimationFrame(() => { measure(); updateCues(true); }); });
  addEventListener("load", measure);
  new ResizeObserver(() => measure()).observe(story);
  // a hidden tab is silent and still
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { Sound.suspend(); videos.forEach(o => o.v.pause()); }
    else if (started) Sound.resume();
  });

  /* ---------- the frame loop ---------- */
  function frame(t) {
    const dt = Math.min(0.05, (t - lastT) / 1000); lastT = t;
    if (autoScroll) {
      // accumulate sub-pixel steps, so the slow drift works on 120 Hz screens too
      if (autoY === null || Math.abs(autoY - scrollY) > 4) autoY = scrollY;
      autoY += 62 * dt * (vh / 800);
      if (autoY >= docH - vh - 1) setAuto(false); else scrollTo(0, Math.round(autoY));
    }
    sy = scrollY;
    boomBudget = Math.max(0, boomBudget - dt * 6);
    mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 3); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 3);

    collectQuiet();      // read layout first, before this frame writes any styles
    readSky();
    updateCues(false);

    // progress + chapter highlight
    progressEl.style.transform = `scaleX(${(sy / Math.max(1, docH - vh)).toFixed(4)})`;
    let chOn = 0; chapters.forEach((c, i) => { if (c.top <= sy + vh * 0.5) chOn = i; });
    if (chOn !== chShown) {
      chapters.forEach((c, i) => { c.btn.classList.toggle("on", i === chOn); if (i === chOn) c.btn.setAttribute("aria-current", "step"); else c.btn.removeAttribute("aria-current"); });
      chShown = chOn; nowNum.textContent = chapters[chOn].num; nowTitle.textContent = chapters[chOn].title;
    }
    // the running head steps aside while a title card fills the screen
    const mid = sy + vh * 0.5;
    nowEl.classList.toggle("show", started && !cards.some(c => mid > c.top && mid < c.top + c.h));
    nowEl.classList.toggle("under", nowUnder);

    // shake: the ground takes most of it; the words only tremble, so they stay readable.
    // On a phone or tablet the words hold still: they sit under the reader's thumb, and a page that moves under
    // the thumb feels broken rather than bombed. The world and the paintings carry the whole quake there.
    if (reduced) shake = 0;
    shake *= Math.pow(0.02, dt);
    const ks = shake * 0.22;
    if (!touch) story.style.transform = ks > 0.3 ? `translate3d(${(storyJ[0](dt) * ks).toFixed(1)}px,${(storyJ[1](dt) * ks).toFixed(1)}px,0)` : "";
    // the world shakes layer by layer (every layer overhangs the screen, so no bare edge ever shows),
    // and the canvas of bombs and blasts moves with it
    const kw = shake * 0.35, wOn = kw > 0.3;
    const wx = wOn ? worldJ[0](dt) * kw * qx : 0, wy = wOn ? worldJ[1](dt) * kw * qy : 0;
    fxBack.style.transform = wOn ? `translate3d(${wx.toFixed(1)}px,${wy.toFixed(1)}px,0)` : "";

    // the sky keeps moving
    tickClouds(dt); tickFlyers(t, dt); tickLightning(t);

    // environment parallax: the camera sinks through the layers as you read
    const env = envs[envName];
    if (env) {
      const ch = chapters[chOn]; const next = chapters[chOn + 1];
      const span = next ? next.top - ch.top : docH - ch.top;
      const cp = clamp((sy - ch.top) / Math.max(1, span));
      // during a raid the earth never stops trembling; each impact makes it jump
      const quake = started ? shake * 0.9 + FX.bombLevel * 6 : 0;
      env.layers.forEach(L => {
        const d = L.depth;
        let x = -mouse.sx * d * 34 + (L.drift ? Math.sin(t / 9000) * 40 + (cp - 0.5) * -120 : 0);
        let y = -mouse.sy * d * 18 + (0.5 - cp) * d * vh * 0.22;
        if (L.ground && quake > 0.2 && !reduced) { x += L.jx(dt) * quake * L.ground * 0.7 * qx; y += L.jy(dt) * quake * L.ground * 1.3 * qy; }
        x += wx; y += wy;
        L.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${(1 + d * 0.05).toFixed(3)})`;
      });
    }

    // panels: tilt and drift through the frame like pages in wind (gentler on a narrow screen, where corners would clip)
    const tilt = narrow ? 0.5 : 1;
    for (const p of panels) {
      const c = p.top + p.h / 2 - sy;
      if (c < -p.h || c > vh + p.h) continue;
      const u = clamp(1 - (c + p.h / 2) / (vh + p.h));  // 0 entering at bottom → 1 leaving at top
      const r = lerp(p.rot[0], p.rot[1], u) * tilt, x = lerp(p.x[0], p.x[1], u) * tilt;
      // a slight 3D lean toward the reader's hand: pages held up in a room, not pixels on glass
      const ry = reduced ? 0 : mouse.sx * 5 * tilt, rx = reduced ? 0 : (-mouse.sy * 3.5 + (u - 0.5) * 6) * tilt;
      p.el.style.transform = `perspective(1600px) translate3d(${x.toFixed(2)}vw,0,0) rotate(${r.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg)`;
      if (p.par && p.img) p.img.style.transform = `translate3d(${(mouse.sx * -8).toFixed(1)}px,${((u - 0.5) * -9).toFixed(2)}%,0)`;
    }

    // shouting lines shake the world while they hold the centre of the frame
    for (const s of shakers) {
      const c = (s.top + s.h / 2 - sy) / vh;
      if (c > 0.25 && c < 0.75 && started && !reduced) {
        shake = Math.max(shake, s.k * 7);
        if (Math.random() < dt * 1.6) { Sound.boom(0.7, 0.35, (Math.random() - 0.5) * 1.6); buzz(40, 1100); }
      }
    }

    // sequences
    let lanternActive = false;
    for (const s of seqs) {
      // fetch the painting (and its clip) well before the scene arrives
      if (s.img && s.img.loading === "lazy" && s.top - sy < vh * 3) s.img.loading = "eager";
      const p = clamp((sy - s.top) / Math.max(1, s.h - vh));
      const visible = sy + vh > s.top && sy < s.top + s.h;
      if (!visible) { s.p = -1; continue; }
      s.p = p;
      if (s.img) {
        const z = lerp(s.zoom[0], s.zoom[1], ease(p));
        const jit = s.shake && !reduced ? s.jit(dt) * s.shake * 2.2 : 0;
        let tf;
        if (portrait) {
          // a tall screen sees a slice of the painting: the camera pans from one focus to another as you scroll
          const iw = s.stageH * 16 / 9;
          const f = lerp(s.focus[0], s.focus[1], easeIO(p)) / 100;
          // (the shake is a share of the screen's width, as on a desktop, not of the painting's, which is far wider)
          const tx = clamp(vw / 2 - f * iw - mouse.sx * 14 + jit * vw / 100, vw - iw, 0);
          const origin = `${(((vw / 2 - tx) / iw) * 100).toFixed(2)}% 50%`;
          s.img.style.transformOrigin = origin; if (s.vid) s.vid.style.transformOrigin = origin;
          tf = `translate3d(${tx.toFixed(1)}px,${(lerp(0, s.pan[1], p) - mouse.sy * 0.8 + jit * 0.6).toFixed(2)}%,0) scale(${z.toFixed(4)})`;
        } else {
          tf = `translate3d(${(lerp(0, s.pan[0], p) - mouse.sx * 1.2 + jit).toFixed(2)}%,${(lerp(0, s.pan[1], p) - mouse.sy * 0.8 + jit * 0.6).toFixed(2)}%,0) scale(${z.toFixed(4)})`;
        }
        s.img.style.transform = tf; if (s.vid) s.vid.style.transform = tf;
      }
      s.caps.forEach(c => c.el.classList.toggle("in", p >= c.a && p <= c.b));
      if (s.booms && started && p > 0.02 && p < 0.98 && t > s.nextBoom) {
        s.nextBoom = t + 2600 + Math.random() * 4200;
        Sound.boom(0.55, 0.92, (Math.random() - 0.5)); if (!reduced) shake = Math.max(shake, 5);
        FX.set({ dust: 1 }); setTimeout(() => FX.set({ dust: 0.4 }), 900);
      }
      if (s.book) {
        let n;
        if (portrait) {
          // open the cover onto the Vietnamese page, hold it, then slide across to the translation as it writes itself
          const open = ease(clamp((p - 0.04) / 0.22)), slide = ease(clamp((p - 0.44) / 0.12));
          cover.style.transform = `rotateY(${(-178 * open).toFixed(2)}deg)`;
          book.style.transform = `translateX(${(lerp(-25, 25, open) - 50 * slide).toFixed(2)}%) rotateX(${lerp(16, 6, open).toFixed(2)}deg) rotateZ(${lerp(-3, -1, open).toFixed(2)}deg) scale(${lerp(0.86, 1, open).toFixed(3)})`;
          n = Math.floor(clamp((p - 0.54) / 0.38) * words.length);
          if (photo) photo.style.opacity = clamp((p - 0.5) / 0.08);
        } else {
          const open = ease(clamp((p - 0.05) / 0.3));
          cover.style.transform = `rotateY(${(-178 * open).toFixed(2)}deg)`;
          book.style.transform = `translateX(${(-25 * (1 - open)).toFixed(2)}%) rotateX(${lerp(24, 10, open).toFixed(2)}deg) rotateZ(${lerp(-4, -1.5, open).toFixed(2)}deg) scale(${lerp(0.82, 1, open).toFixed(3)})`;
          n = Math.floor(clamp((p - 0.38) / 0.5) * words.length);
          if (photo) photo.style.opacity = clamp((p - 0.3) / 0.08);
        }
        if (n !== wordsOn) { wordsOn = n; words.forEach((w, i) => w.classList.toggle("on", i < n)); }
      }
      if (s.lanterns && p > 0.02 && p < 0.985) {
        lanternActive = true;
        if (!lanternsSeeded) { lanternsSeeded = true; FX.seedLanterns(narrow ? 18 : 28); }
        lanternUI?.classList.toggle("in", p > 0.25);
      }
    }
    FX.lanternMode = lanternActive;

    // videos play only while their scene is on screen; the lantern clip starts loading a few screens early
    for (const o of videos) {
      o.wanted = o.env ? o.env.classList.contains("on") : o.seq ? o.seq.p >= 0 : false;
      if (!o.primed && (o.wanted || (o.seq && o.seq.top - sy < vh * 2.5) || (o.env && started))) { o.primed = true; o.v.preload = "auto"; }
    }
    tickVideos();

    requestAnimationFrame(frame);
  }

  /* ---------- gate & preload ---------- */
  const gate = $("#gate");
  const stopGateRain = FX.gateRain($("canvas", gate));
  const waitImg = img => new Promise(res => {
    if (!img || (img.complete && img.naturalWidth)) return res();
    img.addEventListener("load", res, { once: true }); img.addEventListener("error", res, { once: true });
  });
  // exactly the pictures the opening needs, from the same sources the page itself chose (no double downloads)
  const firstPanels = panels.slice(0, 2).map(p => p.img);
  firstPanels.forEach(i => { i.loading = "eager"; });
  const critical = [
    ...$$('.env[data-env="storm"] img'), $(".title-card .lettering"), ...seqs.slice(0, 2).map(s => s.img), ...firstPanels,
    ...PLANES.map(u => { const i = new Image(); i.src = u; return i; }),
  ].map(waitImg).concat(cloudReady);
  const fxReady = FX.init(fxBack, fxFront);
  const all = [...critical, fxReady, document.fonts ? document.fonts.ready : Promise.resolve()];
  let loaded = 0; const loadEl = $("[data-load]"), bar = $(".gate-bar");
  all.forEach(pr => pr.then(() => {
    loaded++; const k = loaded / all.length;
    loadEl.textContent = Math.round(100 * k); bar?.style.setProperty("--p", k.toFixed(3));
  }));
  Promise.all(all).then(() => {
    gate.classList.add("ready");
    measure(); updateCues(true);
  });

  function begin(silent) {
    if (started) return;
    Sound.start();
    if (silent) { Sound.setEnabled(false); setPressed(soundBtn, false); }
    started = true;
    body.classList.remove("locked"); body.classList.add("started");
    gate.classList.add("gone"); setTimeout(() => { stopGateRain(); gate.remove(); }, 1600);
    scrollTo(0, 0); sy = 0; measure(); cueIdx = -1; updateCues(true);
  }
  $("[data-start]").addEventListener("click", () => begin(false));
  $("[data-start-silent]").addEventListener("click", () => begin(true));
  addEventListener("keydown", e => { if (!started && gate.classList.contains("ready") && (e.key === "Enter" || e.key === " ") && !e.target.closest?.("button")) { e.preventDefault(); begin(false); } });

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  scrollTo(0, 0);
  setLang(firstLang(), false);
  requestAnimationFrame(t => { lastT = t; frame(t); });
})();
