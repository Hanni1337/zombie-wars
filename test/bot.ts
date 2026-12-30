// Simulierte Spieler. Sie spielen dieselbe Spiellogik wie du, nur ohne Bild und viel schneller.
import { FIELDS } from '../src/config/shelter.ts';
import { WORLD_W } from '../src/config/world.ts';
import type { Purse } from '../src/game/purse.ts';
import { Game } from '../src/game/game.ts';

// Zufall mit Startwert: Dieselbe Zahl ergibt immer dieselbe Runde.
export function seeded(seed: number): () => number {
  let a = (seed * 7919) % 2147483647 || 1;
  return () => (a = (a * 16807) % 2147483647) / 2147483647;
}

// Für Tests, in denen es nicht um die Stärke geht: eine Figur, die alles niedermäht
export function strong(g: Game): Game {
  Object.assign(g.boost, { damage: 30, rate: 0.7 });
  return g;
}

// Drei typische Spieler: neu, nach etwa zehn Runden und fast fertig
export const PROFILES: Record<string, Record<string, number>> = {
  'Erste Runde': {},
  'Etwas ausgebaut': { weapons: 1, perks: 1, machete: 1, aura: 1, revive: 1, life: 1, regen: 1, chars: 4, poison: 1, special: 1, dmg: 2, crit: 1, vamp: 1, boom: 1, xp: 2, start: 1, early: 1, choice: 1 },
  'Weit ausgebaut': Object.fromEntries(FIELDS.map(f => [f.id, Math.min(4, f.costs.length)])),
  'Voll ausgebaut': Object.fromEntries(FIELDS.map(f => [f.id, f.costs.length])),
};

export interface Run {
  wave: number;
  score: number;
  kills: number;
  bosses: number; // besiegte Bosse
  level: number;
  seconds: number;
  red: number; // gesammelte rote Kristalle, auch die ausgegebenen
  bites: number;
  coins: Purse;
  over: boolean;
}

const LANES = Array.from({ length: 14 }, (_, i) => 28 + i * 10.3);

// Wohin würde ein Mensch die Figur schieben? Zombies direkt vor sich ausweichen,
// sonst Beute holen und auf das dichteste Gedränge halten.
function steer(g: Game, crystals: boolean): number {
  const near = g.py - 75 * g.stretch, close = g.enemies.filter(e => !e.past && e.y > near && e.kind !== 'crystal');
  const ahead = g.enemies.filter(e => !e.past && e.y <= near && e.y > g.horizon + 20);
  let best = g.x, top = -Infinity;
  for (const x of LANES) {
    let score = -Math.abs(x - g.x) * 0.02;
    for (const e of close) {
      const d = Math.abs(e.x - x), room = e.half + 6;
      if (d < room) score -= (e.kind === 'boss' ? 30 : 6) * (1 - (g.py - e.y) / 90);
    }
    for (const e of ahead) if (Math.abs(e.x - x) < 14) score += e.kind === 'boss' ? 2.5 : e.kind === 'carrier' ? 1.5 : 0.12;
    for (const p of g.items) if (p.y > g.py - 120) score += Math.max(0, 3 - Math.abs(p.x - x) * 0.08);
    for (const c of g.gems) if (c.y > g.py - 70) score += Math.max(0, 0.35 - Math.abs(c.x - x) * 0.012);
    if (crystals && g.crystal && Math.abs(g.crystal.x - x) < 12) score += 5;
    if (score > top) {
      top = score;
      best = x;
    }
  }
  return best;
}

// Eine ganze Runde. reaction: Schritte zwischen zwei Entscheidungen, 60 sind eine Sekunde.
// path: immer den schwereren oder den leichteren Weg nehmen, sonst entscheidet, wo die Figur gerade steht.
export function play(who: string, perks: Record<string, number>, seed: number, { reaction = 10, crystals = false, maxWave = 9, maxSeconds = 400, path = '' as '' | 'hard' | 'easy' } = {}): Run {
  const g = new Game(400, perks, who, seeded(seed)), pick = seeded(seed + 1000);
  let bosses = 0, red = 0, bites = 0;
  for (let i = 0; !g.over && g.wave <= maxWave && g.time < maxSeconds; i++) {
    if (i % reaction === 0) g.target = steer(g, crystals);
    // Bei der Flucht hackt er stur geradeaus.
    if (g.flight) g.target = g.x;
    // Zur Kreuzung hin nur wechseln, wenn niemand mehr im Weg steht.
    if (path && g.crossing && g.enemies.every(e => e.past)) g.target = WORLD_W / 2 + g.crossing.hard * (path === 'hard' ? 35 : -35);
    g.step(1 / 60);
    for (const e of g.events.splice(0)) {
      if (e.t === 'bank') bosses++;
      if (e.t === 'gem' && e.kind === 'red') red += e.n;
      if (e.t === 'hurt') bites++;
    }
    if (g.shop) {
      for (const id of [...g.shop]) g.buy(id);
      g.closeShop();
    }
    while (g.choice) g.choose(Math.floor(pick() * g.choice.options.length));
  }
  return { wave: g.wave, score: g.score, kills: g.kills, bosses, level: g.rank, seconds: Math.round(g.time), red, bites, coins: g.kept, over: g.over };
}

export const median = (list: number[]): number => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? 0;
