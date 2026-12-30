// Regeln der Kreuzungen: wann sie kommen, wie man wählt und was der schwerere Weg bedeutet.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AREAS, CROSSING, RUSH, SCROLL, WORLD_W } from '../src/config/world.ts';
import { BOSSES } from '../src/config/bosses.ts';
import { WAVES } from '../src/config/waves.ts';
import { ZOMBIES } from '../src/config/zombies.ts';
import { Game } from '../src/game/game.ts';
import { spawn, toughness } from '../src/game/waves.ts';
import { seeded } from './bot.ts';

const STEP = 1 / 60;
const LEFT = 60, RIGHT = 130;

// Spielt unverwundbar mit starker Waffe. each läuft nach jedem Schritt, bevor die Ereignisse verschwinden.
function run(g: Game, seconds: number, each: () => boolean | void = () => {}) {
  for (let i = 0; i < seconds * 60; i++) {
    g.invuln = 1;
    if (g.boss) g.boss.hp = Math.min(g.boss.hp, 1);
    g.step(STEP);
    if (g.shop) g.closeShop();
    while (g.choice) g.choose(0);
    if (each()) return;
    g.events.length = 0;
  }
}

// Ein Spiel kurz vor seiner ersten Kreuzung, ohne Zombies
function atCrossing(x: number, seed = 1): Game {
  const g = new Game(400, {}, 'guard', seeded(seed));
  g.wave = CROSSING.first - 1;
  g.bossCount = 1;
  g.lull = 0;
  g.x = g.target = x;
  g.step(STEP);
  assert.ok(g.crossing, 'keine Kreuzung');
  return g;
}

test('Die erste Kreuzung kommt vor Welle 5, danach alle 3 bis 5 Wellen, nie zwischen Welle und Boss', () => {
  const gaps = new Set<number>();
  for (let seed = 1; seed <= 6; seed++) {
    const g = new Game(400, { damage: 10, rate: 7 }, 'guard', seeded(seed)), before: number[] = [];
    let boss = 0;
    run(g, 700, () => {
      for (const e of g.events) {
        if (e.t === 'turn') {
          before.push(g.wave + 1);
          assert.ok(g.wave % BOSSES.bossEvery || boss === g.wave / BOSSES.bossEvery, `Boss nach Welle ${g.wave} übersprungen`);
        }
        if (e.t === 'bank') boss++;
      }
      // Wellen im Zeitraffer: Es geht hier nur um die Reihenfolge.
      if (g.left > 20) g.left = 20;
      return g.wave > 22;
    });
    assert.equal(before[0], CROSSING.first);
    assert.ok(before.length >= 4);
    before.slice(1).forEach((w, i) => gaps.add(w - before[i]!));
  }
  assert.deepEqual([...gaps].sort(), [3, 4, 5]);
});

for (const [name, x, side] of [['links', LEFT, -1], ['rechts', RIGHT, 1]] as const)
  test(`Wer ${name} steht, biegt ${name} ab`, () => {
    const g = atCrossing(x);
    let turned = 0;
    run(g, 20, () => {
      for (const e of g.events) if (e.t === 'turn') turned = e.side;
      return !g.crossing;
    });
    assert.equal(turned, side);
  });

test('Genau in der Mitte zählt die letzte Seite', () => {
  const g = atCrossing(RIGHT);
  g.target = g.x = WORLD_W / 2;
  run(g, 20, () => g.crossing!.turn >= 0);
  assert.equal(g.crossing!.side, 1);
});

test('Nur auf dem schwereren Weg kommen mehr und zähere Zombies: erst 20 %, dann 30 %, dann 40 %', () => {
  const want = [0.2, 0.3, 0.4];
  for (const crossings of [0, 1, 2])
    for (const hard of [true, false]) {
      const g = atCrossing(LEFT);
      g.crossings = crossings;
      g.crossing = null;
      g.step(STEP);
      assert.ok(Math.abs(g.crossing!.more - want[crossings]!) < 1e-9);
      g.crossing!.hard = hard ? -1 : 1;
      run(g, 20, () => g.left > 0);
      const usual = WAVES.waveSize + WAVES.waveSizeGrow * g.wave;
      const factor = hard ? 1 + want[crossings]! : 1;
      assert.equal(g.left, Math.round(usual * factor));
      spawn(g, 'walker');
      assert.equal(g.enemies.at(-1)!.max, Math.round(ZOMBIES.walkerHp * toughness(g) * factor));
    }
});

test('Solange noch Zombies kommen, wartet die Kreuzung vor der Figur', () => {
  const g = atCrossing(LEFT);
  g.arms = [];
  spawn(g, 'walker', RIGHT);
  g.enemies[0]!.speed = 0;
  run(g, 20);
  assert.ok(Math.abs(g.crossing!.y - (g.py - CROSSING.hold)) < 0.01);
  assert.ok(g.road < 0.01);
  g.enemies = [];
  run(g, 3);
  assert.equal(g.crossing, null);
});

test('Ist die Straße leer, rennt die Figur zur Kreuzung', () => {
  const g = atCrossing(LEFT);
  run(g, 1);
  assert.ok(g.road > SCROLL * RUSH * 0.95);
});

test('Beim Abbiegen geht keine Beute verloren und keine Waffe feuert', () => {
  const g = atCrossing(LEFT);
  run(g, 20, () => g.crossing!.y > g.py - 8);
  g.gems.push({ kind: 'gear', n: 1, x: RIGHT, y: 120, age: 0, fly: 0 });
  g.items.push({ id: 'damage0', x: RIGHT, y: 120, age: 0 });
  let shots = 0;
  run(g, 5, () => {
    if (g.crossing && g.crossing.turn > 0) shots += g.events.filter(e => e.t === 'shot').length;
    return !g.crossing && !g.gems.length;
  });
  assert.equal(shots, 0);
  assert.equal(g.level('damage'), 1);
  assert.equal(g.bag.gear, 1);
});

test('Speichern merkt sich den Weg und die nächste Kreuzung', () => {
  const g = atCrossing(LEFT);
  g.crossing!.hard = -1;
  run(g, 20, () => !g.crossing);
  const again = new Game(400);
  again.load(JSON.parse(JSON.stringify(g.save())));
  assert.deepEqual([again.extra, again.crossings, again.nextCrossing], [CROSSING.harder, 1, g.nextCrossing]);
});

test('Nach dem letzten Boss der Ödnis rennt die Figur in die Stadt, bevor Welle 7 beginnt', () => {
  const g = new Game(400, { damage: 10, rate: 7 }, 'guard', seeded(3));
  const ran: Record<number, number> = {};
  run(g, 400, () => {
    // Zur Kreuzung rennt sie auch, das zählt hier nicht.
    if (!g.crossing && g.road > SCROLL * 2) ran[g.wave] = (ran[g.wave] ?? 0) + STEP;
    return g.wave === AREAS.city;
  });
  assert.equal(g.wave, AREAS.city);
  assert.deepEqual(Object.keys(ran), [String(AREAS.city - 1)]);
  assert.ok(ran[AREAS.city - 1]! > 1.5, `nur ${ran[AREAS.city - 1]} Sekunden gerannt`);
});

test('Ein Zombie, den Blitze immer wieder lähmen, hält die Kreuzung nicht ewig auf', () => {
  const g = atCrossing(LEFT);
  g.arms = [];
  spawn(g, 'walker', RIGHT);
  let turned = false;
  run(g, CROSSING.wait + 20, () => {
    for (const e of g.enemies) if (!e.past && e.y > 100) e.freeze = 0.5;
    turned ||= (g.crossing?.turn ?? -1) >= 0;
  });
  assert.ok(turned);
});
