// Y-Kreuzungen: Die Straße teilt sich, und die Seite, auf der die Figur steht, entscheidet über den Weg.
// Die Logik dreht nichts. Sie kennt nur, wo die Kreuzung ist und wie weit die Drehung schon ist.
import { WORLD_W, SCROLL, RUSH, CROSSING } from '../config/world.ts';
import { DROPS } from '../config/coins.ts';
import { winding } from './course.ts';
import { clamp, roll } from './math.ts';
import { take } from './shop.ts';
import type { Game } from './game.ts';


// Um so viel ist der schwerere Weg an der nächsten Kreuzung schwerer.
export const harderBy = (g: Game): number => CROSSING.harder + CROSSING.harderGrow * g.crossings;

// Niemand mehr da, der die Figur noch treffen könnte.
const clear = (g: Game): boolean => g.enemies.every(e => e.past);

// Auf leerer Straße vor der Kreuzung und beim Abbiegen schweigen die Waffen.
export const ceasefire = (g: Game): boolean => g.crossing !== null && (g.crossing.turn >= 0 || clear(g));

export function crossingDue(g: Game): boolean {
  return g.wave + 1 >= g.nextCrossing;
}

// Erst wenn der letzte Zombie aus dem Nebel ist, sonst stünde er schon hinter der Kreuzung.
export function openCrossing(g: Game): void {
  if (g.gate || g.crystalIn >= 0 || g.enemies.some(e => !e.past && e.y < g.horizon + 6))
    return;
  // Erst muss die Straße wieder gerade sein.
  if (winding(g))
    return;
  // Der Kristallzombie muss weg sein, bevor die Kreuzung bei der Figur ankommt.
  if (g.crystal && !(g.crystal.here && g.crystal.stay! < CROSSING.crystal))
    return;
  g.crossing = { y: g.horizon, hard: g.rnd() < 0.5 ? -1 : 1, more: harderBy(g), side: g.x < WORLD_W / 2 ? -1 : 1, turn: -1, waited: 0 };
  g.events.push({ t: 'crossing', side: g.crossing.hard, more: g.crossing.more });
}

// Der Weg der Kreuzung bis zur Drehung und das Tempo der Straße solange
export function moveCrossing(g: Game, dt: number): void {
  const c = g.crossing!;
  if (c.turn >= 0) {
    c.turn = Math.min(1, c.turn + dt / CROSSING.turn);
    if (c.turn === 1) {
      g.crossing = null;
      if (g.extra > 0)
        graves(g);
    }
    return;
  }
  const rush = g.shopIn < 0 && clear(g);
  g.road += (SCROLL * (rush ? RUSH : 1) - g.road) * Math.min(1, 6 * dt);
  if (Math.abs(g.x - WORLD_W / 2) > 1)
    c.side = g.x < WORLD_W / 2 ? -1 : 1;
  // Wer noch kämpft, bleibt kurz vor der Kreuzung stehen. Abgebogen wird erst, wenn das Bild leer ist.
  const stop = clear(g) ? g.enemies.length ? g.py - 1 : Infinity : g.py - CROSSING.hold;
  if (c.y + g.road * dt > stop) {
    g.road = clamp((stop - c.y) / dt, 0, g.road);
    c.waited += dt;
    if (c.waited > CROSSING.wait)
      for (const e of g.enemies)
        e.past = true;
  }
  c.y += g.road * dt;
  g.rolled += g.road * dt;
  if (c.y >= g.py)
    turnOff(g);
}

// Auf dem schwereren Weg liegen zur Belohnung Kreuze. Sie kommen in einer Schlangenlinie aus dem Nebel.
function graves(g: Game): void {
  const n = DROPS.cross + DROPS.crossMore * (g.crossings - 1);
  for (let i = 0; i < n; i++)
    g.gems.push({ kind: 'cross', n: 1, x: WORLD_W / 2 + Math.sin(i * 0.8) * 30, y: g.horizon - i * 13, age: g.rnd(), fly: 0 });
}

function turnOff(g: Game): void {
  const c = g.crossing!;
  c.y = g.py;
  c.turn = 0;
  g.road = 0;
  g.extra = c.side === c.hard ? c.more : 0;
  g.crossings++;
  g.nextCrossing = roll(g.rnd, g.wave + 1 + CROSSING.gapMin, g.wave + 1 + CROSSING.gapMax, g.nextFlight);
  g.lull = 0;
  // Auf der alten Straße bleibt nichts liegen, das man noch hätte holen können.
  g.zones = [];
  g.flares = [];
  for (const p of g.items)
    if (p.y <= g.py) {
      take(g, p.id);
      g.events.push({ t: 'pickup', id: p.id, x: p.x, y: p.y });
    }
  g.items = [];
  for (const k of g.gems)
    k.fly = Math.max(k.fly, 0.001);
  g.events.push({ t: 'turn', side: c.side, more: g.extra });
}
