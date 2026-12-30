// Der Unterschlupf: 23 Felder, ihre Preise und was sie in der Runde bewirken.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FLIGHT } from '../src/config/flight.ts';
import { CHARACTERS } from '../src/config/player.ts';
import { COSTS, FIELDS, SHELTER, SHELVES } from '../src/config/shelter.ts';
import { ZOMBIES } from '../src/config/zombies.ts';
import { Game } from '../src/game/game.ts';
import { auraReady } from '../src/game/gifts.ts';
import { xpFor } from '../src/game/levels.ts';
import { bite } from '../src/game/life.ts';
import { COIN_IDS, purse, total } from '../src/game/purse.ts';
import { VERSION, canInvest, invest, refund, renew, unlocked } from '../src/game/shelter.ts';
import { spawn, startWave } from '../src/game/waves.ts';
import { seeded } from './bot.ts';

const STEP = 1 / 60;
function start(perks: Record<string, number> = {}, who = 'guard', seed = 1): Game {
  const g = new Game(400, perks, who, seeded(seed));
  g.lull = 999;
  g.straight = 9999;
  return g;
}
const field = (id: string) => FIELDS.find(f => f.id === id)!;
const put = (g: Game, up = 60, hp = 1000, x = g.x) => { spawn(g, 'walker', x); return Object.assign(g.enemies.at(-1)!, { x, y: g.py - up, hp, max: hp }); };
const steps = (g: Game, seconds: number) => { for (let i = 0; i < seconds * 60; i++) { g.step(STEP); g.events.length = 0; } };

test('Sechs Kategorien mit zusammen 23 Feldern, jedes mit einem Text je Stufe', () => {
  assert.deepEqual(SHELVES.map(s => s.coin), COIN_IDS);
  assert.equal(FIELDS.length, 23);
  assert.equal(new Set(FIELDS.map(f => f.id)).size, 23);
  for (const f of FIELDS) {
    assert.equal(f.steps.length, f.costs.length, f.id);
    if (f.id !== 'chars') assert.deepEqual(f.costs, COSTS, f.id);
    for (const s of f.steps) assert.ok(s.label && !/undefined|NaN/.test(s.label + (s.sub ?? '')), `${f.id}: ${s.label}`);
  }
});

test('Investieren kostet nur die eigene Währung und geht nie über die letzte Stufe', () => {
  const coins = purse(() => 1000), perks: Record<string, number> = {}, f = field('dmg');
  for (const _ of COSTS) assert.equal(invest(f, perks, coins), true);
  assert.equal(invest(f, perks, coins), false);
  assert.equal(coins.blood, 1000 - 175);
  assert.equal(total(coins), 6000 - 175);
  assert.equal(canInvest(field('crit'), {}, purse(id => id === 'blood' ? 4 : 99)), false);
});

test('Figuren: erst nur der Wachmann, dann Mechanikerin, Streuner, Nonne und Berserker für 5, 15, 25 und 35 Schädel', () => {
  assert.deepEqual(field('chars').costs, [5, 15, 25, 35]);
  assert.deepEqual(CHARACTERS.map(c => c.id), ['guard', 'mechanic', 'drifter', 'nun', 'berserker']);
  assert.deepEqual([0, 1, 4].map(chars => unlocked({ chars }).length), [1, 2, 5]);
});

test('Alte Spielstände: Grüne Kristalle bleiben, frühere Verbesserungen werden erstattet', () => {
  assert.equal(refund({ damage: 3, heart: 1 }), 8 + 12 + 18 + 12);
  const next = renew({ best: 900, green: 40, risk: 6, perks: { damage: 2, luck: 1 } });
  assert.deepEqual([next.v, next.best, next.coins.green, total(next.coins)], [VERSION, 900, 40 + 3 + 8 + 12 + 10, 73]);
  assert.deepEqual(next.perks, {});
  assert.ok(!('green' in next));
  assert.equal(renew(next), next, 'nur einmal');
});

test('Heilige Aura fängt einen Biss ab und lädt dann neu. Die Nonne hat sie von Anfang an', () => {
  const g = start({ aura: 1 });
  bite(g, put(g, 5));
  assert.equal(g.life, g.maxLife);
  assert.equal(auraReady(g), false);
  g.invuln = 0;
  bite(g, put(g, 5));
  assert.equal(g.life, g.maxLife - ZOMBIES.bite.walker);
  assert.ok(auraReady(start({}, 'nun')) && !auraReady(start()));
  steps(g, SHELTER.aura[0]! + 1);
  assert.ok(auraReady(g));
});

test('Wiederbelebung: genau einmal, mit mehr Leben je Stufe', () => {
  for (const stage of [1, 5]) {
    const g = start({ revive: stage });
    g.life = 1;
    bite(g, put(g, 5));
    assert.equal(g.over, false);
    assert.equal(g.life, g.maxLife * SHELTER.revive[stage - 1]!);
    g.life = 1;
    bite(g, put(g, 5));
    assert.equal(g.over, true);
  }
});

test('Mehr Leben, Regeneration und Vampirismus', () => {
  assert.equal(Math.round(start({ life: 5 }).maxLife), 125);
  const regen = start({ regen: 5 });
  regen.life = 50;
  steps(regen, 10);
  assert.ok(Math.abs(regen.life - 60) < 0.2, String(regen.life));
  const vamp = start({ vamp: 5 });
  vamp.life = 50;
  for (let i = 0; i < 20; i++) vamp.hurtEnemy(put(vamp, 100, 1), 5, 95, 100);
  assert.ok(Math.abs(vamp.life - 53) < 0.01);
});

test('Mehr Schaden, kritische Treffer und explosive Leichen', () => {
  assert.ok(Math.abs(start({ dmg: 5 }).power - 1.25) < 1e-9);
  const g = start({ crit: 5 }), e = put(g, 100, 1e6);
  for (let i = 0; i < 2000; i++) g.hurtEnemy(e, 1, 95, 100);
  const mean = (1e6 - e.hp) / 2000;
  assert.ok(mean > 1.3 && mean < 1.5, String(mean));
  const boom = start({ boom: 5 });
  let blasts = 0;
  for (let i = 0; i < 400; i++) boom.hurtEnemy(put(boom, 100, 1), 5, 95, 100);
  blasts = boom.events.filter(o => o.t === 'blast').length;
  assert.ok(blasts > 70 && blasts < 130, String(blasts));
});

test('Giftaura trifft nur, wer nah ist, und wird mit jeder Stufe größer', () => {
  const g = start({ poison: 1 }), near = put(g, 20), far = put(g, 90);
  g.arms = [];
  near.speed = far.speed = 0;
  steps(g, 1);
  assert.ok(near.hp < near.max);
  assert.equal(far.hp, far.max);
  assert.ok(SHELTER.poisonNear.every((r, i, all) => !i || r > all[i - 1]!));
});

test('Perlen: Würfe, Magnet und Schatzzombies', () => {
  assert.deepEqual([start().rerolls, start({ reroll: 3 }).rerolls], [0, 6]);
  const g = start({ reroll: 1 });
  g.xp = xpFor(1);
  g.step(STEP);
  assert.equal(g.rerollChoice(), true);
  assert.equal(g.choice!.options.length, 3);
  assert.equal(g.rerolls, 1);
  const caught = (magnet: number) => { const o = start({ magnet }); o.gems.push({ kind: 'red', n: 1, x: o.x + 45, y: o.py - 9, age: 1, fly: 0 }); o.step(STEP); return o.gems[0]!.fly > 0; };
  assert.deepEqual([caught(0), caught(5)], [false, true]);
  const chests = (treasure: number) => { let n = 0; for (let seed = 1; seed <= 200; seed++) { const o = start({ treasure }, 'guard', seed); o.wave = 3; startWave(o); if (o.hoard >= 0) n++; } return n; };
  assert.equal(chests(0), 0);
  const n = chests(5);
  assert.ok(n > 55 && n < 105, String(n));
});

test('Edelsteine: mehr Erfahrung, höheres Startlevel, frühere Waffen, viertes Power-up', () => {
  const g = start({ xp: 5 });
  g.gems.push({ kind: 'red', n: 10, x: g.x, y: g.py - 9, age: 1, fly: 0.5 });
  g.step(STEP);
  assert.equal(g.xp, 15);
  const ahead = start({ start: 3 });
  ahead.step(STEP);
  while (ahead.choice) ahead.choose(0);
  assert.equal(ahead.rank, 4);
  const armed = start({ early: 5 });
  armed.rank = 2;
  armed.xp = xpFor(2);
  armed.step(STEP);
  assert.equal(armed.choice!.kind, 'weapon');
  const cards = (choice: number) => { let four = 0; for (let seed = 1; seed <= 200; seed++) { const o = start({ choice }, 'guard', seed); o.arms.push({ ...o.arms[0]!, id: 'drone' }); o.xp = xpFor(1); o.step(STEP); if (o.choice!.options.length === 4) four++; } return four / 200; };
  assert.equal(cards(0), 0);
  assert.ok(Math.abs(cards(2) - 0.5) < 0.12);
  assert.equal(cards(5), 1);
});

test('Das Buschmesser wird schneller, sonst hilft bei der Flucht nichts', () => {
  assert.ok(FLIGHT.chop / (1 + SHELTER.machete * 5) < FLIGHT.chop * 0.65);
});
