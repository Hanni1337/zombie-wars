// Was die jüngeren Waffen und Figuren besonders macht.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WEAPONS, weapon } from '../src/config/weapons.ts';
import { Game } from '../src/game/game.ts';
import { xpFor } from '../src/game/levels.ts';
import { spawn } from '../src/game/waves.ts';
import { damageOf, newArm } from '../src/game/weapons.ts';
import type { WeaponId } from '../src/game/weapons.ts';
import { seeded } from './bot.ts';

const STEP = 1 / 60;
// Ein Spiel ohne eigene Wellen, nur mit dieser Waffe
function range(id: WeaponId, perk: string | null = null): Game {
  const g = new Game(400, {}, 'guard', seeded(1));
  g.lull = 999;
  g.straight = 9999;
  g.arms = [{ ...newArm(id), perk, cool: 0 }];
  return g;
}
function put(g: Game, x: number, up: number, hp = 1000, kind: 'walker' | 'elite' = 'walker') {
  spawn(g, kind, x);
  return Object.assign(g.enemies.at(-1)!, { x, y: g.py - up, hp, max: hp });
}
const steps = (g: Game, seconds: number) => { for (let i = 0; i < seconds * 60; i++) { g.step(STEP); g.events.length = 0; } };

test('Neue Waffen gibt es erst mit der passenden Stufe im Unterschlupf, die alten sofort', () => {
  const offered = (stage: number) => {
    const seen = new Set<WeaponId>();
    for (let seed = 1; seed < 80; seed++) {
      const g = new Game(400, { weapons: stage }, 'guard', seeded(seed));
      g.rank = 5;
      g.xp = xpFor(5);
      g.step(STEP);
      assert.equal(g.choice!.kind, 'weapon');
      for (const o of g.choice!.options) seen.add((o as { id: WeaponId }).id);
    }
    return seen;
  };
  const none = offered(0), two = offered(2);
  for (const id of ['flame', 'tesla', 'grenade', 'saw', 'drone', 'turret'] as const) assert.ok(none.has(id), id);
  assert.ok([...none].every(id => !weapon(id).lock && !weapon(id).starter));
  assert.ok(two.has('chainsaw') && two.has('sniper') && !two.has('acid'));
});

test('Die Mechanikerin macht Drohne und Geschützturm stärker, sonst nichts', () => {
  const guard = new Game(400, {}, 'guard'), mechanic = new Game(400, {}, 'mechanic');
  for (const id of Object.keys(WEAPONS) as WeaponId[])
    assert.equal(damageOf(mechanic, newArm(id)) / damageOf(guard, newArm(id)), weapon(id).machine ? 1.5 : 1, id);
});

test('Das Scharfschützengewehr trifft alle in einer Reihe, daneben niemanden', () => {
  const g = range('sniper'), row = [60, 120, 200].map(up => put(g, g.x + 2, up)), beside = put(g, g.x + 40, 120, 900);
  g.step(STEP);
  assert.ok(row.every(e => e.hp < e.max));
  assert.equal(beside.hp, beside.max);
});

test('Die Kettensäge trifft rundum, aber nur aus der Nähe', () => {
  const g = range('chainsaw'), near = [put(g, g.x - 20, 5), put(g, g.x + 18, 20)], far = put(g, g.x, 100);
  g.step(STEP);
  assert.ok(near.every(e => e.hp < e.max));
  assert.equal(far.hp, far.max);
});

test('In der Säure werden Zombies langsamer und verlieren stetig Leben', () => {
  const g = range('smg'), e = put(g, 60, 200), free = put(g, 130, 200);
  g.arms = [];
  e.speed = free.speed = 25;
  g.zones.push({ kind: 'acid', x: 60, y: g.py - 190, w: 60, h: 60, life: 2, tick: 0, heat: 40 });
  const from = e.y;
  steps(g, 1);
  assert.ok(e.y - from < (free.y - from) * 0.7);
  assert.ok(e.hp < 970 && free.hp === 1000);
});

test('Zur Fackel laufen die Zombies in der Nähe und bleiben dort, solange sie brennt', () => {
  const g = range('smg'), list = [-30, 0, 30].map(d => put(g, 95 + d, 230));
  g.arms = [];
  g.flares.push({ x: 95, y: g.py - 180, life: 4, tick: 0, heat: 0, bang: 0 });
  steps(g, 3);
  for (const e of list) assert.ok(Math.abs(e.x - 95) < 22 && g.py - e.y > 80, `${e.x.toFixed()} ${(g.py - e.y).toFixed()}`);
});

test('Weihwasser trifft auch den Kristallzombie, sonst käme die Nonne nie an grüne Edelsteine', () => {
  const g = new Game(400, {}, 'nun', seeded(1));
  g.lull = 999;
  const e = put(g, g.x, 60);
  e.kind = 'crystal';
  Object.assign(e, { here: true, stay: 9 });
  steps(g, 2);
  assert.ok(e.hp < e.max - 50);
});
