// Utilitários: ruído, aleatório com semente, texturas desenhadas em canvas
'use strict';
const U = {};

U.seed = 1;
U.rand = function () { // mulberry32
  let t = (U.seed += 0x6D2B79F5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
U.rr = (a, b) => a + (b - a) * U.rand();
U.pick = arr => arr[Math.floor(U.rand() * arr.length)];
U.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
U.lerp = (a, b, t) => a + (b - a) * t;
U.damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

function hash2(x, z) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
U.vnoise = function (x, z) {
  const xi = Math.floor(x), zi = Math.floor(z);
  const xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi), b = hash2(xi + 1, zi), c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1);
  return U.lerp(U.lerp(a, b, u), U.lerp(c, d, u), v) * 2 - 1;
};
U.fbm = function (x, z, oct) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < (oct || 4); i++) { s += a * U.vnoise(x * f, z * f); f *= 2.03; a *= 0.5; }
  return s;
};

U.canvas = function (w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
};
U.tex = function (canvas, repeat) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  t.anisotropy = 4;
  return t;
};

// Textura de detalhe do chão (grãos, pedrinhas, rachaduras)
U.groundDetail = function () {
  return U.canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#d4d4d4'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) {
      const v = 175 + Math.random() * 70 | 0;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
    g.strokeStyle = 'rgba(110,110,110,0.35)'; g.lineWidth = 1;
    for (let i = 0; i < 14; i++) {
      let x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (Math.random() - .5) * 30; y += (Math.random() - .5) * 30; g.lineTo(x, y); }
      g.stroke();
    }
    for (let i = 0; i < 60; i++) {
      const v = 215 + Math.random() * 40 | 0;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 2.5, 0, 7); g.fill();
    }
  });
};

U.rockTex = function () {
  return U.canvas(128, 128, (g, w, h) => {
    g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) {
      const v = 110 + Math.random() * 110 | 0;
      g.fillStyle = `rgba(${v},${v},${v},0.6)`;
      g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
    for (let i = 0; i < 40; i++) {
      g.fillStyle = Math.random() < .5 ? 'rgba(40,40,40,.25)' : 'rgba(230,220,200,.3)';
      g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() * 4, 0, 7); g.fill();
    }
  });
};

// Sprite radial (poeira, fumaça, brilho)
U.radial = function (inner, outer) {
  return U.canvas(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, inner); gr.addColorStop(1, outer);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  });
};

U.flashTex = function () {
  return U.canvas(128, 128, (g) => {
    g.translate(64, 64);
    for (let i = 0; i < 9; i++) {
      g.rotate(Math.PI * 2 / 9 + Math.random() * .2);
      const gr = g.createLinearGradient(0, 0, 60, 0);
      gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(1, 'rgba(255,140,20,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, -6); g.lineTo(40 + Math.random() * 22, 0); g.lineTo(0, 6); g.fill();
    }
    const r = g.createRadialGradient(0, 0, 0, 0, 0, 26);
    r.addColorStop(0, 'rgba(255,255,240,1)'); r.addColorStop(1, 'rgba(255,170,40,0)');
    g.fillStyle = r; g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fill();
  });
};

U.fmtTime = s => {
  s = Math.max(0, Math.floor(s));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};

U.store = {
  get(k, d) { try { const v = localStorage.getItem('volante_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('volante_' + k, JSON.stringify(v)); } catch (e) { } }
};
