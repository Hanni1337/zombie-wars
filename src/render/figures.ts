// Zombies: Figur, Augen, Feuer, Lähmung und die Anzeige über dem Kristallzombie.
import { ZOMBIES } from '../config/zombies.ts';
import type { Enemy } from '../game/types.ts';
import type { Renderer } from './render.ts';

export function enemy(scene: Renderer, e: Enemy) {
  // Der Kristallzombie wird dauernd getroffen und blitzt nur ab und zu auf, sonst sähe man ihn nie.
  const lit = e.flash > 0.04 && (e.kind !== 'crystal' || (!scene.calm && scene.t * 4 % 1 < 0.15));
  const L = scene.spr[e.chase ? 'behind' : e.kind][e.look]!, set = lit ? L.white : L.frames, s = set[Math.floor(e.phase) % 4];
  scene.g.drawImage(s, Math.round(e.x + scene.ox - s.width / 2), Math.round(e.y) - s.height + 2);
}

export function eyes(scene: Renderer, e: Enemy) {
  if (e.chase)
    return;
  const L = scene.spr[e.kind][e.look]!, big = e.kind === 'boss', bob = Math.floor(e.phase) % 2;
  scene.g.fillStyle = L.eye;
  for (const [dx, dy] of L.eyes)
    scene.g.fillRect(Math.round(e.x + scene.ox + dx) - (big ? 1 : dx > 0 ? 1 : 0), Math.round(e.y) - dy + bob + 1, big ? 3 : 1, big ? 2 : 1);
}

// Brennende und erstarrte Zombies
export function afflicted(scene: Renderer, list: Enemy[]) {
  const { g, ox } = scene;
  for (const e of list) {
    if ((e.burn ?? 0) > 0)
      for (let i = 0; i < 4; i++) {
        const p = (scene.t * 2.6 + i * 0.27 + e.x * 0.07) % 1;
        g.fillStyle = p < 0.4 ? '#ffd58a' : p < 0.7 ? '#ff8a3a' : '#b0401f';
        g.fillRect(Math.round(e.x + ox - 5 + i * 3), Math.round(e.y - e.tall * 0.35 - p * e.tall * 0.8), 2, 3);
      }
    if ((e.freeze ?? 0) > 0) {
      g.fillStyle = '#7fd8ff';
      for (let i = 0; i < 4; i++)
        g.fillRect(Math.round(e.x + ox - 6 + ((i * 7 + Math.floor(scene.t * 20) * 5) % 12)), Math.round(e.y - 3 - ((i * 5 + Math.floor(scene.t * 20) * 3) % e.tall)), 2, 1);
    }
  }
}

// Über dem Kristallzombie: vier Lebensviertel, darunter die Zeit, bis er verschwindet
export function crystalBars(scene: Renderer, e: Enemy) {
  const { g } = scene, w = 7, X = Math.round(e.x + scene.ox) - 15, Y = Math.round(e.y) - 42, left = Math.max(0, e.stay! / ZOMBIES.crystalStay);
  g.fillStyle = '#0b0c10';
  g.fillRect(X - 1, Y - 1, 33, 8);
  for (let i = 0; i < 4; i++) {
    const part = Math.max(0, Math.min(1, e.hp / e.max * 4 - i));
    g.fillStyle = '#1b3a20';
    g.fillRect(X + i * 8, Y, w, 3);
    g.fillStyle = '#4be03c';
    g.fillRect(X + i * 8, Y, Math.ceil(part * w), 3);
  }
  g.fillStyle = left < 0.25 && Math.floor(scene.t * 6) % 2 && !scene.calm ? '#ff6a5c' : '#e8dcb0';
  g.fillRect(X, Y + 4, Math.ceil(31 * left), 2);
}

// Der Träger im gelben Anzug blinkt, damit man ihn früh sieht.
export function blink(scene: Renderer, list: Enemy[]) {
  const { g, ox } = scene;
  for (const e of list)
    if (e.kind === 'carrier' && Math.floor(e.phase * 2) % 2) {
      g.fillStyle = '#d6fff4';
      g.fillRect(Math.round(e.x + ox) - 2, Math.round(e.y) - 11 + Math.floor(e.phase) % 2, 4, 4);
    }
}
