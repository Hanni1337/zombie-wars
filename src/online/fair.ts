// Kann eine Runde so verlaufen sein? Der Server sieht sie nicht, er bekommt nur das Ergebnis.
// Die Grenzen folgen aus den Balancing-Werten. Wer das Spiel gut kennt, kann trotzdem schummeln,
// eine frei erfundene Milliarde Punkte fällt aber auf.
import { BOSSES } from '../config/bosses.ts';
import { LOOT } from '../config/loot.ts';
import { ONLINE } from '../config/online.ts';
import { CHARACTERS } from '../config/player.ts';
import { CROSSING } from '../config/world.ts';
import { ZOMBIES } from '../config/zombies.ts';
import { elitesIn, flow, waveSize } from '../game/waves.ts';
import type { Run } from './types.ts';

// So viel schwerer ist der Weg höchstens, wenn jede Kreuzung so früh wie möglich kam.
function hardest(wave: number): number {
  const crossings = wave < CROSSING.first ? 0 : Math.floor((wave - CROSSING.first) / CROSSING.gapMin) + 1;
  return crossings ? CROSSING.harder + CROSSING.harderGrow * (crossings - 1) : 0;
}

// So lange dauert es mindestens, bis eine Welle beginnt: Alle davor müssen aus dem Nebel gekommen sein.
export function soonest(wave: number): number {
  let seconds = 0;
  for (let w = 1; w < wave; w++)
    seconds += waveSize(w) / flow({ wave: w });
  return seconds * ONLINE.pace;
}

export const mostKills = (r: Run): number => r.seconds * flow(r) * (1 + hardest(r.wave)) + ONLINE.spare;

export function mostPoints(r: Run): number {
  let points = r.kills * ZOMBIES.points.runner + Math.floor(r.wave / ZOMBIES.crystalEvery) * ZOMBIES.points.crystal;
  for (let w = 1; w <= r.wave; w++)
    points += elitesIn(w) * ZOMBIES.points.elite + ZOMBIES.points.treasure;
  for (let boss = 1; boss <= r.bosses; boss++)
    points += boss * ZOMBIES.points.boss + LOOT.bounty;
  // Jeder Träger bringt selbst Punkte und lässt vielleicht ein Kopfgeld liegen.
  for (let kills = LOOT.firstDrop, n = 1; kills <= r.kills; kills += LOOT.dropStep + LOOT.dropStepGrow * n++)
    points += ZOMBIES.points.carrier + LOOT.bounty;
  return points;
}

export function isRun(r: unknown): r is Run {
  const x = r as Run;
  return typeof r === 'object' && r !== null
    && [x.score, x.wave, x.kills, x.bosses].every(n => Number.isSafeInteger(n) && n >= 0)
    && Number.isFinite(x.seconds) && CHARACTERS.some(c => c.id === x.who);
}

export function isFair(r: Run): boolean {
  // Zuerst die Dauer: Sie begrenzt die Welle und damit auch, wie lange diese Prüfung rechnet.
  if (r.seconds < 0 || r.seconds > ONLINE.maxHours * 3600 || r.wave < 1 || r.wave > r.seconds + 1)
    return false;
  // Ohne den Boss geht es nach jeder dritten Welle nicht weiter.
  if (r.bosses < Math.floor((r.wave - 1) / BOSSES.bossEvery) || r.bosses > Math.floor(r.wave / BOSSES.bossEvery))
    return false;
  return r.seconds >= soonest(r.wave) && r.kills <= mostKills(r)
    && r.score >= r.kills * ZOMBIES.points.walker && r.score <= mostPoints(r);
}
