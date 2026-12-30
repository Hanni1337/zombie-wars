// Was durch die Luft fliegt oder liegen bleibt: Blut, Flammen, Waffen und Punkte.
import { WEAPONS } from '../config/weapons.ts';
import { dronesAt, reachOf } from '../game/weapons.ts';
import { parts } from '../game/evolutions.ts';
import { airborne } from './gear.ts';
import { Pen } from './sprites.js';
import type { Game } from '../game/game.ts';
import type { EnemyKind, Zone } from '../game/types.ts';
import type { Renderer } from './render.ts';

export const SLASH = 0.17; // so lange ist ein Axthieb zu sehen
const REDS = ['#a5131f', '#7d0f18', '#c2202b', '#5c0a12'];
// 3x5-Ziffern, jede Zeile als 3-Bit-Zahl
const FONT: Record<string, number[]> = { '0': [7, 5, 5, 5, 7], '1': [2, 6, 2, 2, 7], '2': [7, 1, 7, 4, 7], '3': [7, 1, 7, 1, 7], '4': [5, 5, 7, 1, 1], '5': [7, 4, 7, 1, 7], '6': [7, 4, 7, 5, 7], '7': [7, 1, 1, 2, 2], '8': [7, 5, 7, 5, 7], '9': [7, 5, 7, 1, 7], '+': [0, 2, 7, 2, 0] };

export function splash(scene: Renderer, x: number, y: number, n: number, v: number) {
  if (scene.bits.length > 420)
    return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, s = Math.random() * v;
    scene.bits.push({ x, y: y + 12, z: 12, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.6, vz: 20 + Math.random() * 70, life: 1, col: REDS[Math.floor(Math.random() * 4)]!, size: Math.random() < 0.3 ? 2 : 1 });
  }
}

// Flasche zerbricht oder Säure klatscht auf: Tropfen statt Blut
export function splashDown(scene: Renderer, x: number, y: number, kind: 'flask' | 'acid' | 'flare') {
  const cols = { flask: ['#5aa9e6', '#e4f6ff', '#fff4d2'], acid: ['#7fae2e', '#d6ff6a'], flare: ['#ff6a5c', '#fff4d2'] }[kind];
  for (let i = 0; i < 12 && scene.bits.length < 600; i++) {
    const a = Math.random() * 6.283, s = 20 + Math.random() * 50;
    scene.bits.push({ x, y: y + 2, z: 2, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.6, vz: 30 + Math.random() * 60, life: 1, col: cols[i % cols.length]!, size: 1 + i % 2, dry: true });
  }
}

export function pool(scene: Renderer, x: number, y: number, r: number, kind: EnemyKind) {
  const X = x + scene.ox, R = Math.random, blobs = Array.from({ length: 7 }, (): [number, number, number] => [(R() - 0.5) * r * 1.9, (R() - 0.5) * r * 0.9, r * (0.2 + R() * 0.35)]);
  const bones = Array.from({ length: kind === 'boss' ? 14 : kind === 'elite' || kind === 'treasure' ? 8 : 4 }, (): [number, number, boolean] => [(R() - 0.5) * r * 1.6, (R() - 0.5) * r * 0.8, R() < 0.5]);
  scene.stain(y, (p: Pen, d: number) => {
    p.e(X, y + d, r, r * 0.5, '#5a0d14');
    for (const [bx, by, br] of blobs)
      p.e(X + bx, y + d + by, br, br * 0.7, '#6d1018');
    p.e(X - r * 0.2, y + d - 1, r * 0.55, r * 0.25, '#8e1a22');
    for (const [bx, by, w] of bones)
      p.r(X + bx, y + d + by, w ? 3 : 1, w ? 1 : 2, kind === 'runner' ? '#c9b3a5' : '#a9a38c');
  });
}

export function moveBits(scene: Renderer, dt: number, scroll: number) {
  for (const b of scene.bits) {
    b.x += b.vx * dt;
    b.y += b.vy * dt + scroll;
    b.z += b.vz * dt;
    b.vz -= 260 * dt;
    if (b.z <= 0) {
      b.life = 0;
      const X = b.x + scene.ox, r = Math.random();
      if (b.dry && r < 0.6)
        continue;
      scene.stain(b.y, (p: Pen, d: number) => { p.r(X, b.y + d, b.size + (r < 0.4 ? 1 : 0), b.size, b.dry ? b.col : r < 0.5 ? '#6d1018' : '#5a0d14'); });
    }
  }
  scene.bits = scene.bits.filter(b => b.life > 0);
}

export function bits(scene: Renderer) {
  const { g, ox } = scene;
  for (const b of scene.bits) {
    g.fillStyle = b.col;
    g.fillRect(Math.round(b.x + ox), Math.round(b.y - b.z), b.size, b.size);
  }
}

// Eine Handvoll Flammenpixel, ohne eigenen Zustand
export function flames(scene: Renderer, z: Zone) {
  const { g, ox } = scene, n = Math.round(z.w * 0.8 * Math.min(1, z.life));
  const burnt = new Pen(g);
  burnt.e(z.x + ox, z.y, z.w / 2 + 2, z.h / 2, 'rgba(12,8,8,.45)').e(z.x + ox + 1, z.y + 1, z.w / 2 - 4, z.h / 2 - 4, 'rgba(70,20,8,.5)');
  for (let i = 0; i < n; i++) {
    const v = (i * 0.377 + 0.1) % 1, u = 0.5 + (((i * 0.618) % 1) - 0.5) * Math.sqrt(1 - (v * 2 - 1) ** 2), p = (scene.t * 1.9 + i * 0.29) % 1;
    g.fillStyle = p < 0.35 ? '#ffd58a' : p < 0.65 ? '#ff8a3a' : '#b0401f';
    g.fillRect(Math.round(z.x + ox - z.w / 2 + u * (z.w - 2)), Math.round(z.y - z.h / 2 + v * z.h - p * 9), p < 0.5 ? 3 : 2, 3);
  }
}

// Alles, was die Waffen in die Luft bringen
export function arsenal(scene: Renderer, game: Game, py: number, dt: number) {
  const { g, ox, spr } = scene, X = game.x + ox;
  if (!game.over)
    for (const a of game.arms.flatMap(parts)) {
      if (a.id === 'flame') {
        const reach = reachOf(game, 'flame');
        // Von hinten nach vorn: dunkler Rauch, rote Zungen, heller Kern
        const blobs = Array.from({ length: 80 }, (_, i): [number, number] => { const k = scene.t * 2.6 + i * 0.618; const r = Math.floor(k); return [k % 1, Math.sin(i * 12.9 + r * 4.1) * Math.abs(Math.sin(i * 7.7 + r * 2.3))]; }).sort((a, b) => b[0] - a[0]);
        for (const [p, side] of blobs) {
          const d = 18 + p * (reach - 14), s = p < 0.75 ? 3 + p * 4 : 6 - (p - 0.75) * 14, hot = p + Math.abs(side) * 0.18;
          g.fillStyle = hot < 0.24 ? '#fff0c4' : hot < 0.5 ? '#ffb040' : hot < 0.82 ? '#e8601f' : '#8f2a12';
          g.fillRect(Math.round(X + side * d * WEAPONS.flame.wide - s / 2), Math.round(py - d - s / 2), Math.round(s), Math.round(s));
        }
      }
      if (a.id === 'drone')
        for (const [x, y] of dronesAt(game, a))
          g.drawImage(spr.drone[Math.floor(scene.t * 20) % 2]!, Math.round(x + ox) - 8, Math.round(y) - 5);
    }
  for (const s of game.shots) {
    if (s.kind === 'saw') {
      g.drawImage(spr.saw[Math.floor(scene.t * 24) % 2]!, Math.round(s.x + ox) - 9, Math.round(s.y) - 9);
      continue;
    }
    const k = Math.min(1, s.t / s.dur), up = Math.sin(k * Math.PI) * 34 * s.dur;
    g.fillStyle = 'rgba(8,10,12,.5)';
    g.fillRect(Math.round(s.x + ox) - 2, Math.round(s.y) - 1, 5, 2);
    if (s.kind === 'grenade')
      g.drawImage(spr.shell, Math.round(s.x + ox) - 3, Math.round(s.y - 6 - up));
    else
      airborne(scene, s.kind, Math.round(s.x + ox), Math.round(s.y - 6 - up));
  }
  // Axthieb: heller Bogen, der hinter der Schneide verblasst
  for (const s of scene.slashes) {
    const k = 1 - s.life / SLASH, from = s.spin ? 0 : -1.35, wide = s.spin ? 6.283 : 2.7, steps = s.spin ? 60 : 34, head = Math.min(1, k * 1.5);
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      if (u > head)
        break;
      const age = head - u, a = (from + wide * u) * s.side, sx = Math.sin(a) * s.half, sy = Math.cos(a) * s.reach * 0.95;
      if (age > 0.75 || (s.spin && sy < -16))
        continue;
      for (const [r, w] of [[1, 3], [0.88, 3], [0.74, 2]] as const) {
        g.fillStyle = age < 0.12 ? '#fffbe8' : r === 1 ? (age < 0.4 ? '#e2e8e6' : '#7e868b') : age < 0.3 ? '#a3abad' : '#59626a';
        if (r === 1 || (i + (r < 0.8 ? 1 : 0)) % 2 === 0)
          g.fillRect(Math.round(X + sx * r) - 1, Math.round(py - 8 - sy * r) - 1, w, w);
      }
    }
    s.life -= dt;
  }
  scene.slashes = scene.slashes.filter(s => s.life > 0);
  for (const b of scene.bolts) {
    for (let i = 1; i < b.pts.length; i++) {
      const [x0, y0] = b.pts[i - 1]!, [x1, y1] = b.pts[i]!, n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (b.zig ? 7 : 3)));
      let px = x0, py0 = y0;
      for (let j = 1; j <= n; j++) {
        const z = j < n && b.zig ? (Math.random() - 0.5) * 2 * b.zig : 0, x = x0 + (x1 - x0) * j / n + z, y = y0 + (y1 - y0) * j / n + z;
        new Pen(g).line(px + ox, py0, x + ox, y, b.cols[0], b.zig ? 2 : 1).line(px + ox, py0, x + ox, y, b.cols[1], 1);
        px = x;
        py0 = y;
      }
    }
    b.life -= dt;
  }
  scene.bolts = scene.bolts.filter(b => b.life > 0);
}

export function number(scene: Renderer, text: string, x: number, y: number, col: string) {
  const X = Math.round(x - text.length * 2), Y = Math.round(y);
  for (const [c, ox, oy] of [['#0b0c10', 1, 1], [col, 0, 0]] as const) {
    scene.g.fillStyle = c;
    [...text].forEach((ch, i) => FONT[ch]?.forEach((row, r) => { for (let b = 0; b < 3; b++)
      if (row & (4 >> b))
        scene.g.fillRect(X + i * 4 + b + ox, Y + r + oy, 1, 1); }));
  }
}

export function bullets(scene: Renderer, game: Game) {
  const { g, ox } = scene;
  for (const b of game.bullets) {
    if (b.gun === 'shotgun') {
      g.fillStyle = b.burn ? '#ff8a3a' : '#e8c884';
      g.fillRect(Math.round(b.x + ox), Math.round(b.y), 2, 2);
      g.fillStyle = b.burn ? '#c2481f' : '#8a6428';
      g.fillRect(Math.round(b.x + ox - b.vx / 90), Math.round(b.y - b.vy / 90), 1, 1);
      continue;
    }
    const X = Math.round(b.x + ox), Y = Math.round(b.y), lean = b.vx / 110;
    if (b.gun === 'nail' || b.gun === 'turret') {
      g.fillStyle = b.gun === 'nail' ? '#7e8b8c' : '#c2601f';
      g.fillRect(X - Math.round(b.vx / 90), Y + Math.round(-b.vy / 110), 1, 3);
      g.fillStyle = b.gun === 'nail' ? '#f2f7f6' : '#ffd58a';
      g.fillRect(X, Y, b.gun === 'nail' ? 1 : 2, b.gun === 'nail' ? 5 : 2);
      continue;
    }
    g.fillStyle = '#c98a3c';
    g.fillRect(X - Math.round(lean), Y + 5, 1, 4);
    g.fillStyle = '#ffe9b0';
    g.fillRect(X, Y, 2, 5);
  }
}

// Mündungsfeuer
export function muzzleFlash(scene: Renderer, game: Game, py: number) {
  const { g, ox } = scene;
  const X = Math.round(game.x + ox) + 2, Y = py - 27;
  g.fillStyle = '#ffd58a';
  g.fillRect(X - 2, Y - 1, 6, 3);
  g.fillRect(X, Y - 5, 2, 6);
  g.fillStyle = '#fffbe8';
  g.fillRect(X, Y - 2, 2, 4);
  if (game.character.weapon === 'shotgun') {
    g.fillStyle = '#ff9a4a';
    g.fillRect(X - 5, Y - 6, 3, 3);
    g.fillRect(X + 5, Y - 6, 3, 3);
    g.fillRect(X, Y - 10, 2, 4);
  }
}

// Druckwellen von Explosionen und Aufleuchten beim Einsammeln
export function rings(scene: Renderer, dt: number) {
  const { g, ox } = scene;
  for (const r of scene.rings) {
    const k = 1 - r.life / 0.22, n = 18, rad = r.r * (0.4 + k * 0.6);
    g.fillStyle = r.tint ? r.tint[k < 0.5 ? 0 : 1] : k < 0.35 ? '#fff0c4' : k < 0.7 ? '#ff9a4a' : '#b0401f';
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283 + k;
      g.fillRect(Math.round(r.x + ox + Math.cos(a) * rad) - 1, Math.round(r.y + Math.sin(a) * rad * 0.8) - 1, 3, 3);
    }
    r.life -= dt;
  }
  scene.rings = scene.rings.filter(r => r.life > 0);
}
