// Beute auf der Straße: Kristalle und Kisten mit Power-ups.
import { DROPS } from '../config/coins.ts';
import { bounds } from './course.ts';
import { BOUNTY, EPIC, LOOT } from '../config/loot.ts';
import { SHELTER } from '../config/shelter.ts';
import { clamp } from './math.ts';
import { available, draw, take } from './shop.ts';
import type { Game } from './game.ts';
import type { Enemy, GemKind } from './types.ts';

// ---- Kisten: Ein Träger lässt eine fallen, sie bleibt auf der Straße liegen ----
export function drop(g: Game, x: number, y: number) {
  // Dieselben Chancen wie im Laden, aber höchstens Rare. Das Besondere gibt es nur beim Händler.
  const all = available(g), fresh = all.filter(w => w.id !== g.lastId), ware = draw(g, fresh.length ? fresh : all, EPIC - 1) ?? BOUNTY, id = ware.key;
  g.lastId = ware.id;
  const [l, r] = bounds(g, y);
  g.items.push({ id, x: clamp(x, l + 12, r - 12), y: Math.max(y, g.horizon + 12), age: 0 });
  g.events.push({ t: 'drop', x, y });
}

export function moveItems(g: Game, dt: number) {
  const py = g.py;
  g.items = g.items.filter(p => {
    p.age += dt;
    p.y += g.road * dt; // liegt still auf dem Asphalt und wandert mit ihm
    const dx = g.x - p.x, near = p.y > py - 30 && p.y < py + 12;
    if (near && Math.abs(dx) < LOOT.magnet)
      p.x += clamp(dx, -90 * dt, 90 * dt);
    if (near && p.y > py - 16 && Math.abs(g.x - p.x) < LOOT.grab) {
      take(g, p.id);
      g.events.push({ t: 'pickup', id: p.id, x: p.x, y: p.y });
      return false;
    }
    return p.y < g.h + 14;
  });
}

// ---- Rote Kristalle gelten für diese Runde, Münzen nimmt man mit nach Hause ----
export function loot(g: Game, e: Enemy) {
  if (e.kind === 'boss' || e.kind === 'crystal')
    return; // Bosse zahlen in bosses.ts, der Kristallzombie hat schon Viertel für Viertel gezahlt
  const n = LOOT.gemRed[e.kind];
  for (let i = n < 1 ? Number(g.rnd() < n) : n; i > 0; i--)
    gem(g, 'red', e.x, e.y);
  if (e.kind === 'elite')
    for (let i = DROPS.blood; i > 0; i--)
      gem(g, 'blood', e.x, e.y);
}

export function gem(g: Game, kind: GemKind, x: number, y: number) {
  if (kind === 'red' && g.gems.length >= LOOT.gemMax) {
    const last = g.gems.findLast(c => c.kind === 'red' && !c.fly);
    if (last) {
      last.n++;
      return;
    }
  }
  const [l, r] = bounds(g, y);
  g.gems.push({ kind, n: 1, x: clamp(x + (g.rnd() - 0.5) * 8, l + 4, r - 4), y: Math.max(y - g.rnd() * 5, g.horizon + 6), age: g.rnd(), fly: 0 });
}

export function moveGems(g: Game, dt: number) {
  const tx = g.x, ty = g.py - 9, reach = LOOT.gemPull * (1 + SHELTER.magnet * g.perk('magnet'));
  g.gems = g.gems.filter(c => {
    c.age += dt;
    const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
    if (!c.fly) {
      c.y += g.road * dt;
      if (d < reach)
        c.fly = 0.001;
      return c.y < g.h + 8;
    }
    // Fliegt immer schneller auf die Figur zu und kommt so sicher an.
    c.fly += dt;
    const way = (90 + 620 * c.fly) * dt;
    if (d <= way + 5) {
      if (c.kind === 'red') {
        g.red += c.n;
        g.xp += c.n * (1 + SHELTER.xp * g.perk('xp'));
      }
      else {
        g.bag[c.kind] += c.n;
        // Zwischen dem Tod des Bosses und dem Laden ist alles gleich sicher.
        if (g.shopIn >= 0)
          g.safe[c.kind] += c.n;
      }
      g.events.push({ t: 'gem', kind: c.kind, n: c.n, x: tx, y: ty });
      return false;
    }
    c.x += dx / d * way;
    c.y += dy / d * way;
    return true;
  });
}
