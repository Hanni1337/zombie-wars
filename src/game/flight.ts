// Ablauf der Flucht: Kamera, Verfolger, Buschmesser und das Finale. Die Hecke entsteht in course.ts.
import { FLIGHT } from '../config/flight.ts';
import { PLAYER } from '../config/player.ts';
import { ROAD_L, ROAD_R, WORLD_W } from '../config/world.ts';
import { SHELTER } from '../config/shelter.ts';
import { shapeOf } from '../config/course.ts';
import { clamp } from './math.ts';
import { NOSE, hurtBlock } from './course.ts';
import type { Block } from './course.ts';
import { roll } from './math.ts';
import { lose } from './life.ts';
import { startWave } from './waves.ts';
import type { Game } from './game.ts';
import type { Enemy } from './types.ts';

export interface Flight {
  phase: 'approach' | 'pan' | 'run' | 'boom' | 'back';
  t: number; // Sekunden in dieser Phase
  cam: number; // 0: Figur unten, 1: Figur in der Mitte
  wall: number; // Unterkante der Hecke
  end: number; // Oberkante, dahinter ist man in Sicherheit
  front: number; // vorderste Reihe der Horde
  mob: Enemy[]; // Die Verfolger. Sie laufen als geschlossene Welle, ihre Plätze stehen in slot.
  slot: { dx: number; dy: number }[];
  bites: number;
  long: number; // Länge der Hecke in Pixeln
  sprints: number[]; // Anteile des Wegs, bei denen die Horde losrennt
  sprint: number; // so viele Sekunden rennt sie noch
  step: number;
  thrown: boolean; // schon einmal zurückgeworfen, die Meldung kommt nur beim ersten Mal
  press: number;
  chop: number; // Sekunden bis zum nächsten Hieb
  hand: number; // Richtung des Hiebs, wechselt jedes Mal
}

export function newFlight(wall: number, end: number): Flight {
  return { phase: 'approach', t: 0, cam: 0, wall, end, front: Infinity, mob: [], slot: [], bites: 0, long: wall - end, sprints: sprintsFor(wall - end), sprint: 0, step: 0, thrown: false, press: 0, chop: 0, hand: 1 };
}

// Gleichmäßig über den Weg verteilt, der letzte kurz vor dem Ausgang
function sprintsFor(long: number): number[] {
  const n = FLIGHT.sprints + (long > FLIGHT.rows * 13 * 1.2 ? 1 : 0);
  return Array.from({ length: n }, (_, i) => FLIGHT.sprintLast * (i + 1) / n - (i < n - 1 ? 0.08 : 0));
}

export const progress = (g: Game): number => clamp(1 - (g.py - g.flight!.end) / g.flight!.long, 0, 1);

// Die Flucht eröffnet eine Welle: erst die Hecke, dann die Zombies.
export const flightDue = (g: Game): boolean => g.nextFlight > 0 && g.wave + 1 >= g.nextFlight;

// Nie vor derselben Welle wie eine Kreuzung, sonst käme beides direkt hintereinander.
export function planFlight(g: Game) {
  const [a, b] = FLIGHT.every as [number, number], [from, to] = FLIGHT.first as [number, number];
  g.nextFlight = g.flights ? roll(g.rnd, g.wave + a, g.wave + b, g.nextCrossing) : roll(g.rnd, Math.max(from, g.wave + 1), Math.max(to, g.wave + 1), g.nextCrossing);
}

// Alles in der Welt um dy verschieben. Damit fährt die Kamera, ohne dass sich jemand bewegt.
export function shiftWorld(g: Game, dy: number) {
  for (const list of [g.enemies, g.items, g.gems, g.segments, g.blocks, g.bullets, g.shots, g.zones, g.flares])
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

// Seitlich im Weg: Ranken auf Höhe der Figur, direkt neben ihr
export function beside(g: Game, side: number): Block[] {
  return g.blocks.filter(b => b.hp > 0 && b.y > g.py - 7.4 && b.y - b.deep < g.py && (b.x - g.x) * side > 0 && Math.abs(b.x - g.x) < b.half + PLAYER.body + 3);
}

// Drückt der Finger zur Seite gegen eine Ranke, dreht sich die Figur dorthin.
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

// Was die Klinge trifft: beim Drehen alles daneben, sonst alles, was der Figur den Weg versperrt
function inReach(g: Game): Block[] {
  if (g.aim)
    return beside(g, g.aim);
  const tip = g.py - NOSE - FLIGHT.reach;
  return g.blocks.filter(b => b.hp > 0 && b.y >= tip && b.y <= g.py - NOSE + 0.6 && Math.abs(b.x - g.x) < b.half + PLAYER.body + 1);
}

export const cutting = (g: Game): boolean => g.flight?.phase === 'run' || g.flight?.phase === 'pan';

// Das Buschmesser schlägt von selbst zu, nach vorn und zur Seite gleich stark. Schneller wird es nur im Unterschlupf.
export function chop(g: Game, dt: number) {
  const f = g.flight!;
  f.chop = Math.max(0, f.chop - dt);
  if (f.chop > 0)
    return;
  const hit = inReach(g);
  if (!hit.length)
    return;
  f.chop = FLIGHT.chop / (1 + SHELTER.machete * g.perk('machete'));
  f.hand = -f.hand;
  g.events.push({ t: 'chop', side: f.hand, turn: g.aim });
  for (const b of hit)
    hurtBlock(g, b, b.max / shapeOf(b.kind).hits * 1.0001, g.aim ? b.x - g.aim * b.half : clamp(g.x, b.x - b.half, b.x + b.half), b.y - 5);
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
    const gap = Math.max(0, f.front - g.py), more = Math.min(FLIGHT.chaseMax, FLIGHT.chaseGrow * g.flights);
    // Der Sprint jagt einem Angst ein, beißt aber nicht von allein: Ganz nah dran lässt er nach.
    const rush = f.sprint > 0 ? FLIGHT.sprintSpeed * clamp((gap - 16) / 40, 0, 1) : 0;
    f.front += (g.road - FLIGHT.chase - more - FLIGHT.hunger * gap - rush) * dt;
    const near = clamp(1 - gap / FLIGHT.gap, 0, 1);
    f.step -= dt * (1 + near + (f.sprint > 0 ? 1.2 : 0));
    if (f.step <= 0) {
      f.step = 0.62;
      g.events.push({ t: 'steps', near });
    }
    // Die Horde überrollt, was von der Hecke noch steht. Fässer gehen dabei hoch und halten sie auf.
    for (const b of g.blocks)
      if (b.hp > 0 && b.y - b.deep > f.front + 4) {
        if (b.kind === 'barrel') hurtBlock(g, b, b.max, b.x, b.y, true);
        else crush(g, b);
      }
    if (f.front < g.py + 7 && g.invuln <= 0) {
      f.bites++;
      f.front = g.py + FLIGHT.bite;
      g.events.push({ t: 'caught' });
      lose(g, FLIGHT.hurt, PLAYER.invuln + 0.4);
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
    // Von vorn nach hinten explodiert jeder einzelne Zombie. Das ist die Rettung, keine Beute: keine Punkte, keine Kristalle.
    const reach = f.t * 260;
    if (Math.floor(f.t / 0.11) !== Math.floor((f.t - dt) / 0.11) && f.t < 1)
      g.events.push({ t: 'boom', x: ROAD_L + 14 + g.rnd() * (ROAD_R - ROAD_L - 28), y: Math.min(g.h - 6, g.py + 34 + reach * 0.6 + g.rnd() * 30), r: 46 + g.rnd() * 14 });
    f.slot.forEach((s, i) => {
      const e = f.mob[i]!;
      if (e.hp <= 0 || s.dy > reach)
        return;
      e.hp = 0;
      if (e.y < g.h + 10) g.events.push({ t: 'burst', x: e.x, y: e.y, kind: e.kind });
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
      planFlight(g);
      startWave(g);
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

// Zerstört ohne Beute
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
