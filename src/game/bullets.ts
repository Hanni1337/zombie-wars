// Kugeln und Explosionen. Wann welche Waffe feuert, steht in weapons.ts.
import { WORLD_W } from '../config/world.ts';
import { SHOTS } from '../config/weapons.ts';
import { hurtEnemy } from './enemies.ts';
import { ignite } from './weapons.ts';
import type { Game } from './game.ts';
import type { Enemy } from './types.ts';

export function moveBullets(g: Game, dt: number) {
  // Zombies nach Höhe in Streifen einsortieren, damit nicht jede Kugel jeden Zombie prüft.
  const rows: Enemy[][] = [], row = (y: number) => Math.max(0, Math.floor(y / 24));
  for (const e of g.enemies)
    for (let r = row(e.y - e.tall); r <= row(e.y); r++)
      (rows[r] ??= []).push(e);
  g.bullets = g.bullets.filter(b => {
    const from = b.y;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.gone += SHOTS.bulletSpeed * dt;
    for (let r = row(from); r >= row(b.y); r--) for (const e of rows[r] ?? []) {
      if (e.hp <= 0 || Math.abs(e.x - b.x) > e.half + 1 || b.y > e.y || from < e.y - e.tall || b.hit.includes(e))
        continue;
      // Schrot verliert mit der Entfernung an Kraft.
      const k = Math.min(1, b.gone / b.reach), dmg = b.dmg + (b.far - b.dmg) * k;
      hurtEnemy(g, e, dmg, b.x, Math.max(b.y, e.y - e.tall * 0.6));
      if (b.blast > 0)
        explode(g, b.x, e.y - e.tall / 2, 12 + b.blast * 6, e, dmg * (b.strong ? 1.75 : 1));
      if (b.burn)
        ignite(e, 2, b.burn);
      if (b.recoil && k < 0.45 && e.kind !== 'boss' && e.kind !== 'crystal')
        e.shove = Math.max(e.shove, 190);
      if (e.kind === 'crystal' || b.pierce-- <= 0)
        return false;
      b.hit.push(e);
    }
    return b.gone < b.reach && b.y > g.horizon - 6 && b.x > 0 && b.x < WORLD_W;
  });
  g.enemies = g.enemies.filter(e => e.hp > 0);
}

// whole: voller Schaden für alle im Umkreis, sonst nur der Anteil für Splitter
export function explode(g: Game, x: number, y: number, r: number, skip: Enemy | null, amount: number, whole = false) {
  g.events.push({ t: 'blast', x, y, r });
  for (const e of g.enemies) {
    if (e === skip || e.hp <= 0 || (whole && e.kind === 'crystal'))
      continue;
    if (Math.hypot(e.x - x, e.y - e.tall / 2 - y) < r + e.half)
      hurtEnemy(g, e, amount * (whole ? 1 : SHOTS.blastDamage), e.x, e.y - e.tall / 2);
  }
}
