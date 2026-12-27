// Der Kristallzombie: steht still am Straßenrand und zahlt grüne Kristalle, solange man auf ihn hält.
import { WORLD_W, ROAD_L, ROAD_R } from '../config/world.ts';
import { ZOMBIES } from '../config/zombies.ts';
import { SHELTER } from '../config/shelter.ts';
import { toughness } from './waves.ts';
import { gem } from './loot.ts';
import { focusOf } from './weapons.ts';
import type { Game } from './game.ts';
import type { Enemy } from './types.ts';

// Kristallzombie: Er steht auf der Seite, auf der die Figur gerade nicht ist.
// Hinter ihm bleibt die Horde heil, denn er schluckt jede Kugel.
export function spawnCrystal(g: Game) {
  g.crystalCount++;
  const hp = Math.round(Math.max(ZOMBIES.crystalHp * ZOMBIES.walkerHp * toughness(g), ZOMBIES.crystalFire * focusOf(g)));
  g.crystal = {
    kind: 'crystal', hp, max: hp, half: 10, tall: 28, x: g.x > WORLD_W / 2 ? ROAD_L + 16 : ROAD_R - 16, y: g.horizon + 2,
    speed: 14, look: 0, phase: 0, flash: 0, push: 0, shove: 0, past: false, here: false, stay: ZOMBIES.crystalStay,
  };
  g.enemies.push(g.crystal);
  g.events.push({ t: 'crystal', n: g.crystalCount });
}

export function crystalY(g: Game) {
  return g.horizon + (g.py - g.horizon) * ZOMBIES.crystalSpot;
}

export function moveCrystal(g: Game, e: Enemy, dt: number) {
  const s = g.stretch;
  if (!e.here) {
    e.y = Math.min(crystalY(g), e.y + 130 * s * dt);
    e.here = e.y >= crystalY(g);
    return;
  }
  e.stay! -= dt;
  if (e.stay! > 0)
    return;
  e.y -= 90 * s * dt;
  if (e.y < g.horizon) {
    e.hp = 0; // weg, ohne Beute
    g.crystal = null;
  }
}

// Jedes verlorene Viertel zahlt aus, das letzte am meisten. look zeigt, wie viele schon weg sind.
export function crystalPay(g: Game, e: Enemy) {
  while (e.look < 4 && e.hp <= e.max * (1 - (e.look + 1) / 4)) {
    const n = Math.round(ZOMBIES.crystalGreen[e.look]! * (1 + ZOMBIES.crystalGreenGrow * (g.crystalCount - 1)) * (1 + SHELTER.perkLuck * g.perk('luck')));
    for (let i = 0; i < n; i++)
      gem(g, 'green', e.x + (g.rnd() - 0.5) * 14, e.y + 3 - g.rnd() * 6);
    e.look++;
    g.events.push({ t: 'shard', x: e.x, y: e.y, n, last: e.look === 4 });
  }
  e.look = Math.min(3, e.look);
}
