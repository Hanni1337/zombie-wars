// Die brennende Stadt: Flammen an den Häusern und am Horizont, dazu Funken in der Luft. Reine Kulisse.
import type { Renderer } from './render.ts';

export interface Blaze { x: number; y: number; size: number; seed: number }

const HOT = ['#ffd878', '#ffb048', '#f97f2a', '#d94e1c', '#8e2412'];
const part = (n: number) => ((n % 1) + 1) % 1;

// Welche Brandstellen brennen gerade und wie stark? Ein neues Feuer wächst langsam an.
export function burning(scene: Renderer, hz: number): Blaze[] {
  const { air, W, H } = scene;
  if (air.fire <= 0)
    return [];
  return scene.things(c => c.hearths)
    .filter(h => h.when < air.fire && h.x > -24 && h.x < W + 24 && h.y > hz - 10 && h.y < H + 30)
    .map(h => ({ x: h.x, y: h.y, seed: h.seed, size: Math.min(1, (air.fire - h.when) * 8) }));
}

// Jede Flamme ist ein Schwarm aus Rechtecken, die aufsteigen, schmaler werden und abkühlen. Kein eigener Zustand.
export function blaze(scene: Renderer, list: Blaze[]) {
  const { g, t, calm } = scene;
  for (const b of list) {
    const n = Math.round(26 * b.size);
    for (let i = 0; i < n; i++) {
      const p = part((calm ? 0 : t * (0.9 + part(i * 0.37) * 0.5)) + i * 0.618 + b.seed), off = part(i * 0.41 + b.seed) - 0.5, wide = 1 - p, sway = calm ? 0 : Math.sin(t * 5 + b.seed + p * 5) * 3 * p;
      // Innen heiß und hoch, am Rand kühler und niedrig
      const size = Math.max(1, Math.round(4 * wide * b.size)), rise = p * (32 - 34 * Math.abs(off)) * b.size;
      g.fillStyle = HOT[Math.min(4, Math.floor(p * 3.6 + Math.abs(off) * 3))]!;
      g.fillRect(Math.round(b.x + off * 17 * (1 - p * 0.6) + sway - size / 2), Math.round(b.y - rise), size, size + 1);
    }
  }
}

// Feuer zwischen den Ruinen in der Ferne
export function horizonFire(scene: Renderer, hz: number) {
  const { g, air, W, t, calm } = scene;
  for (let i = 0; i < 16; i++) {
    if (part(i * 0.755) >= air.fire)
      continue;
    const x = part(i * 0.618 + 0.13) * W, y = hz - 4 - part(i * 0.37) * 10, tall = 5 + part(i * 0.91) * 5;
    for (let k = 0; k < 6; k++) {
      const p = part((calm ? 0 : t * 1.1) + k / 6 + i * 0.3);
      g.fillStyle = HOT[1 + Math.min(3, Math.floor(p * 4))]!;
      g.fillRect(Math.round(x + (part(k * 0.6 + i) - 0.5) * 6 * (1 - p)), Math.round(y - p * tall), p < 0.5 ? 2 : 1, 2);
    }
  }
}

// Funken treiben über die Straße
export function embers(scene: Renderer) {
  const { g, air, W, H, t, calm } = scene, n = calm ? 0 : Math.round(30 * Math.min(1, air.fire * 1.6));
  for (let i = 0; i < n; i++) {
    const p = part(t * (0.05 + part(i * 0.27) * 0.06) + i * 0.618), x = part(i * 0.381 + t * 0.012) * W + Math.sin(t * 1.3 + i) * 7;
    g.fillStyle = part(t * 2 + i * 0.3) < 0.5 ? '#ffb45a' : '#ff6a2a';
    g.globalAlpha = Math.sin(p * Math.PI);
    g.fillRect(Math.round(x), Math.round(H * (1 - p * 0.95)), 1 + (i % 5 === 0 ? 1 : 0), 1);
  }
  g.globalAlpha = 1;
}
