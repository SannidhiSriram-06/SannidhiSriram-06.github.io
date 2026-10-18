/* Cloud QR: a little cloud above a row of server racks. Tap it and the cloud's tiny chips fly into a real, scannable QR code, and back.
   The idea of an object that turns into a QR code comes from Bloom QR by Ann Nguyen (bubbbly.com/bloom); the drawing and code here are
   original: 2D canvas, one chip per dark module of the real QR code (assets/qr-matrix.json, built from assets/qr-card.svg). */

const btn = document.getElementById('bloom');
const canvas = btn?.querySelector('canvas');
const hint = document.getElementById('bloom-hint');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

if (btn && canvas) {
  const ctx = canvas.getContext('2d');
  const Q = 3;                                   // quiet zone, in modules
  const TILE = 0.86;                             // size of a chip in the finished code, in modules
  const CLOUD = ['#bfdbfe', '#93c5fd', '#7dd3fc', '#a5b4fc', '#e0f2fe', '#c7d2fe', '#99f6e4'];
  const CODE = ['#0f2a5c', '#143a7a', '#0b4a6f', '#1e3a8a', '#0f3d3a', '#312e81', '#1e293b']; // each stays dark enough to scan
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',') + ')';
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // The cloud: a few overlapping circles on a flat base, in 0..1 canvas units.
  const CIRCLES = [[0.29, 0.41, 0.105], [0.4, 0.3, 0.125], [0.56, 0.25, 0.145], [0.71, 0.34, 0.115], [0.77, 0.43, 0.085]];
  const inCloud = (x, y) => CIRCLES.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r) || (x >= 0.24 && x <= 0.8 && y >= 0.38 && y <= 0.5);

  let sprites = [], T = 0, S = 0, p = 0, target = 0, raf = 0, idle = 0, lastIdle = 0, touched = false, visible = false;

  // Evenly spread points inside the cloud (best-candidate sampling).
  function cloudPoints(n, rand) {
    const pts = [];
    while (pts.length < n) {
      let best = null, bd = -1;
      for (let k = 0; k < 12; k++) {
        const x = 0.18 + rand() * 0.68, y = 0.1 + rand() * 0.42;
        if (!inCloud(x, y)) continue;
        let d = 1e9;
        for (const q of pts) { const dd = (q.x - x) ** 2 + (q.y - y) ** 2; if (dd < d) d = dd; }
        if (d > bd) { bd = d; best = { x, y }; }
      }
      if (best) pts.push(best);
    }
    return pts;
  }

  async function load() {
    const rows = await fetch('assets/qr-matrix.json').then((r) => r.json());
    const N = rows.length;
    T = N + 2 * Q;
    const rand = rng(11);
    const mods = [];
    rows.forEach((row, y) => [...row].forEach((c, x) => {
      if (c !== '1') return;
      const finder = (x < 7 && y < 7) || (x >= N - 7 && y < 7) || (x < 7 && y >= N - 7);
      mods.push({ tx: (x + Q + 0.5) / T, ty: (y + Q + 0.5) / T, finder });
    }));
    // Cloud points and code modules are both sorted top to bottom, so the cloud unfolds into the code.
    const cloud = cloudPoints(mods.length, rand).sort((a, b) => a.y - b.y || a.x - b.x);
    mods.sort((a, b) => a.ty - b.ty || a.tx - b.tx);
    sprites = mods.map((m, i) => {
      const hue = Math.floor(rand() * CLOUD.length);
      const dark = hex(CODE[hue]);
      return {
        ...m, bx: cloud[i].x, by: cloud[i].y, delay: 0.3 * m.ty + rand() * 0.15, sway: (rand() - 0.5) * 0.08,
        c0: hex(CLOUD[hue]), c1: dark, inner0: [255, 255, 255], inner1: m.finder ? dark : dark.map((v) => Math.min(255, v + 34)),
      };
    });
    size();
  }

  function chip(x, y, half, round, col, inner) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.roundRect(x - half, y - half, half * 2, half * 2, half * 2 * round); ctx.fill();
    ctx.fillStyle = inner;
    const h = half * 0.42;
    ctx.beginPath(); ctx.roundRect(x - h, y - h, h * 2, h * 2, h * 0.5); ctx.fill();
  }

  function rack(x, y, w, h, time, seed) {
    ctx.fillStyle = '#1f2937';
    ctx.beginPath(); ctx.roundRect(x * S, y * S, w * S, h * S, S * 0.012); ctx.fill();
    const slot = S * 0.042, n = Math.floor((h * S - S * 0.02) / slot);
    for (let i = 0; i < n; i++) {
      const sy = y * S + S * 0.012 + i * slot;
      ctx.fillStyle = '#374151';
      ctx.fillRect(x * S + S * 0.012, sy, w * S - S * 0.024, slot * 0.68);
      const state = Math.floor(time / 520 + seed * 3 + i * 1.7) % 4; // LEDs blink out of step with each other
      ctx.fillStyle = state === 0 ? '#e3f671' : state === 1 ? '#34d399' : state === 2 ? '#60a5fa' : '#4b5563';
      ctx.beginPath(); ctx.arc(x * S + w * S - S * 0.03, sy + slot * 0.34, S * 0.0075, 0, 6.2832); ctx.fill();
    }
  }

  function decor(a, time) {
    // racks, cables and data packets; they fade out as the chips fly off
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(0,0,0,0.07)';
    ctx.beginPath(); ctx.ellipse(S * 0.5, S * 0.94, S * 0.33, S * 0.018, 0, 0, 6.2832); ctx.fill();
    rack(0.23, 0.7, 0.12, 0.23, time, 1);
    rack(0.65, 0.7, 0.12, 0.23, time, 2);
    rack(0.39, 0.6, 0.22, 0.33, time, 0);
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = S * 0.005; ctx.setLineDash([S * 0.012, S * 0.012]);
    const lines = [[0.44, 0.5, 0.44, 0.6], [0.5, 0.5, 0.5, 0.6], [0.56, 0.5, 0.56, 0.6], [0.29, 0.5, 0.29, 0.7], [0.71, 0.5, 0.71, 0.7]];
    lines.forEach(([x1, y1, x2, y2]) => { ctx.beginPath(); ctx.moveTo(x1 * S, y1 * S); ctx.lineTo(x2 * S, y2 * S); ctx.stroke(); });
    ctx.setLineDash([]);
    lines.forEach(([x1, y1, x2, y2], i) => {
      const k = (time / 1100 + i * 0.27) % 1;
      ctx.fillStyle = '#e3f671'; ctx.strokeStyle = '#143a7a'; ctx.lineWidth = S * 0.004;
      ctx.beginPath(); ctx.arc(lerp(x1, x2, k) * S, lerp(y1, y2, k) * S, S * 0.0095, 0, 6.2832); ctx.fill(); ctx.stroke();
    });
    ctx.restore();
  }

  function render(time = performance.now()) {
    if (!sprites.length) return;
    ctx.setTransform(canvas.width / S, 0, 0, canvas.width / S, 0, 0);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, S, S);
    const cell = S / T;
    const fade = 1 - clamp(p * 1.7);
    if (fade > 0.01) decor(fade, time);
    for (const s of sprites) {
      const q = ease(clamp((p * 1.45 - s.delay) / 1));
      const lift = Math.sin(Math.PI * q) * s.sway;
      const x = lerp(s.bx, s.tx, q) * S + lift * S, y = lerp(s.by, s.ty, q) * S - Math.abs(lift) * S * 0.6;
      const half = lerp(S * 0.0165, cell * (s.finder ? 0.51 : TILE / 2), q); // the three corner markers are a touch larger so they join up solid
      chip(x, y, half, lerp(0.3, s.finder ? 0.1 : 0.14, q), mix(s.c0, s.c1, q), mix(s.inner0, s.inner1, q));
    }
  }

  function size() {
    S = canvas.clientWidth;
    if (!S) return;
    const dpr = Math.min(Math.max(devicePixelRatio || 1, 2), 3);
    canvas.width = canvas.height = Math.round(S * dpr);
    render();
  }

  // While the cloud is showing and on screen, the LEDs blink and packets run along the cables (about 30 frames a second).
  function idleLoop(t) {
    idle = 0;
    if (!(visible && !calm.matches && target === 0 && !raf)) return;
    if (t - lastIdle > 33) { render(t); lastIdle = t; }
    idle = requestAnimationFrame(idleLoop);
  }
  const startIdle = () => { if (!idle && visible && !calm.matches && target === 0 && !raf) idle = requestAnimationFrame(idleLoop); };

  function go(to) {
    target = to;
    cancelAnimationFrame(raf); raf = 0;
    cancelAnimationFrame(idle); idle = 0;
    btn.setAttribute('aria-pressed', String(to === 1));
    if (hint) hint.firstChild.textContent = to === 1 ? 'Tap the code to see the cloud again' : 'Tap the cloud to turn it into a QR code';
    if (calm.matches) { p = to; render(); return; }
    const from = p, t0 = performance.now(), dur = 1900 * Math.max(0.35, Math.abs(to - from));
    const step = (t) => {
      const k = clamp((t - t0) / dur);
      p = from + (to - from) * k;
      render(t);
      if (k < 1) raf = requestAnimationFrame(step);
      else { raf = 0; startIdle(); }
    };
    raf = requestAnimationFrame(step);
  }

  btn.addEventListener('click', () => { touched = true; go(target ? 0 : 1); }); // flips where it is heading, so a quick second tap reverses it
  new ResizeObserver(size).observe(canvas);
  btn.classList.add('has-bloom');
  load().then(() => {
    if (calm.matches) { go(1); return; }
    let done = false;
    // Idle animation only while visible; the card turns into the code by itself the first time it is well in view.
    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible) startIdle();
      if (!done && en.intersectionRatio >= 0.6) {
        done = true;
        setTimeout(() => { if (!touched) go(1); }, 1400);
      }
    }, { threshold: [0, 0.6] }).observe(btn);
  }).catch(() => btn.classList.remove('has-bloom'));
}
