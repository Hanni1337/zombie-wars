// Die zufällige Straße (FEATURES.course) besteht aus zufälligen Bausteinen mit eigener Breite und zerstörbaren Hindernissen.
// Alles hier zählt in Bildschirmkoordinaten und wandert mit der Straße nach unten.
import { ROAD_L, ROAD_R, SCROLL, RUSH } from '../config/world.ts';
import { PLAYER } from '../config/player.ts';
import { COURSE, shapeOf } from '../config/course.ts';
import type { BlockKind, Kind } from '../config/course.ts';
import { FLIGHT } from '../config/flight.ts';
import { newFlight } from './flight.ts';
import { clamp } from './math.ts';
import { explode } from './bullets.ts';
import { drop, gem } from './loot.ts';
import { focusOf } from './weapons.ts';
import { horde, toughness } from './waves.ts';
import type { Game } from './game.ts';
import type { Enemy } from './types.ts';

export const PART = 128; // Höhe eines Stücks
// l, r: Ränder, l0, r0: Ränder des Stücks davor. Unten im Stück geht das eine ins andere über.
export interface Segment { id: number; kind: Kind; first: boolean; seen: boolean; y: number; l: number; r: number; l0: number; r0: number; blocks: Block[] }
export interface Block { kind: BlockKind; x: number; y: number; half: number; deep: number; hp: number; max: number; flash: number; look: number; fuse: number; ring: number }
type Put = (kind: BlockKind, x: number, up: number) => void; // up: Abstand der Unterkante vom unteren Rand des Bausteins

// Ränder an einer Stelle des Stücks, v von 0 (oben) bis PART (unten)
export function edges(s: Segment, v: number): [number, number] {
  const k = clamp((PART - v) / COURSE.slant, 0, 1), u = k * k * (3 - 2 * k);
  return [s.l0 + (s.l - s.l0) * u, s.r0 + (s.r - s.r0) * u];
}
export function bounds(g: Game, y: number): [number, number] {
  for (const s of g.segments)
    if (y >= s.y && y < s.y + PART)
      return edges(s, y - s.y);
  return [ROAD_L, ROAD_R];
}

interface Plan { sides: [number, number][]; fill(put: Put, g: Game): void }
const MODULES: Record<Kind, (g: Game) => Plan> = {
  street(g) {
    const R = g.rnd;
    return { sides: [[ROAD_L, ROAD_R]], fill(put) {
      const s = R() < 0.5 ? 1 : -1;
      put(R() < 0.35 ? 'alarm' : 'wreck', 95 + s * (50 + R() * 8), 20 + R() * 20);
      put('crate', 95 - s * (20 + R() * 30), 30 + R() * 20);
      put('barrel', 95 - s * (56 + R() * 8), 34);
      if (R() < 0.6) put('across', 95 - s * 38, 92);
      else for (const d of [-8, 7]) put('crate', 95 + s * 8 + d, 96);
      put('barrel', 95 + s * 24, 88);
    } };
  },
  jam(g) {
    const R = g.rnd, alarm = Math.floor(R() * 9);
    return { sides: [[ROAD_L, ROAD_R], [ROAD_L, ROAD_R]], fill(put) {
      let n = 0;
      [40, 95, 150].forEach((x, c) => {
        for (let up = 12 + c % 2 * 22 + R() * 8; up < 205; up += 46 + R() * 16)
          if (n++ === alarm) put('alarm', x + (R() - 0.5) * 8, up);
          else if (R() < 0.84) put('wreck', x + (R() - 0.5) * 10, up);
          else put('barrel', x, up + 10);
      });
      // Zwischen den Reihen kommt man nicht überall durch.
      for (const x of [67, 122]) { put(R() < 0.5 ? 'crate' : 'barrel', x + 1, 40 + R() * 50); put('crate', x, 140 + R() * 40); }
    } };
  },
  alley(g) {
    const R = g.rnd, m = 58 + R() * 74, w = 34;
    return { sides: [[m - w, m + w], [m - w, m + w]], fill(put) {
      put('crate', m - 24, 62); put('crate', m - 10, 62); put('barrel', m + 24, 76);
      put('planks', m + (R() < 0.5 ? -17 : 17), 116);
      put('barrel', m - 8 + R() * 16, 130);
      put('crate', m + 24, 168); put('crate', m + 24, 181); put('crate', m + 10, 170);
      put(R() < 0.5 ? 'red' : 'green', m - 25, 206); put('rubble', m - 10, 206);
    } };
  },
  plaza(g) {
    const R = g.rnd;
    return { sides: [[8, 182], [8, 182]], fill(put) {
      // Zerbrochenes Denkmal: außen Schutt, innen der Schatz
      for (let row = 0; row < 6; row++)
        for (let c = -3; c <= 3; c++) {
          const d = Math.hypot(c * 15, (row - 2.5) * 13);
          if (d < 44 && !(d > 34 && R() < 0.3))
            put(d < 9 ? 'green' : d < 22 && R() < 0.5 ? 'red' : 'rubble', 95 + c * 15, 74 + row * 13);
        }
      for (const s of [-1, 1]) {
        put('barrel', 95 + s * 62, 60 + R() * 20); put('crate', 95 + s * 76, 96 + R() * 20); put('crate', 95 + s * 62, 100 + R() * 20);
        put(R() < 0.5 ? 'across' : 'crate', 95 + s * 64, 172 + R() * 20);
      }
    } };
  },
  bridge(g) {
    const R = g.rnd, m = 80 + R() * 30, w = 46;
    return { sides: [[m - w, m + w], [m - w, m + w]], fill(put) {
      const s = R() < 0.5 ? 1 : -1;
      put('wreck', m + s * 28, 56); put('barrel', m + s * 10, 62);
      // Sperre mit Lücke an einer Seite
      put('concrete', m - s * 32, 122); put('concrete', m - s * 5, 122); put('barrel', m - s * 18, 136);
      put('across', m - s * 22, 170); put('crate', m + s * 12, 172); put('barrel', m + s * 36, 200);
    } };
  },
  // Auf der normalen Straße bleibt immer eine breite Lücke, ganz zu ist es nur bei der Flucht.
  collapse(g) {
    const R = g.rnd, gap = 2 + Math.floor(R() * 4);
    return { sides: [[ROAD_L, ROAD_R]], fill(put) {
      for (let c = 0; c < 10; c++) {
        if (c >= gap && c < gap + 4) continue;
        const tall = 2 + Math.floor(R() * 4);
        for (let row = 0; row < tall; row++) {
          const roll = R();
          put(roll < 0.03 ? 'green' : roll < 0.16 ? 'red' : roll < 0.2 ? 'barrel' : roll < 0.4 ? 'hard' : 'rubble', ROAD_L + 7.5 + c * 15, 28 + row * 13);
        }
      }
    } };
  },
  // Die Dornenhecke der Flucht: geschlossen, mit einem gewundenen Weg aus hellen Ranken. Grüne Kristalle liegen abseits davon.
  escape(g) {
    const R = g.rnd, { rows, rests } = lengthOf(g), wall = new Map<number, BlockKind>(), at = (row: number, c: number) => row * 10 + c;
    const way: number[] = [], open = (row: number) => rests.some(r => row >= r && row < r + FLIGHT.rest);
    let c = 2 + Math.floor(R() * 6);
    for (let row = 0; row < rows; row++) {
      way.push(c);
      wall.set(at(row, c), 'vine');
      // Alle drei Reihen knickt der Weg ab.
      if (row % 3 === 1 && row < rows - 1 && !open(row)) {
        const dir = c < 3 ? 1 : c > 6 ? -1 : R() < 0.5 ? 1 : -1;
        for (let n = 2 + Math.floor(R() * 3); n > 0 && c + dir >= 0 && c + dir <= 9; n--) {
          c += dir;
          wall.set(at(row, c), 'vine');
        }
      }
    }
    const free = (row: number, k: number) => k >= 0 && k <= 9 && !open(row) && !wall.has(at(row, k));
    // Grün: drei Ranken neben dem Weg, mit hellem Zugang
    for (let i = 0; i < FLIGHT.greens; i++) {
      const row = Math.round((i + 0.5) / FLIGHT.greens * rows) + Math.floor(R() * 3) - 1;
      for (const dir of way[row]! < 5 ? [1, -1] : [-1, 1])
        if (free(row, way[row]! + dir * 3)) {
          wall.set(at(row, way[row]! + dir * 3), 'vineGreen');
          for (const k of [1, 2]) if (free(row, way[row]! + dir * k)) wall.set(at(row, way[row]! + dir * k), 'vine');
          break;
        }
    }
    for (let row = 3; row < rows - 1; row += 5) {
      const k = way[row]! + (R() < 0.5 ? 1 : -1);
      if (free(row, k)) wall.set(at(row, k), 'barrel');
    }
    for (let row = 1; row < rows; row++) {
      const k = way[row]! + (R() < 0.5 ? 1 : -1);
      if (R() < 0.22 && free(row, k)) wall.set(at(row, k), 'vineRed');
    }
    return { sides: Array.from({ length: Math.ceil((ESCAPE_FOOT + rows * 13 + 40) / PART) }, (): [number, number] => [ROAD_L, ROAD_R]), fill(put) {
      for (let row = 0; row < rows; row++)
        for (let k = 0; k < 10; k++)
          if (!open(row)) {
            const what = wall.get(at(row, k)) ?? (R() < FLIGHT.thornShare ? 'thorn' : 'vine');
            put(what, ROAD_L + 7.5 + k * 15, ESCAPE_FOOT + row * 13 + (what === 'barrel' ? 4 : 0)); // Fässer etwas höher, sonst verdeckt sie die Reihe davor
          }
      // Im freien Abschnitt liegen ein paar Kisten am Rand.
      for (const r of rests)
        for (const s of [-1, 1]) put('crate', 95 + s * (50 + R() * 14), ESCAPE_FOOT + (r + 1.6 + R() * 1.4) * 13);
    } };
  },
  bend(g) {
    const R = g.rnd, a: [number, number] = [14, 100], b: [number, number] = [90, 176], s = R() < 0.5;
    return { sides: s ? [a, b, a] : [b, a, b], fill(put) {
      [0, 1, 2].forEach(i => {
        const m = (i % 2 === 0) === s ? 57 : 133, k = R() < 0.5 ? 1 : -1, up = i * PART;
        put(R() < 0.5 ? 'wreck' : 'across', m + k * 20, up + 66);
        put('barrel', m - k * 8, up + 72); put('crate', m - k * 30, up + 96); put('crate', m - k * 30, up + 109);
      });
    } };
  },
  slalom(g) {
    const R = g.rnd, s = R() < 0.5 ? 1 : -1;
    return { sides: [[ROAD_L, ROAD_R], [ROAD_L, ROAD_R]], fill(put) {
      [0, 1, 2].forEach(i => {
        const k = i % 2 ? -s : s;
        for (let c = 0; c < 4; c++) put('concrete', 95 + k * (62 - c * 27), 34 + i * 62);
        put('barrel', 95 + k * 30, 50 + i * 62); put('crate', 95 + k * 58, 52 + i * 62);
      });
    } };
  },
};

let serial = 0;
// Länge der nächsten Hecke und wo es darin frei ist
export function lengthOf(g: Pick<Game, 'flights'>): { rows: number; rests: number[] } {
  const rows = Math.min(FLIGHT.rowsMax, FLIGHT.rows + FLIGHT.rowsGrow * g.flights), n = Math.max(1, Math.round(rows / FLIGHT.restEvery) - 1);
  return { rows, rests: Array.from({ length: n }, (_, i) => Math.round((i + 1) / (n + 1) * rows - FLIGHT.rest / 2)) };
}

const ESCAPE_FOOT = 62; // so weit über dem unteren Rand des Bausteins beginnt die Hecke
export function newCourse(g: Game) {
  g.segments = [];
  g.blocks = [];
  g.bag = [];
  g.flight = null;
  // Ganz unten freie Straße, damit man ankommt.
  const bottom = g.h + 6;
  add(g, 'street', bottom, true);
  if (g.wave === 0 && FLIGHT.first === 1)
    escape(g);
  else
    add(g, 'street', bottom - PART, false);
  extend(g);
}

function escape(g: Game) {
  const from = g.segments.at(-1)!.y;
  add(g, 'escape', from, false);
  g.flight = newFlight(from - ESCAPE_FOOT, from - ESCAPE_FOOT - lengthOf(g).rows * 13);
}

// Was noch hinter dem Nebel liegt, weicht der Hecke.
export function beginFlight(g: Game) {
  while (g.segments.length > 1 && g.segments.at(-1)!.y + PART < g.horizon)
    g.segments.pop();
  const edge = g.segments.at(-1)!.y;
  g.blocks = g.blocks.filter(b => b.y > edge);
  escape(g);
  extend(g);
}

function add(g: Game, kind: Kind, bottom: number, bare: boolean): number {
  const plan = MODULES[kind](g), from = bottom;
  let last = g.segments.at(-1);
  const made = plan.sides.map(([l, r], i): Segment => {
    const s: Segment = { id: ++serial, kind, first: i === 0, seen: bare, y: bottom - PART, l, r, l0: last?.l ?? l, r0: last?.r ?? r, blocks: [] };
    bottom -= PART;
    last = s;
    return s;
  });
  g.segments.push(...made);
  // Mit besseren Waffen geht es schneller, aber nie sofort.
  const pace = 75 + 0.2 * Math.min(400, focusOf(g));
  if (!bare)
    plan.fill((k, x, up) => {
      const b = shapeOf(k), hp = b.secs ? b.secs * pace : b.hits;
      g.blocks.push({ kind: k, x, y: from - up, half: b.half, deep: b.deep, hp, max: hp, flash: 0, look: Math.floor(g.rnd() * 4), fuse: -1, ring: -1 });
    }, g);
  return bottom;
}

function extend(g: Game) {
  while (g.segments.at(-1)!.y > -PART * 0.5) {
    if (!g.bag.length) {
      const last = g.segments.at(-1)!.kind, all = (Object.keys(MODULES) as Kind[]).filter(k => k !== 'escape');
      all.push('collapse');
      do for (let i = all.length - 1; i > 0; i--) {
        const j = Math.floor(g.rnd() * (i + 1));
        [all[i], all[j]] = [all[j]!, all[i]!];
      }
      while (all.at(-1) === last || all.some((k, i) => k === all[i + 1]));
      g.bag = all;
    }
    add(g, g.bag.pop()!, g.segments.at(-1)!.y, false);
  }
}

// Ein Schritt: Straße bewegen, Figur am Hindernis anhalten, brennende Lunten.
export const NOSE = 8; // so weit vor den Füßen der Figur ist Schluss
export function moveCourse(g: Game, dt: number) {
  const calm = g.enemies.every(e => e.past) && !g.blocks.some(b => b.y < g.py && g.py - b.y < 95);
  g.surge = Math.max(0, g.surge - dt);
  // Barrikade voraus: langsam. Ist die eigene Spur schon freigeschossen, geht es wieder zügiger.
  const lane = g.blocks.some(b => b.hp > 0 && Math.abs(b.x - g.x) < b.half + 3 && b.y < g.py && g.py - b.y < COURSE.lane);
  const brake = 1 - (1 - (lane ? COURSE.slow : COURSE.dug)) * clamp((density(g) - 0.25) / 0.45, 0, 1);
  const want = SCROLL * (g.shopIn >= 0 || g.boss ? 1 : g.hurry > 0 ? RUSH : calm ? COURSE.idleRush : 1) * brake;
  g.road += (want - g.road) * Math.min(1, 4 * dt);
  const f = g.flight;
  if (f) {
    // Bis zur Hecke rennen, dann so schnell, wie man sich durchschneidet. Beim Schneiden zur Seite steht alles still.
    const pace = f.phase === 'approach' ? (g.enemies.every(e => e.past) ? 72 : SCROLL) : f.phase === 'run' ? FLIGHT.walk : f.phase === 'pan' ? 14 : SCROLL;
    g.road += (pace - g.road) * Math.min(1, 9 * dt);
    g.surge = 0;
    if (g.aim)
      g.road = 0;
  }
  if (g.surge > 0)
    g.road = SCROLL * COURSE.surgeRush;
  let dy = g.road * dt;
  g.held = null;
  for (const b of g.blocks) {
    const gap = g.py - NOSE - b.y;
    if (gap > -0.6 && gap < dy && Math.abs(b.x - g.x) < b.half + PLAYER.body + 1) {
      dy = Math.max(0, gap);
      g.held = b;
    }
  }
  if (g.held) {
    g.road = dy / dt;
    // Nur an der Kante hängen geblieben: vorbeirutschen, wenn daneben Platz ist.
    const b = g.held, d = g.x - b.x, over = b.half + PLAYER.body + 1.2 - Math.abs(d), to = g.x + Math.sign(d) * over;
    if (over < 6 && !g.blocks.some(o => o !== b && Math.abs(o.x - to) < o.half + PLAYER.body + 1 && o.y > g.py - NOSE - 6 && o.y - o.deep < g.py)) {
      g.x += Math.sign(d) * Math.min(over, 45 * dt);
      g.target += Math.sign(d) * Math.min(over, 45 * dt);
    }
  }
  g.stuck = g.held && !g.aim ? g.stuck + dt : 0;
  // Sicherheitsnetz: Kein Hindernis hält die Figur länger als ein paar Sekunden auf.
  if (g.held && g.stuck > (g.flight ? 5 : COURSE.patience))
    hurtBlock(g, g.held, g.held.max * dt * 2, g.held.x, g.held.y - 3);
  if (g.stuck > 0.5 && !g.told && !g.flight) {
    g.told = true;
    g.events.push({ t: 'held' });
  }
  g.meters += dy / COURSE.meter;
  if (f) {
    f.wall += dy;
    f.end += dy;
  }
  for (const s of g.segments) {
    s.y += dy;
    if (!s.seen && s.first && s.kind !== 'escape' && s.y + PART > g.py - 40) {
      s.seen = true;
      g.events.push({ t: 'part', kind: s.kind });
    }
  }
  for (const b of g.blocks) {
    b.y += dy;
    b.flash = Math.max(0, b.flash - dt);
    if (b.fuse >= 0 && (b.fuse -= dt) < 0)
      smash(g, b);
    if (b.ring > 0) {
      const was = b.ring;
      b.ring = Math.max(0, b.ring - dt);
      if (Math.floor(was / 0.5) !== Math.floor(b.ring / 0.5)) g.events.push({ t: 'honk' });
      if (Math.floor(was / 1.6) !== Math.floor(b.ring / 1.6)) horde(g, 9 + g.wave * 2);
    }
  }
  g.blocks = g.blocks.filter(b => (b.hp > 0 || b.fuse >= 0) && b.y - b.deep < g.h * 1.45);
  // Etwas mehr aufheben, als man sieht: Bei der Flucht fährt die Kamera zurück.
  while (g.segments[0]!.y > g.h * 1.45) g.segments.shift();
  extend(g);
  // Wird die Straße enger, schiebt ihr Rand die Figur mit.
  const [l, r] = bounds(g, g.py);
  g.x = clamp(g.x, l + 6, r - 6);
  for (const b of g.blocks)
    if (b.y > g.py - NOSE + 1.5 && b.y - b.deep < g.py - 2 && Math.abs(b.x - g.x) < b.half + 1) smash(g, b); // eingeklemmt
}

// Anteil der Straßenbreite, der auf den nächsten Metern verbaut ist. Je mehr, desto langsamer geht es voran.
export function density(g: Game): number {
  const [l, r] = bounds(g, g.py - 40), wall = g.blocks.filter(b => b.hp > 0 && b.y - b.deep < g.py && g.py - b.y < COURSE.sight).map(b => [b.x - b.half, b.x + b.half] as const).sort((a, b) => a[0] - b[0]);
  let sum = 0, end = l;
  for (const [a, z] of wall) {
    sum += Math.max(0, Math.min(z, r) - Math.max(a, end));
    end = Math.max(end, z);
  }
  return sum / (r - l);
}

// Seitlich am Hindernis entlang: bis hierhin kommt die Figur.
export function sidestep(g: Game, to: number): number {
  const [l, r] = bounds(g, g.py), w = PLAYER.body + 1;
  to = clamp(to, l + 6, r - 6);
  for (const b of g.blocks) {
    if (b.hp <= 0 || b.y <= g.py - NOSE + 0.6 || b.y - b.deep >= g.py)
      continue;
    if (to > g.x && b.x > g.x) to = Math.min(to, Math.max(g.x, b.x - b.half - w));
    if (to < g.x && b.x < g.x) to = Math.max(to, Math.min(g.x, b.x + b.half + w));
  }
  return to;
}

export function hurtBlock(g: Game, b: Block, amount: number, x: number, y: number, quiet = false) {
  if (b.hp <= 0)
    return;
  const part = (hp: number) => Math.ceil(Math.max(0, hp) / b.max * 3), before = part(b.hp);
  b.hp -= amount;
  // Edelsteine brechen nach und nach heraus, jeder Zwischenschritt lohnt sich.
  const loot = shapeOf(b.kind).gem;
  if (loot === 'red')
    for (let i = (before - part(b.hp)) * 2; i > 0; i--) gem(g, 'red', b.x + (g.rnd() - 0.5) * 10, b.y + 3);
  if (loot === 'green' && before === 3 && part(b.hp) < 3) gem(g, 'green', b.x, b.y + 3);
  if (!quiet) {
    b.flash = 0.06;
    g.events.push({ t: 'chip', kind: b.kind, x, y });
    if (b.kind === 'alarm' && b.ring < 0) {
      b.ring = COURSE.alarm;
      g.events.push({ t: 'alarm' });
      horde(g, 12 + g.wave * 2);
    }
  }
  if (b.hp <= 0) {
    if (b.kind === 'barrel') b.fuse = COURSE.fuse;
    else smash(g, b);
  }
}

export function smash(g: Game, b: Block) {
  if (b.fuse === -9)
    return;
  b.hp = 0;
  b.fuse = -9;
  const x = b.x, y = b.y - b.deep / 2;
  g.smashed++;
  // Durchbruch: Wer davor stand, macht einen Satz nach vorn.
  if (b === g.held && g.stuck > 0.12)
    g.surge = COURSE.surge;
  g.score += 5;
  g.events.push({ t: 'smash', kind: b.kind, x, y, half: b.half, deep: b.deep });
  const n = { crate: 4, wreck: 5, across: 4, alarm: 16 }[b.kind as string] ?? 0;
  for (let i = 0; i < n; i++) gem(g, 'red', x + (g.rnd() - 0.5) * b.half * 2, b.y - g.rnd() * b.deep);
  if (shapeOf(b.kind).gem === 'green') gem(g, 'green', x, y + 4);
  if (b.kind === 'alarm' || (b.kind === 'crate' && g.rnd() < 0.07)) drop(g, x, y);
  const r = b.kind === 'barrel' ? COURSE.blast.barrel : b.half > 10 && b.kind !== 'planks' && b.kind !== 'concrete' ? COURSE.blast.wreck : 0;
  if (!r)
    return;
  explode(g, x, y, r, null, 10 * toughness(g) * (b.kind === 'barrel' ? 5 : 2.5), true, b);
  g.events.push({ t: 'boom', x, y, r });
}

// Von weitem kratzen Kugeln nur, gegraben wird direkt vor der Figur.
export function bite(g: Game, b: Block): number {
  if (b.kind === 'barrel') return 1;
  return 1 - (1 - COURSE.weak) * clamp((g.py - b.y - COURSE.near) / (COURSE.far - COURSE.near), 0, 1);
}

// Nächstes Hindernis auf dem Weg einer Kugel von unten nach oben
export function wallAt(g: Game, x: number, from: number, to: number): Block | null {
  // Was die Figur aufhält, trifft sie immer, auch wenn sie nur mit der Schulter daran hängt.
  if (g.held && g.held.hp > 0 && from > g.py - 8 && Math.abs(g.held.x - x) < g.held.half + 7)
    return g.held;
  let best: Block | null = null;
  for (const b of g.blocks)
    if (b.hp > 0 && Math.abs(b.x - x) < b.half + 1 && b.y - b.deep <= from && b.y >= to && (!best || b.y > best.y)) best = b;
  return best;
}
// Steht direkt davor noch etwas? Dann kommt erst das dran.
const covered = (g: Game, b: Block) => b !== g.held && g.blocks.some(o => o !== b && o.hp > 0 && o.y > b.y && o.y - o.deep < g.py && Math.abs(o.x - b.x) < 6);

// Axt, Flammenwerfer und Säge treffen alles in einem Bereich.
export function sweep(g: Game, x: number, half: number, y0: number, y1: number, amount: number, quiet = false): number {
  let n = 0;
  for (const b of g.blocks)
    if (b.hp > 0 && !shapeOf(b.kind).vine && Math.abs(b.x - x) < half + b.half && b.y > y0 && b.y - b.deep < y1 && !covered(g, b)) {
      n++;
      hurtBlock(g, b, amount * bite(g, b), clamp(x, b.x - b.half, b.x + b.half), b.y - 4, quiet);
    }
  return n;
}

// Zombies laufen um Hindernisse herum. Gibt es keine Lücke, stauen sie sich davor und nagen sich durch.
export function obstruct(g: Game, e: Enemy, l: number, r: number, dt: number) {
  if (e.kind === 'boss') {
    for (const b of g.blocks)
      if (b.hp > 0 && Math.abs(b.x - e.x) < b.half + e.half - 3 && b.y > e.y - 14 && b.y - b.deep < e.y) smash(g, b);
    return;
  }
  for (const b of g.blocks) {
    const top = b.y - b.deep;
    if (b.hp <= 0 || e.y <= top || e.y > b.y + 2 || Math.abs(e.x - b.x) >= b.half + 4)
      continue;
    if (e.y - top > 9) {
      // Steckt drin oder streift die Seite: hinaus
      const d = e.x < b.x ? -1 : 1;
      e.x = clamp(e.x + d * Math.min(140 * dt, b.half + 4 - Math.abs(e.x - b.x)), l + 5, r - 5);
      continue;
    }
    e.y = top;
    let a = b.x - b.half, z = b.x + b.half;
    for (let more = true; more;) {
      more = false;
      for (const o of g.blocks) {
        if (o.hp <= 0 || o.y - o.deep > top + 5 || o.y < top + 1) continue;
        if (o.x - o.half < a && o.x + o.half > a - 9) { a = o.x - o.half; more = true; }
        if (o.x + o.half > z && o.x - o.half < z + 9) { z = o.x + o.half; more = true; }
      }
    }
    const left = a - l > 9 ? e.x - a : Infinity, right = r - z > 9 ? z - e.x : Infinity;
    if (left === Infinity && right === Infinity)
      hurtBlock(g, b, b.max / COURSE.gnaw * dt, e.x, top, true);
    else
      e.x += (left < right ? -1 : 1) * Math.max(38, e.speed * 1.2) * dt;
    return;
  }
}
