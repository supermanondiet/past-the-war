/* =========================================================
   PAST THE WAR · procedural sound
   Every sound here is synthesized live with the Web Audio API:
   monsoon rain, wind, the B-52 drone, falling bombs, explosions,
   tinnitus, heartbeats, crickets, birds, gunfire, and Tuấn's flute.
   ========================================================= */
const Sound = (() => {
  let ctx, bus, muffle, comp, master, reverb, wet;
  let white, brown, pink;
  let enabled = true, ready = false;
  const beds = {}, links = {};
  const now = () => ctx.currentTime;

  /* ---------- budget ----------
     A phone's audio thread has little headroom. A carpet-bombing scene can ask for six explosions a
     second, each ringing for three, so the voices are pooled: a new one-shot is refused while its pool
     is full (the nearest explosions may borrow a few spare slots), and a continuous "barrage" bed carries
     the density that the refused ones would have added. */
  const lite = (() => {
    try {
      const coarse = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 900;
      const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
      return coarse || weak;
    } catch (e) { return false; }
  })();
  const MAX = lite ? { boom: 5, whistle: 2, bomber: 2, gun: 3 } : { boom: 12, whistle: 4, bomber: 3, gun: 6 };
  const voices = { boom: [], whistle: [], bomber: [], gun: [] };
  function claim(kind, until, spare = 0) {
    const t = now(), v = voices[kind] = voices[kind].filter(e => e > t);
    if (v.length >= MAX[kind] + spare) return false;
    v.push(until); return true;
  }

  /* ---------- buffers ---------- */
  function makeNoise(type, seconds = 4) {
    const len = ctx.sampleRate * seconds;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let last = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (type === "white") d[i] = w;
        else if (type === "brown") { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
        else { // pink (Paul Kellet)
          b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.96900 * b2 + w * 0.1538520; b3 = 0.86650 * b3 + w * 0.3104856;
          b4 = 0.55000 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.0168980;
          d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
        }
      }
    }
    return buf;
  }
  function makeIR(seconds, decay) {
    const len = ctx.sampleRate * seconds;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }
  function src(buf, loop = true) {
    const s = ctx.createBufferSource(); s.buffer = buf; s.loop = loop;
    if (loop) s.loopStart = Math.random() * 2;
    return s;
  }
  function filt(type, freq, Q = 0.7) { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = Q; return f; }
  function gain(v = 0) { const g = ctx.createGain(); g.gain.value = v; return g; }
  function lfo(freq, depth, target, type = "sine") {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    const g = gain(depth); o.connect(g); g.connect(target); o.start(); return o;   // one-shots stop it with their voice
  }
  function chain(...nodes) { for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]); return nodes[nodes.length - 1]; }
  const curves = {};
  function shaper(amount = 20) {
    const ws = ctx.createWaveShaper();
    if (!curves[amount]) {
      const n = 1024, c = new Float32Array(n);
      for (let i = 0; i < n; i++) { const x = (i / n) * 2 - 1; c[i] = ((1 + amount) * x) / (1 + amount * Math.abs(x)); }
      curves[amount] = c;
    }
    ws.curve = curves[amount]; return ws;
  }

  /* ---------- beds (continuous ambiences) ----------
     A bed that no scene is using is unplugged from the mix, so the audio thread never renders it.
     It is plugged back in just before it fades up. */
  function bed(name, build, send = 0.15) {
    const out = gain(0), s = send ? gain(send) : null;
    build(out); beds[name] = out; links[name] = { out, s, awake: false, timer: 0 };
  }
  function wake(k) {
    const L = links[k]; clearTimeout(L.timer);
    if (L.awake) return;
    L.awake = true; L.out.connect(bus); if (L.s) { L.out.connect(L.s); L.s.connect(wet); }
  }
  function sleepAfter(k, ms) {
    const L = links[k]; clearTimeout(L.timer);
    L.timer = setTimeout(() => {
      if (!L.awake || L.out.gain.value > 0.0005) return;
      L.awake = false; L.out.disconnect(); if (L.s) L.s.disconnect();
    }, ms);
  }

  function buildBeds() {
    // monsoon rain: two noise layers + slow swells
    bed("rain", out => {
      const a = src(pink); const hp = filt("highpass", 500); const lp = filt("lowpass", 7000); const g = gain(0.9);
      chain(a, hp, lp, g, out); a.start();
      const b = src(white); const bp = filt("bandpass", 2800, 0.4); const g2 = gain(0.18);
      chain(b, bp, g2, out); b.start();
      lfo(0.07, 0.25, g.gain);
    }, 0.1);
    // wind
    bed("wind", out => {
      const a = src(brown); const bp = filt("bandpass", 420, 0.8); const g = gain(1.2);
      chain(a, bp, g, out); a.start();
      lfo(0.05, 260, bp.frequency); lfo(0.11, 0.5, g.gain);
    }, 0.2);
    // B-52 drone: very low, very far, felt more than heard
    bed("drone", out => {
      const lp = filt("lowpass", 160, 0.9); const g = gain(0.5); chain(lp, g, out);
      [41.2, 41.9, 55.0, 82.4].forEach((f, i) => { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; const og = gain(i === 3 ? 0.08 : 0.22); o.connect(og); og.connect(lp); o.start(); });
      const n = src(brown); const nl = filt("lowpass", 120); const ng = gain(0.9); chain(n, nl, ng, out); n.start();
      lfo(0.18, 0.15, g.gain);
    }, 0.05);
    // crickets: AM-pulsed high sines
    bed("crickets", out => {
      [[4650, 31, 0.9], [5120, 27, 1.35], [4380, 35, 0.6]].forEach(([f, rate, gate]) => {
        const o = ctx.createOscillator(); o.frequency.value = f;
        const am = gain(0); const am2 = gain(0); const g = gain(0.05);
        chain(o, am, am2, g, out); o.start();
        const l1 = ctx.createOscillator(); l1.type = "square"; l1.frequency.value = rate; const l1g = gain(0.5); l1.connect(l1g); l1g.connect(am.gain); l1.start();
        am.gain.value = 0.5;
        const l2 = ctx.createOscillator(); l2.type = "square"; l2.frequency.value = gate; const l2g = gain(0.5); l2.connect(l2g); l2g.connect(am2.gain); l2.start();
        am2.gain.value = 0.5;
      });
    }, 0.25);
    // river water lapping
    bed("water", out => {
      const a = src(brown); const bp = filt("bandpass", 600, 1.2); const g = gain(1.4);
      chain(a, bp, g, out); a.start();
      lfo(0.31, 280, bp.frequency); lfo(0.23, 0.6, g.gain);
      const b = src(pink); const hp = filt("highpass", 2500); const g2 = gain(0.05); chain(b, hp, g2, out); b.start();
    }, 0.15);
    // jungle insects (dense high hiss with tremolo)
    bed("jungle", out => {
      const a = src(white); const bp = filt("bandpass", 6800, 3); const am = gain(0.5); const g = gain(0.35);
      chain(a, bp, am, g, out); a.start(); lfo(13, 0.45, am.gain);
      const b = src(white); const bp2 = filt("bandpass", 3900, 6); const am2 = gain(0.5); const g2 = gain(0.2);
      chain(b, bp2, am2, g2, out); b.start(); lfo(7.3, 0.45, am2.gain);
    }, 0.2);
    // underground room tone
    bed("earth", out => {
      const a = src(brown); const lp = filt("lowpass", 90); const g = gain(1.6); chain(a, lp, g, out); a.start();
    }, 0);
    // soft pad (emotional underscore), pentatonic cluster
    bed("pad", out => {
      const lp = filt("lowpass", 900, 0.5); const g = gain(0.13); chain(lp, g, out);
      [146.83, 220.0, 293.66, 329.63, 440].forEach((f, i) => {
        const o = ctx.createOscillator(); o.type = i % 2 ? "triangle" : "sine"; o.frequency.value = f; o.detune.value = (Math.random() - .5) * 8;
        const og = gain(0.18); o.connect(og); og.connect(lp); o.start();
        lfo(0.05 + i * 0.013, 0.12, og.gain);
      });
    }, 0.6);
    // birds (scheduled chirps)
    bed("birds", out => { beds._birdsOut = out; }, 0.3);
    // carpet bombing heard from inside it: an uneven rolling rumble under the individual explosions
    bed("barrage", out => {
      const a = src(brown); const lp = filt("lowpass", 140, 0.7); const g = gain(1.6);
      chain(a, lp, g, out); a.start();
      lfo(0.29, 0.8, g.gain); lfo(0.71, 0.5, g.gain); lfo(0.11, 40, lp.frequency);
    }, 0.35);
  }

  function birdLoop() {
    if (!ready) return;
    const out = beds._birdsOut;
    if (out && out.gain.value > 0.01 && enabled) {
      const t = now(); const n = 2 + Math.floor(Math.random() * 5); const base = 2200 + Math.random() * 2400;
      for (let i = 0; i < n; i++) {
        const o = ctx.createOscillator(); const g = gain(0); o.connect(g); g.connect(out);
        const st = t + i * (0.09 + Math.random() * 0.07); const d = 0.05 + Math.random() * 0.07;
        o.frequency.setValueAtTime(base * (0.9 + Math.random() * 0.25), st);
        o.frequency.exponentialRampToValueAtTime(base * (1.2 + Math.random() * 0.6), st + d);
        g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(0.06, st + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, st + d);
        o.start(st); o.stop(st + d + 0.05);
      }
    }
    setTimeout(birdLoop, 900 + Math.random() * 2600);
  }

  /* ---------- one-shots ---------- */
  function boom(intensity = 1, distance = 0.2, pan = 0) {
    if (!ready || !enabled) return;
    const t = now() + distance * 0.35;
    if (!claim("boom", t + 3.4, distance < 0.3 ? 3 : 0)) return;
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const out = gain(1); if (p) { p.pan.value = pan; out.connect(p); p.connect(bus); } else out.connect(bus);
    const send = gain(0.45 + distance * 0.5); out.connect(send); send.connect(wet);
    const cutoff = 2400 * (1 - distance * 0.8) + 120;
    // sub thump
    const o = ctx.createOscillator(); o.type = "sine"; const og = gain(0);
    o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(26, t + 1.4);
    og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(1.0 * intensity, t + 0.015); og.gain.exponentialRampToValueAtTime(0.001, t + 2.2);
    o.connect(og); og.connect(out); o.start(t); o.stop(t + 2.4);
    // body
    const n = src(brown, false); const lp = filt("lowpass", cutoff, 0.6); const sh = shaper(8); const ng = gain(0);
    lp.frequency.setValueAtTime(cutoff, t); lp.frequency.exponentialRampToValueAtTime(90, t + 2.6);
    ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(1.1 * intensity, t + 0.02); ng.gain.exponentialRampToValueAtTime(0.001, t + 3.2);
    chain(n, lp, sh, ng, out); n.start(t, Math.random() * 2); n.stop(t + 3.4);
    // crack (only near)
    if (distance < 0.45) {
      const c = src(white, false); const hp = filt("highpass", 1200); const cg = gain(0);
      cg.gain.setValueAtTime(0, t); cg.gain.linearRampToValueAtTime(0.5 * intensity, t + 0.004); cg.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      chain(c, hp, cg, out); c.start(t, Math.random()); c.stop(t + 0.25);
      // debris rain
      const d = src(pink, false); const bp = filt("bandpass", 1800, 0.5); const dg = gain(0);
      dg.gain.setValueAtTime(0, t + 0.3); dg.gain.linearRampToValueAtTime(0.12 * intensity, t + 0.6); dg.gain.exponentialRampToValueAtTime(0.001, t + 2.5);
      chain(d, bp, dg, out); d.start(t + 0.3, Math.random()); d.stop(t + 2.6);
    }
  }

  function whistle(dur = 1.6, vol = 0.12) {
    if (!ready || !enabled) return;
    const t = now();
    if (!claim("whistle", t + dur + 0.05)) return;
    const o = ctx.createOscillator(); o.type = "sine"; const g = gain(0);
    o.frequency.setValueAtTime(1900 + Math.random() * 500, t); o.frequency.exponentialRampToValueAtTime(420 + Math.random() * 120, t + dur);
    lfo(9, 14, o.frequency).stop(t + dur + 0.05);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.7); g.gain.linearRampToValueAtTime(0, t + dur);
    const s = gain(0.3); g.connect(s); s.connect(wet);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
    // tearing air
    const n = src(white, false); const bp = filt("bandpass", 900, 1.4); const ng = gain(0);
    bp.frequency.setValueAtTime(3500, t); bp.frequency.exponentialRampToValueAtTime(500, t + dur);
    ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(vol * 0.9, t + dur * 0.85); ng.gain.linearRampToValueAtTime(0, t + dur);
    chain(n, bp, ng, bus); n.start(t, Math.random()); n.stop(t + dur + 0.05);
  }

  function gunfire(count = 8, distance = 0.4) {
    if (!ready || !enabled) return;
    let t = now();
    if (!claim("gun", t + count * 0.2 + 0.6)) return;
    for (let i = 0; i < count; i++) {
      t += 0.06 + Math.random() * (Math.random() < 0.2 ? 0.5 : 0.11);
      const n = src(white, false); const bp = filt("bandpass", 1400 - distance * 900, 0.6); const g = gain(0);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5 * (1 - distance * 0.7), t + 0.003); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12 + distance * 0.2);
      const s = gain(0.7); g.connect(s); s.connect(wet);
      chain(n, bp, g, bus); n.start(t, Math.random() * 3); n.stop(t + 0.5);
    }
  }

  function jet(dur = 6) {
    if (!ready || !enabled) return;
    const t = now();
    const n = src(pink, false); const bp = filt("bandpass", 2600, 0.6); const g = gain(0);
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1);
    bp.frequency.setValueAtTime(3200, t); bp.frequency.exponentialRampToValueAtTime(500, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.75, t + dur * 0.45); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    if (p.pan) { p.pan.setValueAtTime(-0.9, t); p.pan.linearRampToValueAtTime(0.9, t + dur); }
    chain(n, bp, g, p, bus); n.start(t, Math.random()); n.stop(t + dur);
    const r = src(brown, false); const lp = filt("lowpass", 200); const rg = gain(0);
    rg.gain.setValueAtTime(0, t); rg.gain.linearRampToValueAtTime(0.9, t + dur * 0.5); rg.gain.exponentialRampToValueAtTime(0.001, t + dur);
    chain(r, lp, rg, bus); r.start(t); r.stop(t + dur);
  }

  // thunder: a crack (if close) and a long rolling rumble that arrives after the light
  function thunder(delay = 1.2, power = 0.7) {
    if (!ready || !enabled) return;
    const t = now() + delay;
    const n = src(brown, false); const lp = filt("lowpass", 900, 0.5); const g = gain(0);
    lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(120, t + 4.5);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(power, t + 0.25);
    g.gain.setTargetAtTime(power * 0.55, t + 0.4, 0.5); g.gain.setTargetAtTime(0, t + 1.6, 1.3);
    const s = gain(0.8); g.connect(s); s.connect(wet);
    chain(n, lp, g, bus); lfo(3.1, power * 0.25, g.gain).stop(t + 7); n.start(t, Math.random() * 2); n.stop(t + 7);
    if (delay < 0.8) {
      const c = src(white, false); const hp = filt("highpass", 900); const cg = gain(0);
      cg.gain.setValueAtTime(0, t); cg.gain.linearRampToValueAtTime(power * 0.45, t + 0.01); cg.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      chain(c, hp, cg, bus); c.start(t, Math.random()); c.stop(t + 0.6);
    }
  }

  // a B-52 cell passing overhead: eight engines beating against each other, swelling and panning
  function bomber(dur = 20, vol = 0.55, dir = 1) {
    if (!ready || !enabled) return;
    const t = now();
    if (!claim("bomber", t + dur + 0.1)) return;
    const out = gain(0);
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (p) { p.pan.setValueAtTime(-0.85 * dir, t); p.pan.linearRampToValueAtTime(0.85 * dir, t + dur); out.connect(p); p.connect(bus); } else out.connect(bus);
    const s = gain(0.35); out.connect(s); s.connect(wet);
    const lp = filt("lowpass", 170, 0.8); lp.connect(out);
    const trem = gain(0.75); trem.connect(lp); lfo(1.3, 0.25, trem.gain).stop(t + dur + 0.1);
    [38.9, 39.6, 52.0, 77.8].forEach((f, i) => {
      const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = f;
      const og = gain(i === 3 ? 0.07 : 0.2); o.connect(og); og.connect(trem); o.start(t); o.stop(t + dur + 0.1);
    });
    const n = src(brown, false); const nl = filt("lowpass", 260); const ng = gain(1.1); chain(n, nl, ng, out); n.start(t, Math.random()); n.stop(t + dur + 0.1);
    const h = src(pink, false); const hb = filt("bandpass", 900, 0.7); const hg = gain(0.08); chain(h, hb, hg, out); h.start(t, Math.random()); h.stop(t + dur + 0.1);
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(vol * 0.35, t + dur * 0.25);
    out.gain.linearRampToValueAtTime(vol, t + dur * 0.5); out.gain.linearRampToValueAtTime(vol * 0.3, t + dur * 0.8); out.gain.linearRampToValueAtTime(0, t + dur);
  }

  function heartbeat(times = 6, bpm = 66, vol = 0.9) {
    if (!ready || !enabled) return;
    const beat = 60 / bpm; const t0 = now() + 0.1;
    for (let i = 0; i < times; i++) {
      [[0, 58, 1], [0.24, 50, 0.7]].forEach(([off, f, a]) => {
        const t = t0 + i * beat + off; const o = ctx.createOscillator(); const g = gain(0);
        o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.16);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * a, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.25);
      });
    }
  }

  function tinnitus(seconds = 7) {
    if (!ready || !enabled) return;
    const t = now();
    const o = ctx.createOscillator(); o.frequency.value = 6850; const g = gain(0);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.045, t + 0.05); g.gain.setTargetAtTime(0, t + seconds * 0.4, seconds * 0.25);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + seconds + 2);
  }

  function chime(pitch = 1) {
    if (!ready || !enabled) return;
    const t = now();
    [[1318.5, 0.08], [1975.5, 0.04], [2637, 0.02], [659.25, 0.05]].forEach(([f, a]) => {
      const o = ctx.createOscillator(); o.frequency.value = f * pitch; const g = gain(0);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, t + 3.2);
      const s = gain(1.2); g.connect(s); s.connect(wet);
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + 3.3);
    });
  }

  /* ---------- Tuấn's flute (sáo trúc) ---------- */
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  // an original pentatonic air (D minor pentatonic) with slides
  const AIR = [
    [69, 1], [72, .5], [74, 1.5], [72, .5], [69, .5], [67, 1], [69, 2],
    [74, 1], [77, .5], [79, 1.5], [77, .5], [74, .5], [72, 1], [74, 2],
    [81, 1], [79, .5], [77, .5], [74, 1], [72, 1], [69, 1], [67, .5], [69, 3],
  ];
  let fluteBusy = false;
  function flute({ notes = AIR, bpm = 64, vol = 0.22, sour = 0, muffled = false } = {}) {
    if (!ready || !enabled || fluteBusy) return 0;
    fluteBusy = true;
    const beat = 60 / bpm; let t = now() + 0.15;
    const out = gain(vol); const lp = filt("lowpass", muffled ? 900 : 4200, 0.4); chain(out, lp, bus);
    const s = gain(0.9); lp.connect(s); s.connect(wet);
    notes.forEach(([m, b], idx) => {
      let midi = m; if (sour && Math.random() < sour && idx % 3 === 1) midi += Math.random() < .5 ? 1 : -1; // a sister playing badly
      const f = mtof(midi); const d = b * beat;
      const o = ctx.createOscillator(); o.type = "sine"; const o2 = ctx.createOscillator(); o2.type = "triangle";
      const g = gain(0); const g2 = gain(0.18);
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(out);
      // slide in from below (luyến láy)
      o.frequency.setValueAtTime(f * 0.94, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.09);
      o2.frequency.setValueAtTime(f * 0.94, t); o2.frequency.exponentialRampToValueAtTime(f, t + 0.09);
      // delayed vibrato
      const v = ctx.createOscillator(); v.frequency.value = 5.3; const vg = gain(0);
      vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.012, t + Math.min(d, 0.6));
      v.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.06); g.gain.setValueAtTime(1, t + d * 0.75); g.gain.linearRampToValueAtTime(0, t + d * 0.98);
      // breath
      const n = src(white, false); const bp = filt("bandpass", f * 2, 2.5); const ng = gain(0);
      ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(0.18, t + 0.03); ng.gain.linearRampToValueAtTime(0.05, t + 0.2); ng.gain.linearRampToValueAtTime(0, t + d);
      chain(n, bp, ng, out);
      [o, o2, v].forEach(x => { x.start(t); x.stop(t + d + 0.05); }); n.start(t, Math.random() * 3); n.stop(t + d + 0.05);
      t += d;
    });
    const total = (t - now()) * 1000;
    setTimeout(() => (fluteBusy = false), total);
    return total;
  }

  /* ---------- đàn bầu-like monochord line for the ending ---------- */
  function danbau(notes = [[62, 3], [69, 2], [67, 1], [69, 4], [74, 3], [72, 1], [69, 4]], bpm = 54, vol = 0.16) {
    if (!ready || !enabled) return;
    const beat = 60 / bpm; let t = now() + 0.2;
    const out = gain(vol); const lp = filt("lowpass", 2400); chain(out, lp, bus); const s = gain(1.1); lp.connect(s); s.connect(wet);
    notes.forEach(([m, b], i) => {
      const f = mtof(m); const d = b * beat;
      const o = ctx.createOscillator(); o.type = "sine"; const h = ctx.createOscillator(); h.type = "sine"; const hg = gain(0.25);
      const g = gain(0); o.connect(g); h.connect(hg); hg.connect(g); g.connect(out);
      const bend = i % 2 ? 1.06 : 0.95;
      o.frequency.setValueAtTime(f * bend, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.35);
      h.frequency.setValueAtTime(f * 2 * bend, t); h.frequency.exponentialRampToValueAtTime(f * 2, t + 0.35);
      const v = ctx.createOscillator(); v.frequency.value = 4.4; const vg = gain(0); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.02, t + d * 0.7);
      v.connect(vg); vg.connect(o.frequency);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.02); g.gain.exponentialRampToValueAtTime(0.25, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.001, t + d * 1.1);
      [o, h, v].forEach(x => { x.start(t); x.stop(t + d * 1.15); });
      t += d;
    });
  }

  /* ---------- scene control ---------- */
  function setBeds(targets, fade = 2.5) {
    if (!ready) return;
    const t = now();
    Object.keys(links).forEach(k => {
      const v = targets[k] || 0, g = beds[k].gain;
      if (v > 0) wake(k);
      else if (!links[k].awake) return;   // silent and unplugged: nothing to fade
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(v, t + fade);
      if (v === 0) sleepAfter(k, fade * 1000 + 400);
    });
  }
  function setMuffle(freq = 20000, time = 1.5) {
    if (!ready) return; const t = now();
    muffle.frequency.cancelScheduledValues(t); muffle.frequency.setValueAtTime(muffle.frequency.value, t);
    muffle.frequency.exponentialRampToValueAtTime(Math.max(80, freq), t + time);
  }
  function deafen(seconds = 7) { // the moment after the bombs: muffled world + ringing
    if (!ready) return;
    const t = now();
    muffle.frequency.cancelScheduledValues(t); muffle.frequency.setValueAtTime(220, t);
    muffle.frequency.setTargetAtTime(20000, t + seconds * 0.6, seconds * 0.5);
    tinnitus(seconds);
  }
  // muted, the whole engine sleeps once the fade is out, instead of rendering silence
  let muteTimer = 0;
  function setEnabled(on) {
    enabled = on;
    if (!ready) return;
    clearTimeout(muteTimer);
    if (on && ctx.state !== "running" && !document.hidden) ctx.resume().catch(() => {});
    const t = now(); master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(on ? 0.9 : 0, t + 0.8);
    if (!on) muteTimer = setTimeout(() => { if (!enabled && ctx.state === "running") ctx.suspend().catch(() => {}); }, 1000);
  }

  function start() {
    if (ready) { ctx.resume(); return; }
    // iPhone: play through the ring/silent switch, like a film would (Safari 16.4+)
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* older Safari */ }
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "playback" });
    // iOS can interrupt the context (a call, another app); pick up again when the reader comes back
    ctx.onstatechange = () => { if (ctx.state === "interrupted" && enabled && !document.hidden) ctx.resume().catch(() => {}); };
    bus = gain(1);
    muffle = filt("lowpass", 20000, 0.5);
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.3;
    master = gain(0);
    chain(bus, muffle, comp, master, ctx.destination);
    white = makeNoise("white"); brown = makeNoise("brown"); pink = makeNoise("pink");
    reverb = ctx.createConvolver(); reverb.buffer = makeIR(lite ? 2.2 : 3.4, 2.4);   // convolution cost grows with the tail
    wet = gain(0.55); chain(wet, reverb, muffle);
    buildBeds();
    ready = true;
    setEnabled(enabled);
    birdLoop();
  }

  // a hidden tab goes quiet; it comes back where it left off
  function suspend() { if (ready && ctx.state === "running") ctx.suspend().catch(() => {}); }
  function resume() { if (ready && enabled && ctx.state !== "running") ctx.resume().catch(() => {}); }

  return {
    start, suspend, resume, setBeds, setMuffle, deafen, setEnabled, boom, whistle, gunfire, jet, bomber, thunder, heartbeat, tinnitus, chime, flute, danbau,
    get enabled() { return enabled; }, get ready() { return ready; },
  };
})();
