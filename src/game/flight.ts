// Ablauf der Flucht (FEATURES.course): Kamera, Verfolger, Seitenschuss und das Finale. Die Mauer entsteht in course.ts.
import { FLIGHT } from '../config/flight.ts';
import { PLAYER } from '../config/player.ts';
import { ROAD_L, ROAD_R, WORLD_W } from '../config/world.ts';
import { WEAPONS } from '../config/weapons.ts';
import { clamp } from './math.ts';
import { hurtBlock } from './course.ts';
import type { Block } from './course.ts';
import { gem } from './loot.ts';
import { damageOf, everyOf, focusOf } from './weapons.ts';
import type { Game } from './game.ts';
import type { Enemy } from './types.ts';

export interface Flight {
  phase: 'approach' | 'pan' | 'run' | 'boom' | 'back';
  t: number; // Sekunden in dieser Phase
  cam: number; // 0: Figur unten, 1: Figur in der Mitte
  wall: number; // Unterkante der Mauer
  end: number; // Oberkante, dahinter ist man in Sicherheit
  front: number; // vorderste Reihe der Horde
  mob: Enemy[]; // Die Verfolger. Sie laufen als geschlossene Welle, ihre Plätze stehen in slot.
  slot: { dx: number; dy: number }[];
  bites: number;
  long: number; // Länge der Mauer in Pixeln
  sprints: number[]; // Anteile des Wegs, bei denen die Horde losrennt
  sprint: number; // so viele Sekunden rennt sie noch
  step: number;
  thrown: boolean; // schon einmal zurückgeworfen, die Meldung kommt nur beim ersten Mal
  press: number;
}

export function newFlight(wall: number, end: number): Flight {
  return { phase: 'approach', t: 0, cam: 0, wall, end, front: Infinity, mob: [], slot: [], bites: 0, long: wall - end, sprints: sprintsFor(wall - end), sprint: 0, step: 0, thrown: false, press: 0 };
}

// Gleichmäßig über den Weg verteilt, der letzte kurz vor dem Ausgang
function sprintsFor(long: number): number[] {
  const n = FLIGHT.sprints + (long > FLIGHT.rows * 13 * 1.2 ? 1 : 0);
  return Array.from({ length: n }, (_, i) => FLIGHT.sprintLast * (i + 1) / n - (i < n - 1 ? 0.08 : 0));
}

// Wie schnell sich die Figur wirklich durch Stein gräbt, verglichen mit dem nackten Schaden der Waffe.
// Streuung, Splitter und Sprengmunition treffen mehrere Steine oder denselben noch einmal.
export function digPower(g: Game): number {
  const arm = g.arms[0]!, blast = g.level('blast') + (arm.perk === 'burst' ? 2 : 0), spread = g.level('spread');
  let k = 1;
  if (arm.id === 'smg') {
    const shots = (1 + g.level('multi')) * (arm.perk === 'twin' ? 2 : 1);
    k *= (shots + 2 * spread) / shots;
  }
  if (arm.id === 'shotgun')
    k *= 1 + DIG.pellet * spread;
  if (arm.id === 'axe')
    k *= (1 + DIG.swing * (arm.special + spread)) * (arm.perk === 'whirl' ? DIG.whirl : arm.perk === 'rage' ? DIG.rage : 1);
  if (blast && arm.id !== 'axe') // Der Splitter der Axt braucht einen Zombie.
    k *= 1 + (DIG.blast + DIG.blastMore * (blast - 1)) * (arm.perk === 'burst' ? DIG.burst : 1);
  return focusOf(g) * k * DIG[arm.id as 'smg'];
}
// Gemessen mit test/flight.test.ts: So viel schneller gräbt man damit. smg, axe, shotgun gleichen die Figuren einander an.
const DIG = { smg: 1, axe: 1.45, shotgun: 1.05, pellet: 0.15, swing: 0, whirl: 1.05, rage: 1, blast: 0.4, blastMore: 0.1, burst: 1.45 };
const START = 100; // Grabkraft der Maschinenpistole ohne Ausbau
// Leben eines Steins je Sekunde Dauerfeuer. Es wächst fast so schnell wie die Grabkraft.
export const digPace = (g: Game): number => START * Math.pow(digPower(g) / START, FLIGHT.keep);

export const progress = (g: Game): number => clamp(1 - (g.py - g.flight!.end) / g.flight!.long, 0, 1);

export function planNext(g: Game) {
  const [a, b] = FLIGHT.every as [number, number];
  g.nextFlight = g.wave + 1 + a + Math.floor(g.rnd() * (b - a + 1));
}

// Alles in der Welt um dy verschieben. Damit fährt die Kamera, ohne dass sich jemand bewegt.
export function shiftWorld(g: Game, dy: number) {
  for (const list of [g.enemies, g.items, g.gems, g.segments, g.blocks, g.bullets, g.shots, g.zones])
    for (const o of list)
      o.y += dy;
  const f = g.flight;
  if (f) {
    f.wall += dy;
    f.end += dy;
    f.front += dy;
    for (const e of f.mob)
      e.y += dy;
  }
  g.shifted += dy;
}

const ease = (k: number) => k * k * (3 - 2 * k);
function camera(g: Game, cam: number) {
  const f = g.flight!, before = g.py;
  f.cam = clamp(cam, 0, 1);
  g.view = ease(f.cam);
  shiftWorld(g, g.py - before);
}

function gather(g: Game) {
  const f = g.flight!;
  f.front = g.h + 40;
  for (let row = 0; row < 15; row++)
    for (let c = 0; c < 12; c++) {
      const runner = row < 2 && g.rnd() < 0.3;
      f.slot.push({ dx: ROAD_L + 9 + c * 12 + (row % 2) * 5 + (g.rnd() - 0.5) * 7, dy: row * 10 + g.rnd() * 9 + (row ? 0 : g.rnd() * 7) });
      const s = f.slot.at(-1)!;
      f.mob.push({ kind: runner ? 'runner' : 'walker', hp: 1, max: 1, half: 6, tall: 19, x: s.dx, y: f.front + s.dy, speed: 30, look: Math.floor(g.rnd() * 4), phase: g.rnd() * 6, flash: 0, push: 0, shove: 0, past: true, chase: true });
    }
}

// Seitlich im Weg: Steine auf Höhe der Figur, direkt neben ihr
export function beside(g: Game, side: number): Block[] {
  return g.blocks.filter(b => b.hp > 0 && b.y > g.py - 7.4 && b.y - b.deep < g.py && (b.x - g.x) * side > 0 && Math.abs(b.x - g.x) < b.half + PLAYER.body + 3);
}

// Drückt der Finger zur Seite gegen einen Stein, dreht sich die Figur dorthin.
export function aimAside(g: Game, dt: number) {
  const f = g.flight;
  g.aim = 0;
  if (!f || (f.phase !== 'run' && f.phase !== 'pan'))
    return;
  const way = g.target - g.x, side = Math.abs(way) > 5 ? Math.sign(way) : 0;
  if (!side || !beside(g, side).length) {
    f.press = 0;
    return;
  }
  f.press += dt;
  if (f.press >= FLIGHT.press)
    g.aim = side as -1 | 1;
}

// Die Startwaffe feuert zur Seite. Der Berserker trifft dabei auch den Stein vor sich, der Streuner reißt ein breites Loch.
export function fireAside(g: Game, dt: number) {
  const a = g.arms[0]!, side = g.aim;
  a.cool -= dt;
  for (let i = 0; i < 3 && a.cool <= 0; i++) {
    a.cool += everyOf(g, a);
    a.count++;
    const next = beside(g, side), dmg = damageOf(g, a);
    if (a.id === 'axe') {
      for (const b of [...next, ...(g.held ? [g.held] : [])])
        hurtBlock(g, b, dmg, b.x - side * b.half, b.y - 5);
      g.events.push({ t: 'swing', side: a.count % 2 ? 1 : -1, reach: 26, half: 20, spin: false, hits: next.length, turn: side });
      continue;
    }
    const n = a.id === 'smg' ? (1 + g.level('multi')) * (a.perk === 'twin' ? 2 : 1) : WEAPONS.shotgun.pellets * 0.6;
    for (const b of next)
      hurtBlock(g, b, dmg * n / (a.id === 'shotgun' ? 1 : next.length > 1 ? 1.4 : 1), b.x - side * b.half, b.y - 5);
    if (a.id === 'shotgun' && next[0])
      for (const b of g.blocks)
        if (b.hp > 0 && !next.includes(b) && (b.x - g.x) * side > 0 && Math.abs(b.x - g.x) < 26 && Math.abs(b.y - next[0].y) < 15)
          hurtBlock(g, b, dmg * n * 0.5, b.x, b.y - 5);
    g.events.push({ t: 'shot', gun: a.id === 'shotgun' ? 'shotgun' : 'smg', x: g.x + side * 9, y: g.py - 9 });
  }
}

export function moveFlight(g: Game, dt: number) {
  const f = g.flight;
  if (!f)
    return;
  f.t += dt;
  const to = (phase: Flight['phase']) => { f.phase = phase; f.t = 0; };
  if (f.phase === 'approach') {
    if (g.py - f.wall < FLIGHT.start && g.enemies.every(e => e.past)) {
      to('pan');
      gather(g);
      g.events.push({ t: 'flight' });
    }
    return;
  }
  if (f.phase === 'pan') {
    camera(g, f.t / FLIGHT.pan);
    // Während die Kamera fährt, stürmt die Horde ins Bild.
    f.front += (g.py + FLIGHT.gap - f.front) * Math.min(1, 3.2 * dt);
    if (f.t >= FLIGHT.pan)
      to('run');
  }
  else if (f.phase === 'run') {
    if (f.sprints.length && progress(g) >= f.sprints[0]!) {
      f.sprints.shift();
      f.sprint = FLIGHT.sprintTime;
      g.events.push({ t: 'sprint', last: !f.sprints.length });
    }
    f.sprint = Math.max(0, f.sprint - dt);
    const gap = Math.max(0, f.front - g.py), level = Math.min(FLIGHT.chaseMax, FLIGHT.chaseLevel * (g.rank - 1));
    // Der Sprint jagt einem Angst ein, beißt aber nicht von allein: Ganz nah dran lässt er nach.
    const rush = f.sprint > 0 ? FLIGHT.sprintSpeed * clamp((gap - 16) / 40, 0, 1) : 0;
    f.front += (g.road - FLIGHT.chase - level - FLIGHT.hunger * gap - rush) * dt;
    const near = clamp(1 - gap / FLIGHT.gap, 0, 1);
    f.step -= dt * (1 + near + (f.sprint > 0 ? 1.2 : 0));
    if (f.step <= 0) {
      f.step = 0.62;
      g.events.push({ t: 'steps', near });
    }
    // Die Horde überrollt, was von der Mauer noch steht. Fässer gehen dabei hoch und halten sie auf.
    for (const b of g.blocks)
      if (b.hp > 0 && b.y - b.deep > f.front + 4) {
        if (b.kind === 'barrel') hurtBlock(g, b, b.max, b.x, b.y, true);
        else crush(g, b);
      }
    if (f.front < g.py + 7 && g.invuln <= 0) {
      f.bites++;
      g.hearts--;
      g.invuln = PLAYER.invuln + 0.4;
      f.front = g.py + FLIGHT.bite;
      g.events.push({ t: 'hurt', x: g.x, y: g.py }, { t: 'caught' });
      if (g.hearts <= 0) {
        g.over = true;
        g.events.push({ t: 'over' });
      }
    }
    // Nie ganz abgehängt: Man soll sie immer im Nacken sehen.
    f.front = clamp(f.front, g.py + 6, Math.min(g.h - 34, g.py + FLIGHT.gap));
    if (f.end > g.py + 3) {
      to('boom');
      g.aim = 0;
      g.events.push({ t: 'escaped' });
    }
  }
  else if (f.phase === 'boom') {
    f.front += g.road * dt;
    // Explosionen laufen von vorn nach hinten durch die Horde.
    const reach = f.t * 260, was = (f.t - dt) * 260;
    if (Math.floor(f.t / 0.11) !== Math.floor((f.t - dt) / 0.11) && f.t < 1)
      g.events.push({ t: 'boom', x: ROAD_L + 14 + g.rnd() * (ROAD_R - ROAD_L - 28), y: Math.min(g.h - 6, g.py + 34 + reach * 0.6 + g.rnd() * 30), r: 46 + g.rnd() * 14 });
    f.slot.forEach((s, i) => {
      const e = f.mob[i]!;
      if (e.hp > 0 && s.dy <= reach && s.dy > was - 30) {
        e.hp = 0;
        g.score += 10;
        g.kills++;
        g.lastDrop++;
        g.nextDrop++; // Diese Zombies zählen nicht für den nächsten Träger.
        if (e.y < g.h + 10) g.events.push({ t: 'kill', x: e.x, y: e.y, kind: e.kind, look: e.look, points: 10 });
        if (g.rnd() < FLIGHT.loot / 180) {
          gem(g, 'red', e.x, Math.min(e.y, g.h - 4));
          g.gems.at(-1)!.fly = 0.001;
        }
      }
    });
    for (const b of g.blocks)
      if (b.hp > 0 && b.y > g.py + 8) crush(g, b);
    if (f.t > 1.25) {
      f.mob = [];
      f.slot = [];
      to('back');
    }
  }
  else {
    camera(g, 1 - f.t / FLIGHT.pan);
    if (f.t >= FLIGHT.pan) {
      g.view = 0;
      g.flight = null;
      g.flights++;
      g.lull = 0.6;
      planNext(g);
    }
    return;
  }
  f.mob.forEach((e, i) => {
    const s = f.slot[i]!;
    e.phase += dt * (f.sprint > 0 ? 11 : 6);
    e.y += (f.front + s.dy + Math.sin(e.phase * 0.7 + i) * 2 - e.y) * Math.min(1, 7 * dt);
    // Wer nah dran ist, drängt zur Figur.
    e.x += (clamp(s.dx + (g.x - s.dx) * clamp(0.35 - s.dy / 90, 0, 0.35) + Math.sin(e.phase * 0.4 + i * 2) * 2, 6, WORLD_W - 6) - e.x) * Math.min(1, 3 * dt);
  });
}

// Zerstört ohne Beute und ohne Punkte
function crush(g: Game, b: Block) {
  g.events.push({ t: 'smash', kind: b.kind, x: b.x, y: b.y - b.deep / 2, half: b.half, deep: b.deep });
  b.hp = 0;
  b.fuse = -9;
}

// Eine Explosion nahe der Horde wirft sie zurück.
export function blastBack(g: Game, y: number, r: number) {
  const f = g.flight;
  if (!f || f.phase !== 'run' || y + r < f.front - 12)
    return;
  f.front = f.front + FLIGHT.barrel;
  if (!f.thrown)
    g.events.push({ t: 'thrown' });
  f.thrown = true;
}
