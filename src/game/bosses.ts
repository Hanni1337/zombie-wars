// Die Bosse: wie sie auftauchen, laufen und was sie hinterlassen. Angriffsmuster gehören hierher.
import { CITY_BOSS } from './scenery.ts';
import { ROAD_L, ROAD_R, WORLD_W, CITY } from '../config/world.ts';
import { BOSSES } from '../config/bosses.ts';
import { LOOT } from '../config/loot.ts';
import { SHELTER } from '../config/shelter.ts';
import { gem } from './loot.ts';
import { clamp } from './math.ts';
import type { Game } from './game.ts';
import type { Enemy } from './types.ts';

export function spawnBoss(g: Game) {
  g.bossCount++;
  const hp = Math.round(BOSSES.bossHp * (g.bossCount > 1 ? BOSSES.bossHpWall * Math.pow(BOSSES.bossHpGrow, g.bossCount - 2) : 1));
  g.boss = {
    kind: 'boss', hp, max: hp, half: 18, tall: 44, x: WORLD_W / 2, y: g.horizon + 8,
    speed: BOSSES.bossSpeed * (1 + 0.08 * (g.bossCount - 1)), look: (g.bossCount - 1) % 3, phase: 0, flash: 0, push: 0, shove: 0, past: false,
  };
  g.enemies.push(g.boss);
  g.spawnIn = 3;
  g.events.push({ t: 'boss', n: g.bossCount });
}

// free: noch weit genug weg, um die Richtung zu ändern
export function moveBoss(g: Game, e: Enemy, free: boolean, dt: number) {
  const s = g.stretch;
  if (e.push > 0) {
    e.y = Math.max(g.horizon + 20, e.y - e.push * dt);
    e.push -= 200 * dt;
  }
  else
    e.y += e.speed * s * (e.past ? 4 : 1) * dt;
  if (free)
    e.x = clamp(e.x + clamp(g.x - e.x, -1, 1) * 15 * dt, ROAD_L + 20, ROAD_R - 20);
  if (e.y > g.h + e.tall + 6) {
    // Ausgewichen: Er kommt noch einmal aus dem Nebel, etwas schneller.
    e.y = g.horizon + 8;
    e.x = ROAD_L + 24 + g.rnd() * (ROAD_R - ROAD_L - 48);
    e.speed = Math.min(e.speed * 1.12, BOSSES.bossSpeed * BOSSES.bossRush);
    e.past = false;
    g.events.push({ t: 'boss', n: g.bossCount });
  }
}

export function bossLoot(g: Game, e: Enemy) {
  const n = g.bossCount - 1;
  for (let i = BOSSES.bossRed + BOSSES.bossRedGrow * n; i > 0; i--)
    gem(g, 'red', e.x + (g.rnd() - 0.5) * 70, e.y - g.rnd() * 34);
  for (let i = Math.round((BOSSES.bossGreen + BOSSES.bossGreenGrow * n) * (1 + SHELTER.perkLuck * g.perk('luck'))); i > 0; i--)
    gem(g, 'green', e.x + (g.rnd() - 0.5) * 50, e.y - g.rnd() * 30);
  // Was noch auf der Straße liegt, fliegt zur Belohnung ganz von selbst zu dir.
  for (const c of g.gems)
    c.fly = Math.max(c.fly, 0.001);
}

// Boss besiegt: grüne Kristalle sind sicher, gleich öffnet der Laden.
export function bossDown(g: Game, points: number) {
  g.boss = null;
  g.events.push({ t: 'bank', n: g.risk, points });
  g.safe = g.green;
  if (LOOT.bossGate)
    g.owed++;
  g.shopIn = LOOT.shopDelay;
  g.lull = 2;
  // Der letzte Boss der Ödnis: Dahinter liegt die Stadt.
  if (g.bossCount === CITY_BOSS)
    g.hurry = CITY.run;
}
