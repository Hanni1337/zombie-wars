// Regie einer Runde: Wellen, Horden und wann Boss, Laden und Kristallzombie dran sind.
import { ROAD_L, ROAD_R } from '../config/world.ts';
import { FLIGHT } from '../config/flight.ts';
import { WAVES } from '../config/waves.ts';
import { SHELTER } from '../config/shelter.ts';
import { ZOMBIES } from '../config/zombies.ts';
import { BOSSES } from '../config/bosses.ts';
import { LOOT } from '../config/loot.ts';
import { crossingDue, openCrossing } from './crossing.ts';
import { AREAS } from '../config/world.ts';
import { beginFlight, bounds, winding } from './course.ts';
import { flightDue, planFlight } from './flight.ts';
import { clamp } from './math.ts';
import { spawnBoss } from './bosses.ts';
import { spawnCrystal } from './crystal.ts';
import { openShop, openGate } from './shop.ts';
import type { Game } from './game.ts';

export function direct(g: Game, dt: number) {
  if (g.flight)
    return;
  if (g.kills >= g.nextDrop) {
    g.carriers++;
    g.dropCount++;
    g.lastDrop = g.nextDrop;
    g.nextDrop += LOOT.dropStep + LOOT.dropStepGrow * g.dropCount;
  }
  if (g.crystalIn >= 0) {
    g.crystalIn -= dt;
    // Er steht still. In einer Kurve oder auf einer Brücke stünde er bald neben der Straße.
    if (g.crystalIn < 0 && winding(g))
      g.crystalIn = 0;
    if (g.crystalIn < 0)
      spawnCrystal(g);
  }
  if (g.shopIn >= 0) {
    g.shopIn -= dt;
    if (g.shopIn < 0)
      openShop(g);
    return;
  }
  if (g.owed > 0 && !g.gate && !g.boss && g.warnIn < 0) {
    g.owed--;
    openGate(g);
  }
  if (g.warnIn >= 0) {
    g.warnIn -= dt;
    if (g.warnIn < 0)
      spawnBoss(g);
    return;
  }
  if (g.crossing)
    return;
  if (g.hurry > 0) {
    g.hurry -= dt;
    return;
  }
  g.spawnIn -= dt;
  if (g.boss) {
    if (g.spawnIn <= 0) {
      const n = 4 + g.bossCount * 2;
      horde(g, n);
      g.spawnIn = n / (flow(g) * BOSSES.bossFlow);
    }
    return;
  }
  if (g.left > 0) {
    if (g.spawnIn <= 0) {
      // Auf dem schwereren Weg kommen mehr Zombies in derselben Zeit.
      const size = Math.min(WAVES.packMax, WAVES.pack + g.wave * WAVES.packGrow) * (1 + g.extra);
      const pack = Math.min(g.left, Math.round(size * (0.7 + g.rnd() * 0.6)));
      horde(g, pack);
      g.left -= pack;
      // Die Elite verteilt sich gleichmäßig über die Welle.
      while (g.elites > 0 && g.left <= g.whole * g.elites / (elitesIn(g.wave) + 1)) {
        g.elites--;
        spawn(g, 'elite');
      }
      if (g.left <= g.hoard) {
        g.hoard = -1;
        spawn(g, 'treasure');
        g.events.push({ t: 'treasure' });
      }
      // Vor den Toren etwas Luft lassen, damit man in Ruhe wählen kann.
      g.spawnIn = pack / (flow(g) * (1 + g.extra)) * (g.gate ? 1.4 : 1);
    }
    return;
  }
  g.lull -= dt;
  const boss = g.wave > 0 && g.wave % BOSSES.bossEvery === 0 && g.bossCount < g.wave / BOSSES.bossEvery;
  // Die Kreuzung folgt den letzten Zombies aus dem Nebel, deshalb muss sie nicht warten, bis alle weg sind.
  if (!boss && crossingDue(g)) {
    openCrossing(g);
    return;
  }
  // Die Flucht beginnt erst, wenn niemand mehr von vorn kommt. Sie gehört schon zur nächsten Welle.
  if (!boss && flightDue(g)) {
    // Nachzügler, die nicht vom Fleck kommen, etwa weil Blitze sie immer wieder lähmen, halten sie nicht ewig auf.
    if (g.lull < -FLIGHT.wait)
      for (const e of g.enemies)
        e.past = true;
    if (g.lull <= 0 && g.enemies.every(e => e.past) && !g.gate && !g.crystal && g.crystalIn < 0 && !winding(g)) {
      nextWave(g);
      beginFlight(g);
    }
    return;
  }
  if (g.enemies.length > 2 && g.lull > -5)
    return;
  if (g.lull > 0)
    return;
  if (boss) {
    if (g.gate || g.crystal || g.crystalIn >= 0 || winding(g))
      return;
    g.warnIn = 2.2;
    g.events.push({ t: 'warn', n: g.bossCount + 1 });
    return;
  }
  nextWave(g);
  startWave(g);
}

function nextWave(g: Game) {
  g.wave++;
  if (g.wave >= AREAS.city && !g.nextFlight)
    planFlight(g);
  g.events.push({ t: 'wave', n: g.wave });
}

export function startWave(g: Game) {
  g.left = g.whole = Math.round(waveSize(g.wave) * (1 + g.extra));
  g.elites = elitesIn(g.wave);
  // Mit Glück ist einer mit einer Schatzkiste dabei, irgendwo mitten in der Welle.
  g.hoard = g.perk('treasure') && g.rnd() < SHELTER.treasure * g.perk('treasure') ? g.whole * (0.3 + g.rnd() * 0.4) : -1;
  g.lull = 1.2;
  g.spawnIn = 0.6;
  if (g.wave % ZOMBIES.crystalEvery === 0 && !g.crystal)
    g.crystalIn = ZOMBIES.crystalAt;
}

// Wie viel ein Zombie in dieser Welle aushält, verglichen mit der ersten.
export function toughness(g: Game) {
  const steps = WAVES.hpSteps, over = g.wave - steps.length;
  return over <= 0 ? steps[Math.max(0, g.wave - 1)]! : steps.at(-1)! * Math.pow(WAVES.hpGrow, over);
}

export const elitesIn = (wave: number): number => wave < ZOMBIES.eliteFrom ? 0 : Math.min(ZOMBIES.eliteMost, 1 + Math.floor((wave - ZOMBIES.eliteFrom) / ZOMBIES.eliteEvery));

export const waveSize = (wave: number): number => WAVES.waveSize + WAVES.waveSizeGrow * wave;

// Zombies pro Sekunde
export function flow(g: { wave: number }) {
  return Math.min(WAVES.flowMax, WAVES.flow + (g.wave - 1) * WAVES.flowGrow);
}

// Ein Schub: ein unordentlicher Haufen, mal schmal und dicht, mal über die ganze Straße.
export function horde(g: Game, n: number) {
  const [L, R] = bounds(g, g.horizon), room = R - L - 16, wide = Math.min(room, Math.max(Math.min(room, 44), room * (0.35 + g.rnd() * 0.75)));
  const from = L + 8 + g.rnd() * (room - wide), perRow = Math.max(3, Math.floor(wide / 13));
  const fast = g.wave >= 2 ? Math.min(0.3, 0.06 + g.wave * 0.02) : 0;
  for (let i = 0; i < n && g.enemies.length < WAVES.crowd; i++) {
    const col = i % perRow, row = Math.floor(i / perRow);
    const x = from + (col + 0.5 + (row % 2 ? 0.25 : -0.25)) * (wide / perRow) + (g.rnd() - 0.5) * 7;
    // Träger laufen vorn mit, damit man sie früh sieht.
    const carrier = g.carriers > 0 && i === Math.floor(perRow / 2);
    if (carrier) {
      g.carriers--;
      g.events.push({ t: 'carrier' });
    }
    spawn(g, carrier ? 'carrier' : g.rnd() < fast ? 'runner' : 'walker', x, row);
  }
}

// Halbe Breite, Höhe und Tempo
const BODY = {
  walker: [6.5, 19, ZOMBIES.walkerSpeed],
  runner: [5, 15, ZOMBIES.runnerSpeed],
  carrier: [6.5, 19, ZOMBIES.walkerSpeed],
  elite: [9, 27, ZOMBIES.eliteSpeed],
  treasure: [7.5, 22, ZOMBIES.treasureSpeed],
} as const;

export function spawn(g: Game, kind: 'walker' | 'runner' | 'carrier' | 'elite' | 'treasure', x = ROAD_L + 10 + g.rnd() * (ROAD_R - ROAD_L - 20), row = 0) {
  const w = Math.max(0, g.wave - 1), [L, R] = bounds(g, g.horizon);
  const base = kind === 'runner' ? ZOMBIES.runnerHp : ZOMBIES.walkerHp;
  let hp = Math.round(base * toughness(g) * (1 + g.extra));
  if (kind === 'carrier')
    hp = hp * ZOMBIES.carrierHp + ZOMBIES.carrierExtra;
  if (kind === 'elite')
    hp *= ZOMBIES.eliteHp;
  if (kind === 'treasure')
    hp *= ZOMBIES.treasureHp;
  const [half, tall, pace] = BODY[kind];
  g.enemies.push({
    kind, hp, max: hp, half, tall,
    x: clamp(x, L + 7, R - 7), y: g.horizon + 4 - row * 10 - g.rnd() * 8,
    speed: pace * (1 + w * WAVES.speedGrow) * (0.88 + g.rnd() * 0.24),
    look: kind === 'carrier' || kind === 'treasure' ? 0 : Math.floor(g.rnd() * (kind === 'elite' ? 2 : 4)), phase: g.rnd() * 6, flash: 0, push: 0, shove: 0, past: false,
  });
}
