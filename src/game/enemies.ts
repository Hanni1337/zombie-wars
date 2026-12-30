// Zombies: laufen, beißen, getroffen werden.
import { WORLD_W } from '../config/world.ts';
import { bounds, obstruct } from './course.ts';
import { PLAYER } from '../config/player.ts';
import { SHELTER } from '../config/shelter.ts';
import { WEAPONS } from '../config/weapons.ts';
import { ZOMBIES } from '../config/zombies.ts';
import { bossDown, bossLoot, moveBoss } from './bosses.ts';
import { clamp } from './math.ts';
import { moveCrystal, crystalPay } from './crystal.ts';
import { bite } from './life.ts';
import { drop, loot } from './loot.ts';
import { afterKill, critical } from './gifts.ts';
import { lured } from './newarms.ts';
import { chargeUp } from './special.ts';
import { spreadFire } from './weapons.ts';
import type { Game } from './game.ts';
import type { Enemy } from './types.ts';

// Treffer gibt es nur von vorn: in dem Moment, in dem ein Zombie auf Höhe der
// Figur ankommt und ihr im Weg steht. Wer daneben ankommt, läuft unten aus
// dem Bild und kann nichts mehr anrichten, auch nicht von der Seite.
export function moveEnemies(g: Game, dt: number) {
  const py = g.py, s = g.stretch, front = py - 6;
  for (const e of g.enemies) {
    e.flash = Math.max(0, e.flash - dt);
    if (e.kind === 'crystal') {
      e.phase += dt * 2.6;
      moveCrystal(g, e, dt);
      continue;
    }
    if ((e.freeze ?? 0) > 0)
      continue;
    e.phase += dt * e.speed * (e.kind === 'boss' ? 0.28 : 0.16);
    const dx = g.x - e.x, gap = py - e.y, before = e.y, [l, r] = bounds(g, e.y);
    e.l = l;
    e.r = r;
    const free = !e.past && gap > ZOMBIES.dodge * s; // noch weit genug weg, um die Richtung zu ändern
    if (e.kind === 'boss') {
      moveBoss(g, e, free, dt);
    }
    else {
      // Die Elite lässt sich von Treffern kaum aufhalten.
      const heavy = e.kind === 'elite', slow = e.push > 0 ? heavy ? 0.65 : 0.25 : 1;
      e.push = Math.max(0, e.push - 160 * dt);
      const bait = lured(g, e), wade = (e.slow ?? 0) > 0 ? WEAPONS.acid.slow : 1;
      if (bait)
        e.x += clamp((bait.x - e.x) * 2, -50, 50) * dt;
      // An der Fackel bleiben sie stehen und drängeln sich.
      if (!bait || e.y < bait.y - 8 || e.shove > 0)
        e.y += (e.speed * s * slow * wade - e.shove * (heavy ? 0.5 : 1)) * dt;
      e.shove = Math.max(0, e.shove - 420 * dt);
      if (free && !bait) {
        // In mittlerer Entfernung zieht die Horde langsam in deine Richtung.
        const pull = clamp(1.6 - gap / (110 * s), 0, 1);
        e.x += clamp(dx / 8, -1, 1) * e.speed * ZOMBIES.pull * pull * dt;
        if (e.kind === 'runner')
          e.x += Math.cos(e.phase * 0.42) * 40 * dt;
        // Um den Kristallzombie laufen die anderen herum.
        const c = g.crystal;
        if (c && Math.abs(e.y - c.y) < 14 && Math.abs(e.x - c.x) < 17)
          e.x += (c.x < WORLD_W / 2 ? 1 : -1) * 70 * dt;
      }
      e.x = clamp(e.x, l + 6, r - 6);
    }
    if (!e.past)
      obstruct(g, e, l, r, dt);
    if (!e.past && before < front && e.y >= front) {
      if (g.invuln <= 0 && Math.abs(e.x - g.x) < e.half + PLAYER.body) {
        bite(g, e);
        if (g.over)
          return;
      }
      else
        e.past = true;
    }
  }
  // Nicht ineinander laufen. Nach Höhe sortiert reicht der Blick auf die Nachbarn.
  const list = g.enemies.sort((a, b) => a.y - b.y);
  for (let i = 0; i < list.length; i++) {
    const a = list[i]!;
    if (a.kind === 'boss' || a.kind === 'crystal' || a.past)
      continue;
    for (let j = i + 1; j < list.length && list[j]!.y - a.y <= 9; j++) {
      const b = list[j]!;
      if (b.kind === 'boss' || b.kind === 'crystal' || b.past)
        continue;
      const d = b.x - a.x, min = 11;
      if (Math.abs(d) < min) {
        // Kurz vor der Figur schiebt keiner mehr den anderen zur Seite.
        if (g.py - b.y < ZOMBIES.dodge * s * 0.6)
          continue;
        const p = (min - Math.abs(d)) * 4 * dt * (d < 0 ? -1 : 1);
        a.x = clamp(a.x - p, a.l! + 6, a.r! - 6);
        b.x = clamp(b.x + p, b.l! + 6, b.r! - 6);
      }
    }
  }
  g.enemies = list.filter(e => e.hp > 0 && e.y < g.h + 26 + (e.kind === 'boss' ? 40 : 0));
}

// quiet: Feuer schadet ohne Rückstoß, Blitzen und Trefferton
export function hurtEnemy(g: Game, e: Enemy, amount: number, x: number, y: number, quiet = false) {
  if (e.hp <= 0)
    return;
  const crit = !quiet && critical(g);
  e.hp -= amount * (crit ? SHELTER.critTimes : 1) * ((e.melt ?? 0) > 0 ? 1 + WEAPONS.acid.melt : 1);
  if (!quiet) {
    e.flash = 0.09;
    if (e.kind !== 'boss')
      e.push = Math.max(e.push, 26);
    g.events.push({ t: 'hit', x, y, boss: e.kind === 'boss' });
  }
  if (e.kind === 'crystal')
    crystalPay(g, e);
  if (e.hp > 0)
    return;
  if (crit && e.kind !== 'boss' && e.kind !== 'crystal')
    g.events.push({ t: 'burst', x: e.x, y: e.y, kind: e.kind });
  const points = ZOMBIES.points[e.kind] * (e.kind === 'boss' ? g.bossCount : 1);
  g.score += points;
  g.kills++;
  chargeUp(g);
  g.events.push({ t: 'kill', x: e.x, y: e.y, kind: e.kind, look: e.look, points });
  if (e.kind === 'boss')
    bossLoot(g, e);
  else
    loot(g, e);
  if (e.burn && e.wild)
    spreadFire(g, e);
  if (e.kind === 'carrier')
    drop(g, e.x, e.y);
  if (e === g.crystal)
    g.crystal = null;
  if (e === g.boss)
    bossDown(g, points);
  afterKill(g, e);
}
