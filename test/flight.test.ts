// Regeln der Flucht, der Kurven und der Brücken.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FLIGHT } from '../src/config/flight.ts';
import { CHARACTERS } from '../src/config/player.ts';
import { beginFlight, lengthOf } from '../src/game/course.ts';
import { AREAS, FOOT } from '../src/config/world.ts';
import { CITY_BOSS } from '../src/game/scenery.ts';
import type { Block } from '../src/game/course.ts';
import { shapeOf } from '../src/config/course.ts';
import type { BlockKind } from '../src/config/course.ts';
import { progress } from '../src/game/flight.ts';
import { Game } from '../src/game/game.ts';
import { total } from '../src/game/purse.ts';
import { seeded } from './bot.ts';

const STEP = 1 / 60;

function run(g: Game, seconds: number, each: () => boolean | void) {
  for (let i = 0; i < seconds * 60; i++) {
    g.step(STEP);
    if (each()) return true;
    g.events.length = 0;
  }
  return false;
}
// Kurz vor der ersten Flucht, ohne Zombies
function start(who = 'guard', seed = 1): Game {
  const g = new Game(345, {}, who, seeded(seed));
  g.wave = AREAS.city;
  g.bossCount = CITY_BOSS;
  g.nextFlight = AREAS.city + 1;
  g.nextCrossing = 99;
  g.lull = 0;
  g.step(STEP);
  assert.equal(g.flight?.phase, 'approach');
  return g;
}
const chased = (g: Game) => assert.ok(run(g, 20, () => g.flight?.phase === 'run'), 'keine Flucht');

// Hackt stur geradeaus und meldet, wie lange die Flucht gedauert hat.
function dig(who: string, seed: number, prepare: (g: Game) => void = () => {}): number {
  const g = start(who, seed);
  prepare(g);
  // Neu aufbauen, die Länge der Hecke hängt an der Nummer der Flucht.
  g.segments = [];
  g.blocks = [];
  g.rnd = seeded(seed);
  beginFlight(g);
  chased(g);
  const from = g.time;
  assert.ok(run(g, 120, () => { g.life = g.maxLife; g.target = 87.5; return g.flight?.phase === 'boom'; }), `${who} kommt nicht durch`);
  return g.time - from;
}
const mean = (n: number[]) => n.reduce((a, b) => a + b, 0) / n.length;
const seeds = [1, 2, 3, 4, 5, 6];

// Eine einzelne frische Ranke, direkt vor der Figur oder direkt daneben. Zählt Hiebe und Sekunden, bis sie bricht.
function cut(kind: BlockKind, side: -1 | 0 | 1, prepare: (g: Game) => void = () => {}, who = 'guard') {
  const g = start(who);
  prepare(g);
  chased(g);
  const { half, deep } = shapeOf(kind), make = (k: BlockKind, x: number, y: number): Block => ({ kind: k, x, y, half, deep, hp: 4, max: 4, flash: 0, look: 0, fuse: -1 });
  g.x = g.target = 87.5;
  const plant = side ? make(kind, 87.5 + side * 15, g.py + 5) : make(kind, 87.5, g.py - 8);
  g.blocks = side ? [plant, make('thorn', 87.5, g.py - 8)] : [plant];
  g.flight!.chop = 0;
  let hits = 0;
  const from = g.time;
  assert.ok(run(g, 5, () => {
    g.flight!.front = g.py + 100;
    if (side) g.target = g.x + side * 30;
    // Zählt nur, solange zur richtigen Seite geschlagen wird
    hits += g.events.filter(e => e.t === 'chop' && e.turn === side).length;
    return plant.hp <= 0;
  }), `${kind} hält zu lange`);
  return { hits, seconds: g.time - from };
}

test('Helle Ranken brauchen 2 Hiebe, dornige 4', () => {
  assert.equal(cut('vine', 0).hits, 2);
  assert.equal(cut('thorn', 0).hits, 4);
});

for (const { id } of CHARACTERS)
  test(`Zur Seite schneidet man genauso gut wie nach vorn: ${id}`, () => {
    for (const kind of ['vine', 'thorn', 'vineRed', 'vinePearl'] as const)
      for (const side of [-1, 1] as const) {
        const ahead = cut(kind, 0, undefined, id), aside = cut(kind, side, undefined, id);
        assert.equal(aside.hits, ahead.hits, kind);
        assert.ok(aside.seconds - ahead.seconds < FLIGHT.press + FLIGHT.chop, `${kind}: ${aside.seconds} statt ${ahead.seconds} s`);
      }
  });

test('Waffen, Upgrades, Level und Figur ändern an der Flucht nichts', () => {
  const plain = dig('guard', 3), strong = dig('guard', 3, g => {
    Object.assign(g.arms[0]!, { dmg: 5, rate: 5, perk: 'burst' });
    Object.assign(g.levels, { blast: 2, spread: 2, multi: 2 });
    g.rank = 15;
  });
  assert.ok(Math.abs(plain - strong) < 0.1, `${plain.toFixed(1)} und ${strong.toFixed(1)} s`);
  for (const { id } of CHARACTERS)
    assert.ok(Math.abs(dig(id, 3) - plain) < 0.1, id);
});

test('An den Ranken prallen Schüsse ab', () => {
  const g = start();
  const vines = g.blocks.filter(b => shapeOf(b.kind).vine);
  run(g, 3, () => { assert.equal(g.flight!.phase, 'approach'); return g.flight!.wall > g.py - FLIGHT.start - 8; });
  assert.ok(vines.length > 100 && vines.every(b => b.hp === b.max));
});

test('Die erste Flucht dauert rund 30 Sekunden, die längste rund 45', () => {
  const first = mean(seeds.map(s => dig('guard', s))), last = mean(seeds.map(s => dig('guard', s, g => { g.flights = 9; })));
  assert.ok(first > 26 && first < 36, `erste ${first.toFixed(1)} s`);
  assert.ok(last > 38 && last < 50, `längste ${last.toFixed(1)} s`);
});

test('Jede Flucht ist länger als die davor, bis zur Höchstlänge', () => {
  const rows = Array.from({ length: 12 }, (_, flights) => lengthOf({ flights }).rows);
  rows.forEach((n, i) => assert.ok(i === 0 || n > rows[i - 1]! || n === FLIGHT.rowsMax));
  assert.equal(rows.at(-1), FLIGHT.rowsMax);
});

test('Die Horde bleibt immer sichtbar und rennt zuletzt kurz vor dem Ausgang los', () => {
  const g = start(), at: number[] = [];
  chased(g);
  run(g, 120, () => {
    g.life = g.maxLife;
    if (g.flight!.phase !== 'run') return true;
    assert.ok(g.flight!.front <= g.py + FLIGHT.gap + 1 && g.flight!.front < g.h);
    for (const e of g.events) if (e.t === 'sprint') at.push(progress(g));
  });
  assert.equal(at.length, FLIGHT.sprints);
  assert.ok(at.at(-1)! > 0.8);
});

test('Wer eingeholt wird, verliert Leben und bekommt Luft', () => {
  const g = start();
  chased(g);
  const life = g.life;
  assert.ok(run(g, 60, () => { g.flight!.chop = 1; return g.events.some(e => e.t === 'caught'); }));
  assert.equal(g.life, life - FLIGHT.hurt);
  assert.ok(g.flight!.front - g.py > FLIGHT.bite - 5);
});

test('Gegen eine Ranke drücken dreht die Figur, loslassen dreht sie zurück', () => {
  const g = start();
  chased(g);
  assert.ok(run(g, 20, () => { g.target = g.x; return g.blocks.some(b => b.hp > 0 && b.y > g.py - 7 && b.y - b.deep < g.py - 4 && b.x > g.x); }));
  assert.ok(run(g, 2, () => { g.drag(6); return g.aim === 1; }));
  g.release();
  g.step(STEP);
  assert.equal(g.aim, 0);
});

test('Beim Entkommen explodiert jeder Zombie, aber ohne Punkte, Abschüsse und Kristalle', () => {
  const g = start();
  assert.ok(run(g, 140, () => { g.life = g.maxLife; g.target = 87.5; return g.flight?.phase === 'boom'; }));
  const mob = g.flight!.mob, before = [g.score, g.kills, g.red, total(g.bag), g.xp];
  g.gems = [];
  let burst = 0;
  assert.ok(run(g, 10, () => { burst += g.events.filter(e => e.t === 'burst').length; return g.flight?.phase === 'back'; }));
  assert.ok(mob.length > 100 && mob.every(e => e.hp === 0));
  assert.ok(burst > 60, `nur ${burst} im Bild explodiert`);
  assert.deepEqual([g.score, g.kills, g.red, total(g.bag), g.xp], before);
});

test('Danach ist alles wieder normal, und die Welle der Flucht beginnt', () => {
  const g = start();
  assert.equal(g.wave, AREAS.city + 1);
  assert.equal(g.left, 0);
  assert.ok(run(g, 140, () => { g.life = g.maxLife; if (g.flight) g.target = 87.5; return !g.flight; }));
  assert.equal(g.view, 0);
  assert.equal(g.flights, 1);
  assert.equal(g.py, Math.round(345 * FOOT));
  assert.equal(g.wave, AREAS.city + 1);
  assert.ok(g.left > 100);
});

test('Speichern mitten in der Flucht: Beim Weiterspielen beginnt sie von vorn', () => {
  const g = start();
  chased(g);
  const again = new Game(345);
  again.load(JSON.parse(JSON.stringify(g.save())));
  assert.ok(run(again, 5, () => again.flight !== null));
  assert.equal(again.wave, g.wave);
});
