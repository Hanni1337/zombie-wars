// Kugeln und Explosionen. Wann welche Waffe feuert, steht in weapons.ts.
import { WORLD_W } from '../config/world.ts';
import { shapeOf } from '../config/course.ts';
import { SHOTS, WEAPONS } from '../config/weapons.ts';
import { hurtEnemy } from './enemies.ts';
import { ignite } from './weapons.ts';
import { blastBack } from './flight.ts';
import { bite, hurtBlock, wallAt } from './course.ts';
import type { Block } from './course.ts';
import type { Game } from './game.ts';
import type { Enemy } from './types.ts';

export function moveBullets(g: Game, dt: number) {
  // Zombies nach Höhe in Streifen einsortieren, damit nicht jede Kugel jeden Zombie prüft.
  const rows: Enemy[][] = [], row = (y: number) => Math.max(0, Math.floor(y / 24));
  for (const e of g.enemies)
    for (let r = row(e.y - e.tall); r <= row(e.y); r++)
      (rows[r] ??= []).push(e);
  g.bullets = g.bullets.filter(b => {
    const from = b.y, start = b.gone === 0 ? g.py - 5 : from;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.gone += SHOTS.bulletSpeed * dt;
    const wall = wallAt(g, b.x, start, b.y), stop = wall ? wall.y - 1 : -Infinity;
    for (let r = row(from); r >= row(b.y); r--) for (const e of rows[r] ?? []) {
      if (e.hp <= 0 || e.y < stop || Math.abs(e.x - b.x) > e.half + 1 || b.y > e.y || from < e.y - e.tall || b.hit.includes(e))
        continue;
      // Schrot verliert mit der Entfernung an Kraft.
      const k = Math.min(1, b.gone / b.reach), dmg = b.dmg + (b.far - b.dmg) * k;
      hurtEnemy(g, e, dmg, b.x, Math.max(b.y, e.y - e.tall * 0.6));
      if (b.blast > 0)
        explode(g, b.x, e.y - e.tall / 2, 12 + b.blast * 6, e, dmg * (b.strong ? 1.75 : 1));
      if (b.burn)
        ignite(e, 2, b.burn);
      if (b.pin && e.hp > 0 && e.kind !== 'boss' && e.kind !== 'crystal' && !e.past && g.rnd() < WEAPONS.nail.pin)
        e.freeze = Math.max(e.freeze ?? 0, WEAPONS.nail.pinned);
      if (b.recoil && k < 0.45 && e.kind !== 'boss' && e.kind !== 'crystal')
        e.shove = Math.max(e.shove, 190);
      if (e.kind === 'crystal' || b.pierce-- <= 0)
        return false;
      b.hit.push(e);
    }
    if (wall && shapeOf(wall.kind).vine) {
      // Durch Ranken kommt nur das Buschmesser. Kugeln reißen ein paar Blätter ab.
      g.events.push({ t: 'chip', kind: wall.kind, x: b.x, y: wall.y - 6 });
      return false;
    }
    if (wall) {
      const k = Math.min(1, b.gone / b.reach), dmg = b.dmg + (b.far - b.dmg) * k;
      hurtBlock(g, wall, dmg * bite(g, wall), b.x, wall.y - 3);
      if (b.blast > 0)
        explode(g, b.x, wall.y - 4, 12 + b.blast * 6, null, dmg * (b.strong ? 1.75 : 1));
      return false;
    }
    return b.gone < b.reach && b.y > g.horizon - 6 && b.x > 0 && b.x < WORLD_W;
  });
  g.enemies = g.enemies.filter(e => e.hp > 0);
}

// whole: voller Schaden für alle im Umkreis, sonst nur der Anteil für Splitter
export function explode(g: Game, x: number, y: number, r: number, skip: Enemy | null, amount: number, whole = false, source: Block | null = null) {
  g.events.push({ t: 'blast', x, y, r });
  if (source)
    blastBack(g, y, r);
  // Explosionen reißen auch die Umgebung auf. Fässer und Autos schlagen dabei große Löcher.
  for (const b of g.blocks) {
    const dx = Math.max(0, Math.abs(b.x - x) - b.half), dy = Math.max(0, y < b.y - b.deep ? b.y - b.deep - y : y - b.y);
    if (b !== source && b.hp > 0 && (source || !shapeOf(b.kind).vine) && Math.hypot(dx, dy) < r * 0.75)
      hurtBlock(g, b, source ? b.max * (b.half > 10 ? 0.55 : 1) : amount * (whole ? 1 : SHOTS.blastDamage), b.x, b.y - 4);
  }
  for (const e of g.enemies) {
    if (e === skip || e.hp <= 0 || (whole && e.kind === 'crystal'))
      continue;
    if (Math.hypot(e.x - x, e.y - e.tall / 2 - y) < r + e.half)
      hurtEnemy(g, e, amount * (whole ? 1 : SHOTS.blastDamage), e.x, e.y - e.tall / 2);
  }
}
