// Was die jüngeren Waffen zeigen: Türme, Krähen, Kettensäge, Fackeln, Pfützen und Schüsse.
import { parts } from '../game/evolutions.ts';
import { auraReady, poisonReach } from '../game/gifts.ts';
import { birdsOf, chainsawReach, turretsAt } from '../game/newarms.ts';
import { Pen } from './sprites.js';
import type { Game } from '../game/game.ts';
import type { Zone } from '../game/types.ts';
import type { Renderer } from './render.ts';

export const DIVE = 0.45; // Sekunden, die eine Krähe für den Sturzflug braucht

const orbit = (scene: Renderer, game: Game, i: number, n: number): [number, number] => {
  const w = scene.t * 2.4 + i / n * 6.283;
  return [game.x + Math.cos(w) * (20 + (i % 3) * 4), game.py - 24 + Math.sin(w) * 11 - (i % 2) * 5];
};

export function gear(scene: Renderer, game: Game, py: number, dt: number) {
  const { g, ox, spr } = scene, X = game.x + ox;
  if (!game.over)
    for (const a of game.arms.flatMap(parts)) {
      if (a.id === 'turret')
        for (const [x, y] of turretsAt(game, a))
          g.drawImage(spr.turret, Math.round(x + ox) - 7, Math.round(y) - 14);
      if (a.id === 'chainsaw')
        teeth(scene, X, py - 6, chainsawReach(game, a));
      if (a.id === 'crows') {
        const n = birdsOf(a), busy = scene.dives.length;
        for (let i = busy; i < n; i++) {
          const [x, y] = orbit(scene, game, i, n);
          g.drawImage(spr.crow[Math.floor(scene.t * 9 + i) % 2]!, Math.round(x + ox) - 7, Math.round(y) - 5);
        }
      }
    }
  scene.dives.forEach((d, i) => {
    const k = 1 - d.life / DIVE, u = k < 0.45 ? k / 0.45 : 1 - (k - 0.45) / 0.55, [x, y] = orbit(scene, game, i, scene.dives.length);
    g.drawImage(spr.crow[Math.floor(scene.t * 16 + i) % 2]!, Math.round(x + (d.x - x) * u + ox) - 7, Math.round(y + (d.y - y) * u) - 5);
    d.life -= dt;
  });
  scene.dives = scene.dives.filter(d => d.life > 0);
  for (const f of game.flares)
    torch(scene, f.x + ox, f.y);
  // Leuchtspur des Scharfschützen, verblasst schnell
  for (const s of scene.trails) {
    const k = s.life / 0.16, p = new Pen(g);
    p.line(s.x + ox, s.y, s.x1 + ox, s.y1, k > 0.6 ? '#fffbe8' : '#c9a86a', k > 0.6 ? 2 : 1);
    s.life -= dt;
  }
  scene.trails = scene.trails.filter(s => s.life > 0);
}

// Rolle des Streuners: Die Figur dreht sich um sich selbst und zieht Staub hinter sich her.
export function tumble(scene: Renderer, f: HTMLCanvasElement, x: number, py: number) {
  const { g, t } = scene;
  for (let i = 0; i < 9; i++) {
    g.fillStyle = i % 2 ? 'rgba(200,180,150,.5)' : 'rgba(120,105,90,.5)';
    g.fillRect(Math.round(x + Math.sin(i * 2.3 + t * 9) * 10), Math.round(py + 2 + i % 3 - (t * 30 + i * 5) % 8), 3, 2);
  }
  g.save();
  g.translate(Math.round(x), py - 10);
  // In Vierteldrehungen, damit die Pixel scharf bleiben
  g.rotate(Math.floor(t * 14) % 4 * Math.PI / 2);
  g.drawImage(f, -f.width / 2, -f.height / 2);
  g.restore();
}

// Heilige Aura: ein feiner goldener Ring, solange sie schützt. Darunter die Giftwolke.
export function auras(scene: Renderer, game: Game, py: number) {
  const { g, ox, t } = scene, x = game.x + ox, y = py - 7, foul = poisonReach(game);
  if (game.over || game.flight) return;
  if (foul)
    for (let i = 0; i < 26; i++) {
      const w = i * 2.4 + t * (0.5 + (i % 3) * 0.2), k = 0.45 + 0.55 * ((i * 0.618 + t * 0.12) % 1), p = (t * 0.8 + i * 0.37) % 1;
      g.fillStyle = `rgba(${i % 2 ? '127,174,46' : '77,122,34'},${0.6 * (1 - p)})`;
      const s = 3 + i % 4;
      g.fillRect(Math.round(x + Math.cos(w) * foul * k - s / 2), Math.round(y + Math.sin(w) * foul * k * 0.8 - p * 6), s, s);
    }
  if (auraReady(game))
    for (let i = 0; i < 16; i++) {
      const w = i / 16 * 6.283 + t * 0.9;
      g.fillStyle = i % 4 === Math.floor(t * 4) % 4 ? '#fffbe8' : 'rgba(255,213,138,.75)';
      g.fillRect(Math.round(x + Math.cos(w) * 15), Math.round(y - 3 + Math.sin(w) * 15), 1 + i % 2, 1 + i % 2);
    }
}

// Lichtring beim Auslösen, beim Segen über das ganze Bild. Dazu das Geschütz der Mechanikerin.
export function blessing(scene: Renderer, game: Game, py: number, dt: number) {
  const { g, ox, spr } = scene, c = scene.cast, spot = game.special.spot;
  if (spot) {
    const x = Math.round(spot[0] + ox), y = Math.round(spot[1]);
    g.fillStyle = 'rgba(8,10,12,.5)';
    g.fillRect(x - 11, y, 22, 3);
    g.drawImage(spr.turret, x - 11, y - 20, 23, 23);
  }
  if (c.life <= 0) return;
  c.life -= dt;
  const k = 1 - Math.max(0, c.life) / 0.7, wide = c.who === 'nun' ? 260 : 46, r = 8 + k * wide, n = c.who === 'nun' ? 64 : 24;
  g.fillStyle = c.who === 'nun' ? (k < 0.4 ? '#fffbe8' : '#ffd58a') : c.who === 'berserker' ? '#ff6a5c' : '#ffe2a0';
  for (let i = 0; i < n; i++) {
    const w = i / n * 6.283 + k;
    if (k < 0.9 || i % 2) g.fillRect(Math.round(game.x + ox + Math.cos(w) * r) - 1, Math.round(py - 10 + Math.sin(w) * r * 0.85) - 1, 3, 3);
  }
}

// Kreisendes Sägeblatt um die Figur
function teeth(scene: Renderer, x: number, y: number, r: number) {
  const { g } = scene, n = 18;
  for (let i = 0; i < n; i++) {
    const w = scene.t * 13 + i / n * 6.283, tail = (i % 6) / 6;
    g.fillStyle = i % 6 === 0 ? '#fffbe8' : i % 6 < 3 ? '#c9d0d2' : '#7e868b';
    const s = i % 6 < 2 ? 3 : 2;
    g.fillRect(Math.round(x + Math.cos(w) * r * (1 - tail * 0.04)) - 1, Math.round(y + Math.sin(w) * r * 0.9) - 1, s, s);
  }
}

function torch(scene: Renderer, x: number, y: number) {
  const { g, t } = scene;
  g.fillStyle = '#5a2020';
  g.fillRect(Math.round(x) - 1, Math.round(y) - 6, 2, 6);
  for (let i = 0; i < 16; i++) {
    const p = (t * 2.2 + i * 0.31) % 1, w = i * 2.4 + t;
    g.fillStyle = p < 0.3 ? '#fff4d2' : p < 0.6 ? '#ff6a5c' : '#b3202b';
    g.fillRect(Math.round(x + Math.cos(w) * p * 9) - 1, Math.round(y - 7 - p * 14 + Math.sin(w) * 3), p < 0.4 ? 3 : 2, p < 0.4 ? 3 : 2);
  }
}

// Säure und Weihwasser auf dem Boden
export function puddle(scene: Renderer, z: Zone) {
  const { g, ox, t } = scene, k = Math.min(1, z.life * 1.5), p = new Pen(g), x = z.x + ox;
  const [rim, body, light] = z.kind === 'acid' ? ['#3a5a16', '#7fae2e', '#d6ff6a'] : ['#1d4a78', '#5aa9e6', '#f2fbff'];
  g.globalAlpha = 0.8 * k;
  p.e(x, z.y, z.w / 2, z.h / 2, rim).e(x, z.y, z.w / 2 - 2, z.h / 2 - 2, body);
  g.globalAlpha = k;
  for (let i = 0; i < z.w / 4; i++) {
    const u = (i * 0.618) % 1, v = (i * 0.377 + 0.2) % 1, b = (t * 1.4 + i * 0.37) % 1, X = (u - 0.5) * z.w * 0.75, Y = (v - 0.5) * z.h * 0.7;
    g.fillStyle = light;
    g.fillRect(Math.round(x + X), Math.round(z.y + Y - b * (z.kind === 'holy' ? 10 : 4)), b < 0.5 ? 2 : 1, b < 0.5 ? 2 : 1);
  }
  g.globalAlpha = 1;
}

// Flaschen, Säure und Fackeln im Flug
export function airborne(scene: Renderer, kind: string, x: number, y: number) {
  const { g, spr } = scene;
  if (kind === 'flask')
    g.drawImage(spr.flask, x - 3, y - 4);
  else {
    const [a, b] = kind === 'acid' ? ['#7fae2e', '#d6ff6a'] : ['#ff4a3a', '#fff4d2'];
    g.fillStyle = a!;
    g.fillRect(x - 2, y - 2, 5, 5);
    g.fillStyle = b!;
    g.fillRect(x - 1, y - 1, 2, 2);
  }
}

export function gearLights(scene: Renderer, game: Game, add: (s: HTMLCanvasElement, x: number, y: number, a: number) => void) {
  if (scene.cast.life > 0)
    add(scene.cast.who === 'nun' ? scene.beacon : scene.lamp, game.x + scene.ox, game.py - 14, scene.cast.life);
  if (game.special.spot)
    add(scene.spark, game.special.spot[0] + scene.ox, game.special.spot[1] - 18, 0.8);
  // Die Fackel leuchtet die ganze Straße um sich herum aus.
  for (const f of game.flares) {
    add(scene.beacon, f.x + scene.ox, f.y - 8, Math.min(1, f.life) * (scene.calm ? 0.9 : 0.85 + Math.sin(scene.t * 19) * 0.1));
    add(scene.beacon, f.x + scene.ox, f.y - 8, Math.min(1, f.life) * 0.5);
  }
  for (const a of game.arms.flatMap(parts))
    if (a.id === 'turret' && !game.over)
      for (const [x, y] of turretsAt(game, a)) add(scene.sparkRed, x + scene.ox, y - 8, 0.5);
}
