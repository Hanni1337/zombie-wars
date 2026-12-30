// Was die jüngeren Waffen und Figuren besonders macht.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EVOLUTIONS } from '../src/config/evolutions.ts';
import type { Evolution } from '../src/config/evolutions.ts';
import { CHARACTERS } from '../src/config/player.ts';
import { LEVELS, WEAPONS, weapon } from '../src/config/weapons.ts';
import { Game } from '../src/game/game.ts';
import { xpFor } from '../src/game/levels.ts';
import { spawn } from '../src/game/waves.ts';
import { damageOf, newArm } from '../src/game/weapons.ts';
import type { Arm, WeaponId } from '../src/game/weapons.ts';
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

test('Neue Perks: Ohne Zahnräder stehen zwei zur Wahl, mit ihnen drei', () => {
  for (const [stage, count] of [[0, 2], [1, 3], [5, 3]] as const) {
    const g = new Game(400, { perks: stage }, 'guard', seeded(2));
    g.arms[0]!.dmg = LEVELS.upsForPerk - 1;
    g.xp = xpFor(1);
    g.step(STEP);
    g.choose(0);
    assert.equal(g.choice!.kind, 'perk');
    assert.equal(g.choice!.options.length, count);
  }
});

// Bringt die zweite Waffe bis kurz vor ihren Perk und wählt ihn.
function almost(e: Evolution, stage: number): Game {
  const who = CHARACTERS.find(c => c.weapon === e.from[0])!.id, g = new Game(400, { evo: stage }, who, seeded(3));
  Object.assign(g.arms[0]!, { dmg: 4, rate: 1, perk: 'x' });
  g.arms.push({ ...newArm(e.from[1]), special: LEVELS.upsForPerk });
  g.choice = { kind: 'perk', options: [{ arm: 1, id: 'y' }] };
  g.choose(0);
  return g;
}

test('Für jede Figur gibt es eine Superwaffe. Sie entsteht, wenn beide Waffen ihren Perk haben', () => {
  assert.deepEqual(EVOLUTIONS.map(e => e.from[0]), CHARACTERS.map(c => c.weapon));
  for (const e of EVOLUTIONS) {
    assert.equal(almost(e, e.lock - 1).choice, null, 'nicht freigekauft');
    const g = almost(e, e.lock);
    assert.equal(g.choice!.kind, 'evolve');
    g.choose(0);
    assert.deepEqual(g.arms.map(a => [a.id, a.dmg, a.rate, a.special]), [[e.id, 4, 1, 4]]);
    // Sie lässt sich weiter ausbauen, auch wenn beide Waffen schon viel mitbringen.
    g.xp = xpFor(1);
    g.step(STEP);
    assert.equal(g.choice?.kind, 'power');
    const kept = almost(e, e.lock);
    kept.choose(1);
    assert.deepEqual(kept.arms.map(a => a.id), e.from);
    assert.equal(kept.choice, null);
  }
});

test('Eine Superwaffe richtet mehr an als ihre beiden Waffen zusammen', () => {
  for (const e of EVOLUTIONS) {
    const harm = (arms: Arm[]) => {
      const g = range('smg');
      g.arms = arms;
      const mob = Array.from({ length: 60 }, (_, i) => put(g, 40 + (i % 12) * 10, 20 + Math.floor(i / 12) * 38, 1e6));
      for (const o of mob) o.speed = 0;
      for (let i = 0; i < 600; i++) { g.life = g.maxLife; g.step(STEP); g.events.length = 0; }
      return mob.reduce((n, o) => n + 1e6 - o.hp, 0);
    };
    const ready = (id: WeaponId, perk: string): Arm => ({ ...newArm(id), dmg: 2, rate: 1, special: 1, perk });
    const apart = harm(e.from.map((id, i) => ready(id, e.perks[i]!))), one = harm([ready(e.id, 'evolved')]);
    assert.ok(one > apart * 1.05 && one < apart * 2, `${e.id}: ${(one / apart).toFixed(2)}-mal so viel`);
  }
});
