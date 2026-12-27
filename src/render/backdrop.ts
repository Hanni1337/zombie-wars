// Hintergrund: Himmel, Ruinen, Nebel und die Bausteine für Licht. Das meiste entsteht einmal vorab.
import { canvas, Pen } from './sprites.js';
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

export function makeSky(scene: Renderer, hz: number) {
  const W = scene.W, H = hz + 14, [c, g] = canvas(W, H), p = new Pen(g);
  const bands = ['#161c20', '#1b2327', '#222b2f', '#2b3639', '#364346', '#435254', '#526163', '#617071', '#6d7b7b'];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const v = Math.pow(y / H, 1.25) * (bands.length - 1);
      p.r(x, y, 1, 1, bands[Math.min(bands.length - 1, Math.floor(v + BAYER[(y % 4) * 4 + (x % 4)]!))]);
    }
  // Mond hinter Dunst
  const mx = Math.round(W * 0.8), my = Math.round(hz * 0.26);
  for (let y = -26; y <= 26; y++)
    for (let x = -26; x <= 26; x++) {
      const v = 1 - Math.hypot(x, y) / 26;
      if (v > 0 && v * 0.62 > BAYER[((y + 32) % 4) * 4 + ((x + 32) % 4)]!)
        p.r(mx + x, my + y, 1, 1, '#526163');
    }
  p.e(mx, my, 9, 9, '#a9b1a4').e(mx - 1, my - 1, 7, 7, '#c6cabb').r(mx - 4, my - 3, 3, 2, '#a9b1a4').r(mx + 1, my + 2, 4, 2, '#a9b1a4').r(mx + 2, my - 4, 2, 1, '#a9b1a4');
  // Drei Reihen Ruinen, hinten heller
  let seed = 7;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rows: [string, string, number, number][] = [['#4b5a5c', '', 0.35, 0.75], ['#3a474a', '#4b5a5c', 0.25, 0.62], ['#262f33', '#38454a', 0.12, 0.48]];
  for (const [col, win, min, max] of rows) {
    let x = -4;
    while (x < W) {
      const w = 11 + r() * 17, mid = Math.abs(x + w / 2 - W / 2) / (W / 2), h = hz * (min + (max - min) * (0.25 + 0.75 * mid) * (0.6 + r() * 0.5)), top = H - 10 - h;
      p.r(x, top, w, H, col);
      // abgebrochene Kante
      for (let k = 0; k < w; k += 2)
        p.r(x + k, top - r() * 5 * (r() < 0.6 ? 1 : 0), 2, 6, col);
      if (r() < 0.35)
        p.r(x + w / 2, top - 11, 1, 11, col).r(x + w / 2 - 2, top - 8, 5, 1, col);
      if (win)
        for (let yy = top + 4; yy < H; yy += 5)
          for (let xx = x + 2; xx < x + w - 2; xx += 4)
            if (r() < 0.6)
              p.r(xx, yy, 2, 2, win);
      x += w + r() * 5 - 1;
    }
  }
  // zwei Fenster, in denen noch Licht brennt
  p.r(W * 0.17, hz * 0.8, 2, 2, '#e2a45c').r(W * 0.87, hz * 0.7, 2, 2, '#e2a45c');
  return c;
}

export function makeVeil(scene: Renderer) {
  const h = Math.round(scene.H * 0.17), [c, g] = canvas(scene.W, h), p = new Pen(g);
  for (let y = 0; y < h; y++) {
    const k = y < 16 ? y / 16 : Math.pow(1 - (y - 16) / (h - 16), 1.5);
    for (let x = 0; x < scene.W; x++) {
      const q = Math.floor(k * 6 + BAYER[(y % 4) * 4 + (x % 4)]!) / 6;
      if (q > 0)
        p.r(x, y, 1, 1, `rgba(104,120,121,${q * 0.95})`);
    }
  }
  return c;
}

// Nebelschwaden, in x-Richtung nahtlos
export function makeMist() {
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
      d[i] = 122;
      d[i + 1] = 138;
      d[i + 2] = 138;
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
  const x = -(((scene.t * speed) % 256) + 256) % 256;
  scene.g.globalAlpha = a;
  for (let k = x; k < scene.W; k += 256)
    scene.g.drawImage(scene.mist, Math.round(k), Math.round(y - 14), 256, tall);
  scene.g.globalAlpha = 1;
}
