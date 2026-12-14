/* =========================================================
   PAST THE WAR · canvas FX
   Rain in depth (like a camera looking up into a storm) that
   slowly turns into falling bombs. Ink-bloom explosions. Ash.
   Tunnel dust. Tracers. Lanterns you can set on the river.
   ========================================================= */
const FX = (() => {
  // phones get a lighter canvas: rain streaks are soft anyway, and fill-rate is the bottleneck there
  const DPR = Math.min(window.devicePixelRatio || 1, Math.min(innerWidth, innerHeight) < 600 ? 1.35 : 1.6);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let back, front, bx, fx, W = 0, H = 0, CH = 0;   // CH: allocated canvas height (can be taller than H)
  let S = 1, D = 1;                                // S: sprite scale for this screen, D: particle density
  let quiet = [];                                  // screen rects of words that effects must never cover
  let sprites = {};
  const drops = [], blasts = [], debris = [], ash = [], motes = [], tracers = [], flies = [], lanterns = [];
  const target = { rain: 0, bombMix: 0, ash: 0, dust: 0, tracers: 0, flies: 0, wind: -0.32, rainTone: 1 };
  const cur = { rain: 0, bombMix: 0, ash: 0, dust: 0, tracers: 0, flies: 0, wind: -0.32, rainTone: 1 };
  let onImpact = null, onMuzzle = null;
  let lanternMode = false, lanternFade = 0;
  let last = performance.now();
  let spawnAcc = 0;

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    // a phone toolbar sliding away changes only the height: keep the canvas (and every falling drop) instead of reallocating
    const keep = w === W && h <= CH && h > CH - 220;
    W = w; H = h;
    S = Math.max(0.5, Math.min(1.15, Math.min(W, H * 1.5) / 1300));
    D = Math.max(0.3, Math.min(1.15, (W * H) / (1440 * 860)));
    if (keep) return;
    CH = Math.max(h, Math.round(h * 1.12));
    [back, front].forEach(c => { c.width = W * DPR; c.height = CH * DPR; c.style.width = W + "px"; c.style.height = CH + "px"; });
    bx.setTransform(DPR, 0, 0, DPR, 0, 0); fx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  /* ---------- rain & bombs ----------
     Rain and bombs keep separate budgets. They used to share one: on a large screen the full storm alone
     filled it, and from then on not one bomb could fall, from the sky or from a plane. */
  let bombAcc = 0, nRain = 0, nBombs = 0;
  const MAX_BOMBS = 600;   // a safety net only: a full raid on a large desktop keeps far fewer than this in the air
  function spawnDrop(forceBomb) {
    const z = Math.pow(Math.random(), 1.5) * 0.95 + 0.05;          // depth: 0 far .. 1 near
    const isBomb = !!forceBomb;
    const speed = (isBomb ? 520 : 900) * (0.35 + z * 1.4);
    const ang = cur.wind * (isBomb ? 0.85 : 1);
    const margin = Math.abs(Math.tan(ang)) * H + 60;
    const d = {
      x: Math.random() * (W + margin) + (ang < 0 ? 0 : -margin), y: -80 - Math.random() * 200,
      z, isBomb, vx: Math.sin(ang) * speed, vy: Math.cos(ang) * speed,
      len: isBomb ? 0 : (14 + z * 90) * (0.6 + S * 0.4), ground: 0, rot: 0,
    };
    if (isBomb) {
      // far bombs land near the horizon, near bombs land in the foreground
      d.ground = z < 0.55 ? H * (0.56 + z * 0.2 + Math.random() * 0.05) : H * (0.78 + Math.random() * 0.28);
      d.size = (10 + z * z * 120) * S;
      d.whistled = false;
    }
    drops.push(d);
    if (isBomb) nBombs++; else nRain++;
  }

  // a bomb released from a plane: it keeps the plane's forward speed, then gravity takes it
  function dropFrom(x, y, z, vx) {
    if (nBombs >= MAX_BOMBS) return;
    nBombs++;
    drops.push({
      x, y, z, isBomb: true, vx: vx * (0.7 + Math.random() * 0.2), vy: 40 + Math.random() * 30, len: 0, rot: 0, whistled: false,
      ground: z < 0.55 ? H * (0.58 + z * 0.18 + Math.random() * 0.05) : H * (0.8 + Math.random() * 0.2),
      size: (8 + z * z * 90) * S, fromPlane: true,
    });
  }

  // soft round sprites drawn once, then stamped with an alpha: far cheaper than a new gradient per puff, per frame
  function softDot(stops) {
    const n = 128, c = document.createElement("canvas"); c.width = c.height = n;
    const x = c.getContext("2d"), g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    stops.forEach(([o, col]) => g.addColorStop(o, col));
    x.fillStyle = g; x.fillRect(0, 0, n, n); return c;
  }
  const smokeDot = softDot([[0, "rgba(55,55,55,1)"], [0.6, "rgba(70,70,70,.5)"], [1, "rgba(80,80,80,0)"]]);
  const coreDot = softDot([[0, "rgba(255,255,255,1)"], [1, "rgba(255,255,255,0)"]]);

  // smoke that outlives the explosion: it rises, spreads and drifts with the wind, joining earth to sky
  const smoke = [];
  function addSmoke(x, y, z) {
    if (smoke.length > (D < 0.6 ? 28 : 60)) smoke.shift();
    smoke.push({ x, y, z, t: 0, life: 6 + Math.random() * 4, r0: (12 + z * 40) * S, grow: (18 + z * 46) * S, vx: -(5 + Math.random() * 10), vy: -(5 + Math.random() * 8) * (0.6 + z), a: 0.09 + Math.random() * 0.07 });
  }
  function drawSmoke(dt) {
    for (let i = smoke.length - 1; i >= 0; i--) {
      const s = smoke[i]; s.t += dt; if (s.t > s.life) { smoke.splice(i, 1); continue; }
      s.x += s.vx * dt; s.y += s.vy * dt;
      const k = s.t / s.life, r = s.r0 + s.grow * Math.sqrt(s.t);
      bx.globalAlpha = s.a * Math.min(1, s.t * 1.5) * (1 - k);
      bx.drawImage(smokeDot, s.x - r, s.y - r, r * 2, r * 2);
    }
    bx.globalAlpha = 1;
  }

  function blast(x, y, z) {
    if (z < 0.6 && Math.random() < 0.45) addSmoke(x + (Math.random() - 0.5) * 30, y - 10, z);   // smoke belongs to the horizon
    if (blasts.length < (D < 0.6 ? 20 : 34) && (z > 0.3 || Math.random() < 0.35)) blasts.push({ x, y, z, t: 0, rot: (Math.random() - 0.5) * 0.6, flip: Math.random() < 0.5 });
    const n = debris.length < 900 * D + 120 ? Math.round((4 + z * 12) * (0.5 + S * 0.5)) : 0;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2; const s = (120 + Math.random() * 520) * (0.3 + z) * S;
      debris.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1.4 + Math.random(), t: 0, r: 0.8 + Math.random() * 3 * (0.3 + z) });
    }
    if (onImpact) onImpact(z, x / W);
  }

  function updateDrops(dt) {
    const rate = cur.rain > 0.012 ? cur.rain * 900 * D : 0;          // rain spawns per second at full storm
    spawnAcc += rate * dt;
    while (spawnAcc > 1) { spawnAcc -= 1; if (nRain < 1100 * D + 60) spawnDrop(false); }
    bombAcc += (cur.bombMix > 0.04 ? cur.bombMix : 0) * 150 * Math.pow(D, 0.7) * dt;   // bombs fall like a second, heavier rain
    while (bombAcc > 1) { bombAcc -= 1; if (nBombs < MAX_BOMBS) spawnDrop(true); }
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.isBomb) {
        d.vy += (d.fromPlane ? 420 : 220) * dt * (0.4 + d.z);           // gravity: bombs accelerate
        if (d.fromPlane) d.vx *= Math.pow(0.55, dt);                      // air drag bleeds off the plane's speed
        if (!d.whistled && d.z > 0.8 && d.y > H * 0.15 && d.y < d.ground) { d.whistled = true; if (onImpact) onImpact(-d.z, d.x / W); }
        if (d.y >= d.ground) { blast(d.x, d.ground, d.z); drops.splice(i, 1); nBombs--; continue; }
      }
      if (d.y > H + 120 || d.x < -200 || d.x > W + 200) { drops.splice(i, 1); if (d.isBomb) nBombs--; else nRain--; }
    }
  }

  // Rain and bomb trails are stroked in depth bands, one path per band, instead of one stroke per drop:
  // a storm is hundreds of streaks, and on a phone every separate draw call counts.
  const BANDS = 8;
  const bandOf = z => Math.min(BANDS - 1, (z * BANDS) | 0);
  const rainBands = [0, 1].map(() => Array.from({ length: BANDS }, () => []));   // [back, front][band]
  const tailBands = [0, 1].map(() => Array.from({ length: BANDS }, () => []));
  const bombList = [];
  function drawDrops() {
    const tone = cur.rainTone; // 1 = white rain (dark scenes), 0 = dark rain (paper scenes)
    const c = Math.round(255 * tone + 30 * (1 - tone)), rgb = `rgba(${c},${c},${c},`;
    for (let s = 0; s < 2; s++) for (let k = 0; k < BANDS; k++) { rainBands[s][k].length = 0; tailBands[s][k].length = 0; }
    bombList.length = 0;
    for (const d of drops) {
      // only the very nearest bombs pass in front of the story, and never fully opaque
      if (d.isBomb) { bombList.push(d); tailBands[d.z > 0.86 ? 1 : 0][bandOf(d.z)].push(d); }
      else rainBands[d.z > 0.72 ? 1 : 0][bandOf(d.z)].push(d);
    }
    for (let s = 0; s < 2; s++) {
      const ctx = s ? fx : bx; ctx.lineCap = "round";
      for (let k = 0; k < BANDS; k++) {
        const z = (k + 0.5) / BANDS;
        const rain = rainBands[s][k];
        if (rain.length) {
          ctx.strokeStyle = rgb + (0.12 + z * 0.55).toFixed(3) + ")"; ctx.lineWidth = 0.6 + z * 2.2;
          ctx.beginPath();
          for (const d of rain) { const sp = Math.hypot(d.vx, d.vy); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - (d.vx / sp) * d.len, d.y - (d.vy / sp) * d.len); }
          ctx.stroke();
        }
        const tails = tailBands[s][k];
        if (tails.length) {
          // a speed streak behind each bomb, like rain
          ctx.strokeStyle = rgb + (0.1 + z * 0.22).toFixed(3) + ")"; ctx.lineWidth = Math.min(3.2, Math.max(0.8, (10 + z * z * 120) * S * 0.03));
          ctx.beginPath();
          for (const d of tails) {
            const sp = Math.hypot(d.vx, d.vy), tail = Math.min(40 + d.z * 260, sp * 0.18);
            ctx.moveTo(d.x - (d.vx / sp) * tail, d.y - (d.vy / sp) * tail); ctx.lineTo(d.x, d.y);
          }
          ctx.stroke();
        }
      }
    }
    // the bombs themselves, each turned nose-first along its own flight path
    const b = sprites.bomb;
    if (!b || !bombList.length) return;
    for (const d of bombList) {
      const front = d.z > 0.86, ctx = front ? fx : bx;
      const sp = Math.hypot(d.vx, d.vy), ux = d.vx / sp, uy = d.vy / sp, s = d.size;
      ctx.setTransform(DPR * uy, -DPR * ux, DPR * ux, DPR * uy, DPR * d.x, DPR * d.y);
      ctx.globalAlpha = front ? 0.62 : 0.5 + d.z * 0.45;
      ctx.drawImage(b.img, -s * b.ax, -s * b.ay, s * b.aw, s);
    }
    bx.setTransform(DPR, 0, 0, DPR, 0, 0); fx.setTransform(DPR, 0, 0, DPR, 0, 0);
    bx.globalAlpha = 1; fx.globalAlpha = 1;
  }

  function drawBlasts(dt) {
    for (let i = blasts.length - 1; i >= 0; i--) {
      const b = blasts[i]; b.t += dt;
      const life = 2.2 + b.z * 1.2;
      if (b.t > life) { blasts.splice(i, 1); continue; }
      const ctx = bx;   // explosions live in the world, behind the story, never over the words
      const grow = 1 - Math.pow(1 - Math.min(1, b.t / (0.55 + b.z * 0.4)), 3);
      const size = Math.min(H * 0.42, (40 + b.z * b.z * 380) * S) * (0.35 + grow * 0.75);
      const alpha = Math.min(1, (life - b.t) / (life * 0.6)) * (0.28 + b.z * 0.32);
      // white-hot core for the first instant
      if (b.t < 0.18) {
        ctx.globalAlpha = 0.95 * (1 - b.t / 0.18);
        ctx.drawImage(coreDot, b.x - size * 0.6, b.y - size * 0.8, size * 1.2, size * 1.2);
        ctx.globalAlpha = 1;
      }
      if (sprites.blast) {
        const sp = sprites.blast; ctx.save(); ctx.globalAlpha = alpha; ctx.translate(b.x, b.y); ctx.rotate(b.rot * 0.2); if (b.flip) ctx.scale(-1, 1);
        const h = size, w = size * sp.r;
        ctx.drawImage(sp.img, -w / 2, -h * 0.86, w, h);
        ctx.restore(); ctx.globalAlpha = 1;
      }
    }
    // debris specks (behind the story too), filled as one path per fade step
    for (const band of debrisBands) band.length = 0;
    for (let i = debris.length - 1; i >= 0; i--) {
      const p = debris[i]; p.t += dt;
      if (p.t > p.life) { debris[i] = debris[debris.length - 1]; debris.pop(); continue; }
      p.vy += 700 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      debrisBands[Math.min(DEBRIS_FADE - 1, ((p.t / p.life) * DEBRIS_FADE) | 0)].push(p);
    }
    bx.fillStyle = "rgba(15,15,15,.7)";
    for (let k = 0; k < DEBRIS_FADE; k++) {
      const band = debrisBands[k]; if (!band.length) continue;
      bx.globalAlpha = 0.8 * (1 - (k + 0.5) / DEBRIS_FADE);
      bx.beginPath();
      for (const p of band) { bx.moveTo(p.x + p.r, p.y); bx.arc(p.x, p.y, p.r, 0, 6.283); }
      bx.fill();
    }
    bx.globalAlpha = 1;
  }
  const DEBRIS_FADE = 5, debrisBands = Array.from({ length: DEBRIS_FADE }, () => []);

  /* ---------- ash, dust, fireflies ---------- */
  function updateAsh(dt) {
    const want = Math.round(cur.ash * 260 * D);
    while (ash.length < want) ash.push({ x: Math.random() * W, y: Math.random() * -H, z: Math.random(), s: Math.random() * 6.28, r: Math.random() * 6.28 });
    if (ash.length > want) ash.length = want;
    bx.fillStyle = "rgba(40,40,40,.55)";
    for (const a of ash) {
      a.s += dt * (0.6 + a.z); a.y += (14 + a.z * 46) * dt; a.x += Math.sin(a.s) * 18 * dt - 6 * dt; a.r += dt;
      if (a.y > H + 10) { a.y = -10; a.x = Math.random() * W; }
      const sz = 1 + a.z * 3.4; bx.save(); bx.translate(a.x, a.y); bx.rotate(a.r); bx.globalAlpha = 0.25 + a.z * 0.5;
      bx.fillRect(-sz, -sz * 0.4, sz * 2, sz * 0.8); bx.restore();
    }
    bx.globalAlpha = 1;
  }
  function updateDust(dt) {
    const want = Math.round(cur.dust * 220 * D);
    while (motes.length < want) motes.push({ x: Math.random() * W, y: Math.random() * H, z: Math.random(), s: Math.random() * 6 });
    if (motes.length > want) motes.length = want;
    for (const m of motes) {
      m.s += dt; m.y += (6 + m.z * 22) * dt; m.x += Math.sin(m.s * 0.7) * 6 * dt;
      if (m.y > H) { m.y = 0; m.x = Math.random() * W; }
      // brighter inside the lamp cone (centre-left of frame)
      const lamp = Math.max(0, 1 - Math.hypot((m.x - W * 0.45) / (W * 0.45), (m.y - H * 0.55) / (H * 0.6)));
      fx.fillStyle = `rgba(255,250,240,${(0.05 + lamp * 0.55) * (0.4 + m.z * 0.6)})`;
      fx.beginPath(); fx.arc(m.x, m.y, 0.6 + m.z * 1.8, 0, 6.283); fx.fill();
    }
  }
  function updateFlies(dt) {
    const want = Math.round(cur.flies * 60 * Math.max(0.5, D));
    while (flies.length < want) flies.push({ x: Math.random() * W, y: H * (0.45 + Math.random() * 0.5), a: Math.random() * 6, p: Math.random() * 6, s: 10 + Math.random() * 30 });
    if (flies.length > want) flies.length = want;
    fx.globalCompositeOperation = "lighter";
    for (const f of flies) {
      f.a += (Math.random() - 0.5) * dt * 3; f.p += dt * 2.2;
      f.x += Math.cos(f.a) * f.s * dt; f.y += Math.sin(f.a) * f.s * dt * 0.6;
      if (f.x < 0) f.x = W; if (f.x > W) f.x = 0; if (f.y < H * 0.35) f.a = Math.PI / 2; if (f.y > H) f.a = -Math.PI / 2;
      const glow = (Math.sin(f.p) + 1) / 2; const r = (10 + glow * 10) * Math.max(0.7, S);
      const g = fx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
      g.addColorStop(0, `rgba(255,255,240,${0.55 * glow})`); g.addColorStop(1, "rgba(255,255,240,0)");
      fx.fillStyle = g; fx.fillRect(f.x - r, f.y - r, r * 2, r * 2);
    }
    fx.globalCompositeOperation = "source-over";
  }

  /* ---------- tracers & muzzle flashes ---------- */
  function updateTracers(dt) {
    if (Math.random() < cur.tracers * dt * 9) {
      const ltr = Math.random() < 0.5; const y = H * (0.25 + Math.random() * 0.6);
      tracers.push({ x: ltr ? -50 : W + 50, y, vx: (ltr ? 1 : -1) * (1600 + Math.random() * 1200) * (0.55 + S * 0.45), vy: (Math.random() - 0.5) * 300 * S, t: 0 });
      if (Math.random() < 0.5 && onMuzzle) onMuzzle();
    }
    if (Math.random() < cur.tracers * dt * (reduced ? 1 : 4)) {
      const x = Math.random() * W, y = H * (0.3 + Math.random() * 0.6), r = (30 + Math.random() * 120) * S;
      const g = fx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,255,${reduced ? 0.35 : 0.9})`); g.addColorStop(1, "rgba(255,255,255,0)");
      fx.fillStyle = g; fx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    fx.lineCap = "round";
    for (let i = tracers.length - 1; i >= 0; i--) {
      const t = tracers[i]; t.t += dt; t.x += t.vx * dt; t.y += t.vy * dt;
      if (t.x < -200 || t.x > W + 200) { tracers.splice(i, 1); continue; }
      const len = 160 * (0.5 + S * 0.5); const ux = t.vx / Math.abs(t.vx);
      fx.strokeStyle = "rgba(255,255,255,.18)"; fx.lineWidth = 9; fx.beginPath(); fx.moveTo(t.x, t.y); fx.lineTo(t.x - ux * len, t.y - (t.vy / Math.abs(t.vx)) * len); fx.stroke();
      fx.strokeStyle = "rgba(255,255,255,.95)"; fx.lineWidth = 2.2; fx.beginPath(); fx.moveTo(t.x, t.y); fx.lineTo(t.x - ux * len * 0.7, t.y - (t.vy / Math.abs(t.vx)) * len * 0.7); fx.stroke();
    }
  }

  /* ---------- lanterns ---------- */
  function addLantern(x, y, label = "", silent = false) {
    const depth = Math.min(1, Math.max(0.15, (y / H - 0.35) / 0.6));   // lower on screen = closer
    lanterns.push({ x, y, depth, vx: 8 + Math.random() * 12, phase: Math.random() * 6.28, label, t: 0, born: performance.now() });
    if (lanterns.length > 160) lanterns.shift();
    if (!silent && typeof Sound !== "undefined") Sound.chime(0.85 + depth * 0.3);
  }
  function drawLanterns(dt, rawDt) {
    lanternFade += ((lanternMode ? 1 : 0) - lanternFade) * Math.min(1, rawDt * 3.2);
    if (lanternFade < 0.025) { lanternFade = lanternMode ? lanternFade : 0; return; }
    const horizon = H * 0.36;
    for (let i = lanterns.length - 1; i >= 0; i--) {
      const L = lanterns[i]; L.t += dt; L.phase += dt * 1.3;
      // drift away toward the horizon: smaller, slower, higher
      L.depth = Math.max(0.05, L.depth - dt * 0.012);
      L.x += L.vx * dt * (0.3 + L.depth); L.y += (horizon + (H - horizon) * L.depth - L.y) * Math.min(1, dt * 0.5);
      if (L.x > W + 80) { L.x = -60; }
      const s = (6 + L.depth * 40) * Math.max(0.62, S); const bob = Math.sin(L.phase) * s * 0.08; const x = L.x, y = L.y + bob;
      const born = Math.min(1, L.t / 0.8);
      fx.globalAlpha = lanternFade * born;
      // reflection
      fx.globalCompositeOperation = "lighter";
      const rg = fx.createLinearGradient(x, y, x, y + s * 4);
      rg.addColorStop(0, "rgba(255,248,230,.28)"); rg.addColorStop(1, "rgba(255,248,230,0)");
      fx.fillStyle = rg; fx.beginPath(); fx.ellipse(x, y + s * 1.8, s * 0.55, s * 2.2, 0, 0, 6.283); fx.fill();
      // glow
      const g = fx.createRadialGradient(x, y - s * 0.3, 0, x, y - s * 0.3, s * 3.2);
      g.addColorStop(0, "rgba(255,250,235,.7)"); g.addColorStop(0.3, "rgba(255,245,225,.22)"); g.addColorStop(1, "rgba(255,245,225,0)");
      fx.fillStyle = g; fx.fillRect(x - s * 3.2, y - s * 3.5, s * 6.4, s * 6.4);
      fx.globalCompositeOperation = "source-over";
      // lotus petals
      fx.fillStyle = "rgba(240,238,232,.95)"; fx.strokeStyle = "rgba(40,40,40,.55)"; fx.lineWidth = Math.max(0.6, s * 0.04);
      for (let k = -2; k <= 2; k++) {
        fx.save(); fx.translate(x, y); fx.rotate(k * 0.38); fx.beginPath(); fx.ellipse(0, -s * 0.35, s * 0.24, s * 0.62, 0, 0, 6.283); fx.fill(); fx.stroke(); fx.restore();
      }
      fx.fillStyle = "rgba(255,255,255,1)"; fx.beginPath(); fx.ellipse(x, y - s * 0.55, s * 0.08, s * 0.16, 0, 0, 6.283); fx.fill();
      if (L.label && L.depth > 0.25) {
        fx.font = `${Math.round((10 + L.depth * 8) * Math.max(0.85, S))}px "Patrick Hand", cursive`; fx.textAlign = "center";
        fx.fillStyle = `rgba(243,241,236,${0.75 * Math.min(1, (L.depth - 0.25) * 4)})`; fx.fillText(L.label, x, y + s * 1.25);
      }
      fx.globalAlpha = 1;
      if (L.depth <= 0.05 && L.t > 40) lanterns.splice(i, 1);
    }
  }

  /* ---------- quiet zones: the words are never covered ----------
     Everything on the front canvas (near rain, the nearest bombs, tracers, dust, fireflies, lanterns)
     is wiped away around each block of narration with a soft-edged 9-slice mask, so the effects
     seem to pass behind the words. */
  const FEATHER = 36;
  const quietMask = (() => {
    const F = FEATHER, n = F * 2 + 1, c = document.createElement("canvas"); c.width = c.height = n;
    const x = c.getContext("2d"), d = x.createImageData(n, n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      let a = Math.max(0, 1 - Math.hypot(i - F, j - F) / F); a = a * a * (3 - 2 * a);
      d.data[(j * n + i) * 4 + 3] = Math.round(a * 255);
    }
    x.putImageData(d, 0, 0); return c;
  })();
  function clearQuiet() {
    if (!quiet.length) return;
    const F = FEATHER, m = quietMask;
    fx.save(); fx.globalCompositeOperation = "destination-out"; fx.imageSmoothingEnabled = true;
    for (const r of quiet) {
      const x = r.x, y = r.y, w = Math.max(1, r.w), h = Math.max(1, r.h);
      if (y > H + F || y + h < -F) continue;
      fx.drawImage(m, F, F, 1, 1, x, y, w, h);                        // centre
      fx.drawImage(m, F, 0, 1, F, x, y - F, w, F);                    // top
      fx.drawImage(m, F, F + 1, 1, F, x, y + h, w, F);                // bottom
      fx.drawImage(m, 0, F, F, 1, x - F, y, F, h);                    // left
      fx.drawImage(m, F + 1, F, F, 1, x + w, y, F, h);                // right
      fx.drawImage(m, 0, 0, F, F, x - F, y - F, F, F);                // corners
      fx.drawImage(m, F + 1, 0, F, F, x + w, y - F, F, F);
      fx.drawImage(m, 0, F + 1, F, F, x - F, y + h, F, F);
      fx.drawImage(m, F + 1, F + 1, F, F, x + w, y + h, F, F);
    }
    fx.restore();
  }

  /* ---------- loop ---------- */
  function tick(t) {
    const rawDt = Math.max(0, (t - last) / 1000); const dt = Math.min(0.05, rawDt); last = t;
    for (const k in target) {
      cur[k] += (target[k] - cur[k]) * Math.min(1, dt * (k === "bombMix" ? 0.9 : 1.6));
      if (Math.abs(target[k] - cur[k]) < 0.002) cur[k] = target[k];
    }
    bx.clearRect(0, 0, W, CH); fx.clearRect(0, 0, W, CH);
    updateDrops(dt); drawSmoke(dt); drawDrops(); drawBlasts(dt);
    if (cur.ash > 0.005 || ash.length) updateAsh(dt);
    if (cur.dust > 0.005 || motes.length) updateDust(dt);
    if (cur.flies > 0.005 || flies.length) updateFlies(dt);
    if (cur.tracers > 0.005 || tracers.length) updateTracers(dt);
    drawLanterns(dt, rawDt);
    clearQuiet();
    requestAnimationFrame(tick);
  }

  function loadSprite(name, url, anchor) {
    return new Promise(res => {
      const img = new Image(); img.onload = () => {
        // trim the transparent margin so sprites scale around the ink, not the paper
        const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
        const x = c.getContext("2d"); x.drawImage(img, 0, 0);
        const d = x.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
        for (let y = 0; y < c.height; y += 2) for (let xx = 0; xx < c.width; xx += 2) { if (d[(y * c.width + xx) * 4 + 3] > 40) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
        const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
        const t = document.createElement("canvas"); t.width = w; t.height = h; t.getContext("2d").drawImage(img, x0, y0, w, h, 0, 0, w, h);
        let out = t;
        if (anchor === "bomb" && w > h) { // make the bomb point down
          const r = document.createElement("canvas"); r.width = h; r.height = w; const rc = r.getContext("2d");
          rc.translate(h / 2, w / 2); rc.rotate(Math.PI / 2); rc.drawImage(t, -w / 2, -h / 2); out = r;
        }
        sprites[name] = { img: out, r: out.width / out.height, aw: out.width / out.height, ax: (out.width / out.height) / 2, ay: 0.5 };
        res();
      };
      img.onerror = res; img.src = url;
    });
  }

  function init(backCanvas, frontCanvas) {
    back = backCanvas; front = frontCanvas; bx = back.getContext("2d"); fx = front.getContext("2d");
    resize(); window.addEventListener("resize", resize);
    requestAnimationFrame(t => { last = t; tick(t); });
    return Promise.all([loadSprite("bomb", "assets/layers/bomb.webp", "bomb"), loadSprite("blast", "assets/layers/blast.webp")]);
  }

  /* gate rain: a lighter standalone loop for the intro screen */
  function gateRain(canvas) {
    const c = canvas.getContext("2d"); let w, h; const ds = [];
    const rs = () => { w = canvas.width = innerWidth * DPR; h = canvas.height = innerHeight * DPR; };
    rs(); addEventListener("resize", rs);
    let alive = true, lt = performance.now();
    (function loop(t) {
      if (!alive) return; const dt = Math.min(0.05, (t - lt) / 1000); lt = t;
      const k = Math.max(0.35, Math.min(1, (innerWidth * innerHeight) / (1440 * 860)));
      for (let i = 0; i < Math.ceil(9 * k); i++) if (ds.length < 520 * k) { const z = Math.random(); ds.push({ x: Math.random() * w * 1.3, y: -40, z, v: (700 + z * 1500) * DPR }); }
      c.clearRect(0, 0, w, h); c.lineCap = "round";
      for (let i = ds.length - 1; i >= 0; i--) {
        const d = ds[i]; d.y += d.v * dt; d.x -= d.v * dt * 0.33;
        if (d.y > h + 50) { ds.splice(i, 1); continue; }
        const L = (10 + d.z * 60) * DPR; c.strokeStyle = `rgba(255,255,255,${0.15 + d.z * 0.6})`; c.lineWidth = (0.6 + d.z * 2.2) * DPR;
        c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(d.x + L * 0.33, d.y - L); c.stroke();
      }
      requestAnimationFrame(loop);
    })(lt);
    return () => (alive = false);
  }

  return {
    init, gateRain, addLantern, blast: (x, y, z) => blast(x * W, y * H, z), dropFrom,
    get bombLevel() { return cur.bombMix; },
    set(o) { Object.assign(target, o); },
    snap(o) { Object.assign(target, o); Object.assign(cur, o); },
    // a cut (chapter jump): weather arrives at once and nothing from the old scene keeps falling
    cut(o) { Object.assign(target, o); Object.assign(cur, target); drops.length = nRain = nBombs = 0; blasts.length = 0; debris.length = 0; smoke.length = 0; tracers.length = 0; spawnAcc = bombAcc = 0; },
    set quiet(r) { quiet = r; },
    set onImpact(f) { onImpact = f; }, set onMuzzle(f) { onMuzzle = f; },
    set lanternMode(v) { lanternMode = v; }, get lanternCount() { return lanterns.length; },
    seedLanterns(n) { for (let i = 0; i < n; i++) addLantern(Math.random() * W, H * (0.4 + Math.random() * 0.55), "", true); lanterns.forEach(l => l.t = 1 + Math.random()); },
  };
})();
