/* Bloom QR: a vase of tiny flowers that turns into a scannable QR code when tapped, and back again.
   Idea from Bloom QR by Ann Nguyen (bubbbly.com/bloom). The drawing and code here are original: 2D canvas, one flower per dark
   module of the real QR code (assets/qr-matrix.json, built from assets/qr-card.svg), so the finished code scans like any other. */

const btn = document.getElementById('bloom');
const canvas = btn?.querySelector('canvas');
const hint = document.getElementById('bloom-hint');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

if (btn && canvas) {
  const ctx = canvas.getContext('2d');
  const Q = 3;                                   // quiet zone, in modules
  const TILE = 0.84;                             // size of the dark tile under each flower, in modules
  const BOUQUET = ['#f9a8d4', '#f472b6', '#fbcfe8', '#c4b5fd', '#93c5fd', '#fcd34d', '#fda4af', '#a7f3d0'];
  const CODE = ['#9d174d', '#be185d', '#5b21b6', '#1e3a8a', '#115e59', '#92400e', '#831843', '#1e3a8a']; // each one stays dark enough to scan
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',') + ')';
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  let sprites = [], T = 0, S = 0, p = 0, target = 0, raf = 0, touched = false;

  async function load() {
    const rows = await fetch('assets/qr-matrix.json').then((r) => r.json());
    const N = rows.length;
    T = N + 2 * Q;
    const rand = rng(7);
    const mods = [];
    rows.forEach((row, y) => [...row].forEach((c, x) => {
      if (c !== '1') return;
      const finder = (x < 7 && y < 7) || (x >= N - 7 && y < 7) || (x < 7 && y >= N - 7);
      mods.push({ tx: (x + Q + 0.5) / T, ty: (y + Q + 0.5) / T, finder });
    }));
    // A dome of florets (sunflower spiral), sorted top to bottom like the code, so the bouquet unfolds into it.
    const golden = Math.PI * (3 - Math.sqrt(5));
    const dome = mods.map((_, k) => {
      const r = 0.31 * Math.sqrt((k + 0.5) / mods.length), a = k * golden;
      return { bx: 0.5 + r * Math.cos(a) + (rand() - 0.5) * 0.012, by: 0.37 + r * 0.95 * Math.sin(a) + (rand() - 0.5) * 0.012 };
    }).sort((a, b) => a.by - b.by || a.bx - b.bx);
    mods.sort((a, b) => a.ty - b.ty || a.tx - b.tx);
    sprites = mods.map((m, i) => {
      const hue = Math.floor(rand() * BOUQUET.length);
      return {
        ...m, ...dome[i], hue, rot: rand() * 6.28, size: 0.88 + rand() * 0.3,
        delay: 0.3 * m.ty + rand() * 0.15, sway: (rand() - 0.5) * 0.08,
        c0: hex(BOUQUET[hue]), c1: hex(CODE[hue]), z: dome[i].by + rand() * 0.08,
      };
    });
    sprites.sort((a, b) => a.z - b.z); // painter's order: back of the bouquet first
    size();
  }

  function flower(x, y, r, rot, petal, centre) {
    ctx.fillStyle = petal;
    for (let k = 0; k < 5; k++) {
      const a = rot + (k * 2 * Math.PI) / 5;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r * 0.56, y + Math.sin(a) * r * 0.56, r * 0.46, 0, 6.2832);
      ctx.fill();
    }
    ctx.fillStyle = centre;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.42, 0, 6.2832);
    ctx.fill();
  }

  function decor(a) {
    // vase, stems and leaves, fading out as the flowers fly off
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(0,0,0,0.07)';
    ctx.beginPath(); ctx.ellipse(S * 0.5, S * 0.955, S * 0.24, S * 0.03, 0, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = '#3f8f5a'; ctx.lineWidth = S * 0.012; ctx.lineCap = 'round';
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(S * (0.5 + i * 0.018), S * 0.72); ctx.quadraticCurveTo(S * (0.5 + i * 0.03), S * 0.64, S * (0.5 + i * 0.07), S * 0.56); ctx.stroke(); }
    ctx.fillStyle = '#4f9d69';
    for (let k = 0; k < 11; k++) {
      const a2 = Math.PI * (0.05 + (k / 10) * 0.9), cx = S * 0.5 - Math.cos(a2) * S * 0.34, cy = S * 0.4 - Math.sin(a2) * S * 0.04 + S * 0.16 * Math.abs(Math.cos(a2));
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI + a2 * (cx < S / 2 ? -1 : 1) * 0.7 + (cx < S / 2 ? 0.5 : -0.5)); ctx.beginPath(); ctx.ellipse(0, 0, S * 0.055, S * 0.022, 0, 0, 6.2832); ctx.fill(); ctx.restore();
    }
    // the vase
    ctx.beginPath();
    ctx.moveTo(S * 0.4, S * 0.69);
    ctx.bezierCurveTo(S * 0.3, S * 0.76, S * 0.31, S * 0.9, S * 0.4, S * 0.94);
    ctx.lineTo(S * 0.6, S * 0.94);
    ctx.bezierCurveTo(S * 0.69, S * 0.9, S * 0.7, S * 0.76, S * 0.6, S * 0.69);
    ctx.closePath();
    ctx.fillStyle = '#f4efe4'; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#e3f671'; ctx.fillRect(S * 0.28, S * 0.78, S * 0.44, S * 0.035);
    ctx.fillStyle = '#1e3a8a'; ctx.fillRect(S * 0.28, S * 0.84, S * 0.44, S * 0.014); ctx.fillRect(S * 0.28, S * 0.9, S * 0.44, S * 0.014);
    ctx.restore();
    ctx.restore();
  }

  function render() {
    if (!sprites.length) return;
    ctx.setTransform(canvas.width / S, 0, 0, canvas.width / S, 0, 0);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, S, S);
    const cell = S / T;
    const fade = 1 - clamp(p * 1.7);
    if (fade > 0.01) decor(fade);
    for (const s of sprites) {
      const q = ease(clamp((p * 1.45 - s.delay) / 1));
      const lift = Math.sin(Math.PI * q) * s.sway;
      const x = lerp(s.bx, s.tx, q) * S + lift * S, y = lerp(s.by, s.ty, q) * S - Math.abs(lift) * S * 0.6;
      const r = lerp(S * 0.027, cell * 0.5, q) * (q < 1 ? lerp(s.size, 1, q) : 1);
      const centre = mix(hex('#fde68a'), hex('#1f0a14'), q);
      if (q > 0.01) { // a solid tile under each flower keeps the code crisp for scanners; the three corner markers are fully solid
        ctx.fillStyle = mix(s.c1, s.c1, 1);
        ctx.globalAlpha = q * q * q;
        const w = cell * (s.finder ? 1.02 : TILE);
        ctx.beginPath(); ctx.roundRect(x - w / 2, y - w / 2, w, w, w * (s.finder ? 0.28 : 0.36)); ctx.fill();
        ctx.globalAlpha = 1;
      }
      flower(x, y, r, s.rot * (1 - q), mix(s.c0, s.c1, q), centre);
    }
  }

  function size() {
    S = canvas.clientWidth;
    if (!S) return;
    const dpr = Math.min(Math.max(devicePixelRatio || 1, 2), 3);
    canvas.width = canvas.height = Math.round(S * dpr);
    render();
  }

  function go(to) {
    target = to;
    cancelAnimationFrame(raf);
    btn.setAttribute('aria-pressed', String(to === 1));
    if (hint) hint.firstChild.textContent = to === 1 ? 'Tap the code to see the bouquet again' : 'Tap the bouquet to bloom a QR code';
    if (calm.matches) { p = to; render(); return; }
    const from = p, t0 = performance.now(), dur = 1900 * Math.max(0.35, Math.abs(to - from));
    const step = (t) => {
      const k = clamp((t - t0) / dur);
      p = from + (to - from) * k;
      render();
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  btn.addEventListener('click', () => { touched = true; go(target ? 0 : 1); }); // flips where it is heading, so a quick second tap reverses it
  new ResizeObserver(size).observe(canvas);
  btn.classList.add('has-bloom');
  load().then(() => {
    if (calm.matches) { go(1); return; }
    // Bloom once, by itself, the first time the card scrolls into view.
    new IntersectionObserver(([en], io) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      setTimeout(() => { if (!touched) go(1); }, 900);
    }, { threshold: 0.6 }).observe(btn);
  }).catch(() => btn.classList.remove('has-bloom'));
}
