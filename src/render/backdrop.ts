// Hintergrund: Himmel, Ruinen, Nebel und die Bausteine für Licht. Das meiste entsteht einmal vorab.
import { canvas, Pen } from './sprites.js';
import { SKY } from '../config/world.ts';
import type { Look } from '../config/scenery.ts';
import type { Renderer } from './render.ts';

// Muster, mit dem weiche Übergänge in grobe Pixelstufen zerfallen
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);

type RGB = [number, number, number];

// Lichtkegel mit groben, gerasterten Stufen statt weichem Verlauf
export function glow(w: number, h: number, rgb: RGB, f: (x: number, y: number) => number, steps = 7): HTMLCanvasElement {
    const [c, g] = canvas(w, h), img = g.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            const v = Math.max(0, Math.min(1, f(x, y))), q = Math.floor(v * steps + BAYER[(y % 4) * 4 + (x % 4)]!) / steps, i = (y * w + x) * 4;
            d[i] = rgb[0] * q;
            d[i + 1] = rgb[1] * q;
            d[i + 2] = rgb[2] * q;
            d[i + 3] = 255;
        }
    g.putImageData(img, 0, 0);
    return c;
}
export const round = (r: number, rgb: RGB, pow = 1.4) => glow(r * 2, r * 2, rgb, (x, y) => Math.pow(Math.max(0, 1 - Math.hypot(x - r, y - r) / r), pow));

// Tiefe Sonne mit Hof, hinter den Häusern
function sun(p: Pen, x: number, y: number) {
  for (let dy = -40; dy <= 40; dy++)
    for (let dx = -40; dx <= 40; dx++) {
      const v = 1 - Math.hypot(dx, dy) / 40;
      if (v > 0 && v * 0.8 > BAYER[((dy + 40) % 4) * 4 + ((dx + 40) % 4)]!)
        p.r(x + dx, y + dy, 1, 1, v > 0.6 ? '#ffe9a8' : '#ffc866');
    }
  p.e(x, y, 13, 13, '#ffdf8a').e(x, y, 11, 11, '#fff2c4');
}

function moon(p: Pen, x: number, y: number) {
  for (let dy = -26; dy <= 26; dy++)
    for (let dx = -26; dx <= 26; dx++) {
      const v = 1 - Math.hypot(dx, dy) / 26;
      if (v > 0 && v * 0.62 > BAYER[((dy + 32) % 4) * 4 + ((dx + 32) % 4)]!)
        p.r(x + dx, y + dy, 1, 1, '#3d4d5e');
    }
  p.e(x, y, 9, 9, '#a9b1a4').e(x - 1, y - 1, 7, 7, '#c6cabb').r(x - 4, y - 3, 3, 2, '#a9b1a4').r(x + 1, y + 2, 4, 2, '#a9b1a4').r(x + 2, y - 4, 2, 1, '#a9b1a4');
}

export function makeSky(scene: Renderer, look: Look) {
  const hz = Math.round(scene.H * SKY), W = scene.W, H = hz + 14, [c, g] = canvas(W, H), p = new Pen(g), bands = look.sky;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const v = Math.pow(y / H, 1.25) * (bands.length - 1);
      p.r(x, y, 1, 1, bands[Math.min(bands.length - 1, Math.floor(v + BAYER[(y % 4) * 4 + (x % 4)]!))]!);
    }
  let seed = 7;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  if (look.moon) {
    for (let i = 0; i < 26; i++)
      p.r(r() * W, r() * hz * 0.7, 1, 1, i % 4 ? '#4a5a70' : '#aab4c0');
    moon(p, Math.round(W * 0.8), Math.round(hz * 0.26));
  }
  if (look.sun)
    sun(p, Math.round(W * look.sun.x), Math.round(hz * look.sun.y));
  const [far, middle, near] = look.ruins, size = look.skyline ?? 1;
  const rows: [string, string, number, number][] = look.skyline
    ? [[far, '', 0.35, 0.75], [middle, '', 0.25, 0.62]]
    : [[far, '', 0.35, 0.75], [middle, far, 0.25, 0.62], [near, middle, 0.12, 0.48]];
  // Drei Reihen Ruinen, hinten heller. Vor der Stadt stehen sie klein und dicht rechts der Sonne.
  const from = look.skyline ? W * (0.72 - 0.3 * size) : 0, to = look.skyline ? W * (0.72 + 0.3 * size) : W;
  for (const [col, win, min, max] of rows) {
    let x = from - 4;
    while (x < to) {
      const w = (11 + r() * 17) * (0.35 + 0.65 * size), mid = look.skyline ? 1 - Math.abs(x + w / 2 - (from + to) / 2) / ((to - from) / 2) : Math.abs(x + w / 2 - W / 2) / (W / 2);
      const h = hz * size * (min + (max - min) * (0.25 + 0.75 * mid) * (0.6 + r() * 0.5)) + (look.skyline ? 5 : 0), top = H - 10 - h;
      p.r(x, top, w, H, col);
      // abgebrochene Kante
      for (let k = 0; k < w; k += 2)
        p.r(x + k, top - r() * 5 * size * (r() < 0.6 ? 1 : 0), 2, 6, col);
      if (r() < 0.35)
        p.r(x + w / 2, top - 11 * size, 1, 11, col).r(x + w / 2 - 2, top - 8 * size, 5, 1, col);
      if (win)
        for (let yy = top + 4; yy < H; yy += 5)
          for (let xx = x + 2; xx < x + w - 2; xx += 4)
            if (r() < 0.6)
              p.r(xx, yy, 2, 2, win);
      x += w + r() * 5 - 1;
    }
  }
  // Flache Hügel und Strommasten vor der Stadt
  if (look.skyline) {
    for (let x = 0; x < W; x++)
      p.r(x, H - 17 - 3 * Math.sin(x * 0.045 + 1) - 2 * Math.sin(x * 0.11), 1, H, near);
    for (const x of [W * 0.06, W * 0.2, W * 0.52, W * 0.93])
      p.r(x, H - 33, 1, 20, near).r(x - 4, H - 31, 9, 1, near).r(x - 3, H - 28, 7, 1, near);
  }
  else
    // zwei Fenster, in denen noch Licht brennt
    p.r(W * 0.17, hz * 0.8, 2, 2, '#e2a45c').r(W * 0.87, hz * 0.7, 2, 2, '#e2a45c');
  return c;
}

export function makeVeil(scene: Renderer, [r, gr, b]: RGB) {
  const h = Math.round(scene.H * 0.17), [c, g] = canvas(scene.W, h), p = new Pen(g);
  for (let y = 0; y < h; y++) {
    const k = y < 16 ? y / 16 : Math.pow(1 - (y - 16) / (h - 16), 1.5);
    for (let x = 0; x < scene.W; x++) {
      const q = Math.floor(k * 6 + BAYER[(y % 4) * 4 + (x % 4)]!) / 6;
      if (q > 0)
        p.r(x, y, 1, 1, `rgba(${r},${gr},${b},${q * 0.95})`);
    }
  }
  return c;
}

// Nebelschwaden, in x-Richtung nahtlos
let swirl: HTMLCanvasElement | null = null; // die Form der Schwaden ist immer dieselbe, nur die Farbe wechselt
export function makeMist([r, gr, b]: RGB) {
  const shape = swirl ??= makeSwirl(), [c, g] = canvas(shape.width, shape.height);
  g.drawImage(shape, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = `rgb(${r * 1.17},${gr * 1.15},${b * 1.14})`;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}
function makeSwirl() {
  const w = 256, h = 96, [c, g] = canvas(w, h), img = g.createImageData(w, h), d = img.data;
  const layer = (cx: number, cy: number) => {
    const a = Array.from({ length: cx * (cy + 1) }, Math.random);
    return (x: number, y: number) => {
      const u = x / w * cx, v = y / h * cy, i = Math.floor(u), j = Math.floor(v), s = (t: number) => t * t * (3 - 2 * t), fx = s(u - i), fy = s(v - j), at = (m: number, n: number) => a[n * cx + (m % cx)]!;
      return (at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fy) + (at(i, Math.min(cy, j + 1)) * (1 - fx) + at(i + 1, Math.min(cy, j + 1)) * fx) * fy;
    };
  };
  const a = layer(5, 4), b = layer(11, 9);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const fall = Math.sin(Math.PI * (y + 0.5) / h), v = Math.max(0, (a(x, y) * 0.68 + b(x, y) * 0.32) * 1.7 - 0.62) * fall, q = Math.floor(v * 5 + BAYER[(y % 4) * 4 + (x % 4)]!) / 5, i = (y * w + x) * 4;
      d[i + 3] = Math.min(1, q) * 120;
    }
  g.putImageData(img, 0, 0);
  return c;
}

export function makeEdge(scene: Renderer) {
  const [c, g] = canvas(scene.W, scene.H), p = new Pen(g);
  for (let y = 0; y < scene.H; y++)
    for (let x = 0; x < scene.W; x++) {
      const d = Math.min(x, scene.W - 1 - x, scene.H - 1 - y, y) / 34;
      if (d < 1 && (1 - d) * 0.8 > BAYER[(y % 4) * 4 + (x % 4)]!)
        p.r(x, y, 1, 1, '#a3161f');
    }
  return c;
}

export function fog(scene: Renderer, y: number, speed: number, a: number, tall = 96) {
  const { air, g } = scene, x = -(((scene.t * speed) % 256) + 256) % 256;
  for (const [s, k] of [[air.before, 1 - air.k], [air.now, air.k]] as const) {
    if (k <= 0)
      continue;
    g.globalAlpha = Math.min(1, a * k * s.look.mist);
    for (let at = x; at < scene.W; at += 256)
      g.drawImage(s.mist, Math.round(at), Math.round(y - 14), 256, tall);
  }
  g.globalAlpha = 1;
}
