// Ganze Runden im Zeitraffer: Wann kommen Flucht, Kreuzungen, Kurven und Brücken?
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AREAS } from '../src/config/world.ts';
import { BOSSES } from '../src/config/bosses.ts';
import { winding } from '../src/game/course.ts';
import { Game } from '../src/game/game.ts';
import type { Kind } from '../src/config/course.ts';
import { seeded } from './bot.ts';

interface Journey { flights: number[]; crossings: number[]; sections: { kind: Kind; wave: number }[]; wave: number }

// Mit starker Waffe und immer vollem Leben bis Welle last
function travel(seed: number, last: number): Journey {
  const g = new Game(400, { damage: 10, rate: 7 }, 'guard', seeded(seed)), out: Journey = { flights: [], crossings: [], sections: [], wave: 0 };
  let known = 0, chased = false;
  for (let i = 0; i < 60 * 1500 && g.wave <= last; i++) {
    g.life = g.maxLife;
    if (g.boss) g.boss.hp = Math.min(g.boss.hp, 1);
    if (g.flight) g.target = g.x;
    g.step(1 / 60);
    if (g.shop) g.closeShop();
    while (g.choice) g.choose(0);
    for (const e of g.events.splice(0))
      if (e.t === 'turn') out.crossings.push(g.wave + 1);
    if (g.flight && !chased) out.flights.push(g.wave);
    chased = g.flight !== null;
    for (const s of g.segments)
      if (s.id > known) {
        known = s.id;
        if (s.first && s.kind !== 'escape') out.sections.push({ kind: s.kind, wave: g.wave });
      }
    // Nichts davon darf sich in die Quere kommen.
    if (g.crossing || g.boss) assert.ok(!winding(g), `Welle ${g.wave}: Kreuzung oder Boss in einem Abschnitt`);
    assert.ok(!(g.crossing && g.flight), 'Kreuzung während der Flucht');
    if (g.crystal?.here && g.crystal.stay! > 0) assert.ok(!winding(g), `Welle ${g.wave}: Kristallzombie in einem Abschnitt`);
    if (g.flight) assert.ok(!g.boss && !g.crystal && g.enemies.every(e => e.past));
    assert.ok(g.enemies.every(e => Number.isFinite(e.x + e.y)));
  }
  out.wave = g.wave;
  return out;
}
const trips = Array.from({ length: 5 }, (_, i) => travel(i + 1, 19));

test('Alle Runden kommen durch, nichts bleibt hängen', () => {
  for (const t of trips) assert.equal(t.wave, 20);
});

test('Die erste Flucht kommt in Welle 8, 9 oder 10, danach alle 4 bis 6 Wellen', () => {
  const first = new Set(trips.map(t => t.flights[0]!)), gaps = new Set(trips.flatMap(t => t.flights.slice(1).map((w, i) => w - t.flights[i]!)));
  for (const w of first) assert.ok(w >= AREAS.city + 1 && w <= 10, `erste Flucht in Welle ${w}`);
  assert.ok(first.size > 1, 'immer dieselbe Welle');
  for (const gap of gaps) assert.ok(gap >= 4 && gap <= 6, `Abstand ${gap}`);
  assert.ok(gaps.size > 1, 'immer derselbe Abstand');
});

test('Kreuzungen gibt es in Ödnis, Stadt und brennender Stadt, nie direkt vor einer Flucht', () => {
  const area = (w: number) => w < AREAS.city ? 'Ödnis' : w < AREAS.fire ? 'Stadt' : 'Feuer';
  assert.deepEqual([...new Set(trips.flatMap(t => t.crossings.map(area)))].sort(), ['Feuer', 'Stadt', 'Ödnis']);
  for (const t of trips)
    for (const w of t.crossings) assert.ok(!t.flights.includes(w), `Welle ${w}`);
});

test('Kurven und Brücken gibt es in der Stadt und in der brennenden Stadt, in der Ödnis nicht', () => {
  for (const t of trips) {
    assert.ok(t.sections.every(s => s.wave >= AREAS.city));
    for (const [from, to] of [[AREAS.city, AREAS.fire], [AREAS.fire, 20]] as const)
      for (const kind of ['bend', 'bridge'])
        assert.ok(t.sections.some(s => s.kind === kind && s.wave >= from && s.wave < to), `${kind} fehlt zwischen Welle ${from} und ${to}`);
  }
  assert.equal(BOSSES.bossEvery * 2, AREAS.city - 1);
});
