// Regeln der zufälligen Straße und der Flucht (FEATURES.course).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FEATURES } from '../src/config/features.ts';
import { FLIGHT } from '../src/config/flight.ts';
import { CHARACTERS } from '../src/config/player.ts';
import { shapeOf } from '../src/game/course.ts';
import { progress } from '../src/game/flight.ts';
import { Game } from '../src/game/game.ts';
import { seeded } from './bot.ts';

const STEP = 1 / 60;
FEATURES.course = true;
FLIGHT.first = 1;

function run(g: Game, seconds: number, each: () => boolean | void) {
  for (let i = 0; i < seconds * 60; i++) {
    g.step(STEP);
    if (each()) return true;
    g.events.length = 0;
  }
  return false;
}
const start = (who = 'guard', seed = 1) => new Game(345, {}, who, seeded(seed));
const chased = (g: Game) => assert.ok(run(g, 20, () => g.flight?.phase === 'run'), 'keine Flucht');

// Gräbt stur geradeaus und meldet, wie lange die Flucht gedauert hat.
function dig(who: string, seed: number, prepare: (g: Game) => void = () => {}): number {
  const g = start(who, seed);
  prepare(g);
  g.load(JSON.parse(JSON.stringify({ ...g.save(), wave: 1 })));
  chased(g);
  const from = g.time;
  assert.ok(run(g, 120, () => { g.hearts = 3; g.target = 87.5; return g.flight?.phase === 'boom'; }), `${who} kommt nicht durch`);
  return g.time - from;
}
const mean = (n: number[]) => n.reduce((a, b) => a + b, 0) / n.length;
const seeds = [1, 2, 3, 4, 5, 6];

test('Ausgeschaltet bleibt alles beim Alten', () => {
  FEATURES.course = false;
  const g = start();
  run(g, 20, () => {});
  FEATURES.course = true;
  assert.equal(g.segments.length + g.blocks.length, 0);
  assert.equal(g.flight, null);
});

test('Harte Steine halten genau doppelt so viel aus wie weiche', () => {
  const g = start(), of = (kind: string) => g.blocks.find(b => b.kind === kind)!.max;
  assert.ok(Math.abs(of('hard') / of('rubble') - 2) < 1e-9);
});

for (const { id } of CHARACTERS)
  test(`Die erste Flucht dauert rund 30 Sekunden: ${id}`, () => {
    const t = mean(seeds.map(s => dig(id, s)));
    assert.ok(t > 24 && t < 38, `${t.toFixed(1)} s`);
  });

// Ausbau, wie man ihn vor der zweiten oder dritten Flucht haben kann
const builds: [string, string, (g: Game) => void][] = [
  ['guard', 'Schaden und Tempo', g => Object.assign(g.arms[0]!, { dmg: 2, rate: 2 })],
  ['guard', 'Doppellauf', g => { g.levels.multi = 1; }],
  ['guard', 'Splitter', g => { g.levels.blast = 2; }],
  ['guard', 'Streuung', g => { g.levels.spread = 1; }],
  ['guard', 'Sprengmunition', g => Object.assign(g.arms[0]!, { dmg: 2, rate: 2, perk: 'burst' })],
  ['berserker', 'Schaden und Tempo', g => Object.assign(g.arms[0]!, { dmg: 2, rate: 2 })],
  ['drifter', 'Splitter', g => { g.levels.blast = 2; }],
];
for (const [who, name, prepare] of builds)
  test(`Aufrüsten macht die Flucht weder viel kürzer noch länger: ${who}, ${name}`, () => {
    const ratio = mean(seeds.map(s => dig(who, s, prepare))) / mean(seeds.map(s => dig(who, s)));
    assert.ok(ratio > 0.75 && ratio < 1.25, `Faktor ${ratio.toFixed(2)}`);
  });

test('Jede Flucht ist länger als die davor, bis zur Höchstlänge', () => {
  const rows = Array.from({ length: 12 }, (_, flights) => shapeOf({ flights }).rows);
  rows.forEach((n, i) => assert.ok(i === 0 || n > rows[i - 1]! || n === FLIGHT.rowsMax));
  assert.equal(rows.at(-1), FLIGHT.rowsMax);
});

test('Die Horde bleibt immer sichtbar und rennt zuletzt kurz vor dem Ausgang los', () => {
  const g = start(), at: number[] = [];
  chased(g);
  run(g, 120, () => {
    g.hearts = 3;
    if (g.flight!.phase !== 'run') return true;
    assert.ok(g.flight!.front <= g.py + FLIGHT.gap + 1 && g.flight!.front < g.h);
    for (const e of g.events) if (e.t === 'sprint') at.push(progress(g));
  });
  assert.equal(at.length, FLIGHT.sprints);
  assert.ok(at.at(-1)! > 0.8);
});

test('Wer eingeholt wird, verliert ein Herz und bekommt Luft', () => {
  const g = start();
  chased(g);
  g.arms = [{ ...g.arms[0]!, cool: 1e9 }];
  const hearts = g.hearts;
  assert.ok(run(g, 60, () => g.events.some(e => e.t === 'caught')));
  assert.equal(g.hearts, hearts - 1);
  assert.ok(g.flight!.front - g.py > FLIGHT.bite - 5);
});

test('Gegen einen Stein drücken dreht die Figur, loslassen dreht sie zurück', () => {
  const g = start();
  chased(g);
  assert.ok(run(g, 20, () => { g.target = g.x; return g.blocks.some(b => b.hp > 0 && b.y > g.py - 7 && b.y - b.deep < g.py - 4 && b.x > g.x); }));
  assert.ok(run(g, 2, () => { g.drag(6); return g.aim === 1; }));
  g.release();
  g.step(STEP);
  assert.equal(g.aim, 0);
});

test('Danach ist alles wieder normal, die nächste Flucht kommt nach zwei bis drei Wellen', () => {
  const g = start();
  assert.ok(run(g, 140, () => { g.hearts = 3; if (g.flight) g.target = 87.5; return !g.flight; }));
  assert.equal(g.view, 0);
  assert.equal(g.flights, 1);
  assert.equal(g.py, start().py);
  assert.ok(g.nextFlight - g.wave - 1 >= FLIGHT.every[0]! && g.nextFlight - g.wave - 1 <= FLIGHT.every[1]!);
});
