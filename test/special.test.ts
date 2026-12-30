// Spezialfähigkeiten der fünf Figuren.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ABILITIES, SPECIAL } from '../src/config/abilities.ts';
import { CHARACTERS } from '../src/config/player.ts';
import { Game } from '../src/game/game.ts';
import { active, chargeFor, charged, secondsOf } from '../src/game/special.ts';
import { spawn } from '../src/game/waves.ts';
import { everyOf } from '../src/game/weapons.ts';
import { seeded } from './bot.ts';

const STEP = 1 / 60;
function start(who: string, stage = 1): Game {
  const g = new Game(400, { special: stage }, who, seeded(1));
  g.lull = 999;
  g.straight = 9999;
  g.autoSpecial = false;
  g.special.charge = chargeFor(g);
  return g;
}
const put = (g: Game, x: number, up: number) => { spawn(g, 'walker', x); return Object.assign(g.enemies.at(-1)!, { x, y: g.py - up, hp: 1e5, max: 1e5 }); };

test('Jede Figur hat eine Fähigkeit. Ohne Totenschädel lädt sie nicht auf', () => {
  for (const c of CHARACTERS) assert.ok(ABILITIES[c.id], c.id);
  const g = start('guard', 0);
  assert.equal(g.useSpecial(), false);
  g.special.charge = 0;
  const e = put(g, 95, 100);
  g.hurtEnemy(e, 1e6, 95, 100);
  assert.equal(g.special.charge, 0);
});

test('Kills laden sie auf, danach löst man sie einmal aus', () => {
  const g = start('guard');
  g.special.charge = chargeFor(g) - 1;
  assert.equal(g.useSpecial(), false);
  g.hurtEnemy(put(g, 95, 100), 1e6, 95, 100);
  assert.equal(charged(g), 1);
  assert.equal(g.useSpecial(), true);
  assert.equal(g.useSpecial(), false);
});

test('Von selbst löst sie nur aus, wenn es eingestellt ist und sich lohnt', () => {
  for (const auto of [true, false]) {
    const g = start('guard');
    g.autoSpecial = auto;
    g.step(STEP);
    assert.equal(g.special.left, 0, 'niemand da');
    for (let i = 0; i < SPECIAL.crowd; i++) put(g, 40 + i * 9, 90);
    g.step(STEP);
    assert.equal(g.special.left > 0, auto);
  }
});

test('Mit jeder Stufe hält sie länger', () => {
  const [one, five] = [secondsOf(start('guard', 1)), secondsOf(start('guard', 5))];
  assert.equal(one, ABILITIES.guard!.seconds);
  assert.ok(five > one * 1.7);
});

test('Sperrfeuer schießt schneller, Raserei wirbelt rundum', () => {
  const guard = start('guard'), slow = everyOf(guard, guard.arms[0]!);
  guard.useSpecial();
  assert.ok(everyOf(guard, guard.arms[0]!) < slow / 2);
  const rage = start('berserker');
  rage.useSpecial();
  rage.step(STEP);
  let spin = false;
  for (let i = 0; i < 60; i++) { rage.step(STEP); spin ||= rage.events.some(e => e.t === 'swing' && e.spin); }
  assert.ok(spin);
});

test('Beim Rollen kann niemand zubeißen, das Geschütz schießt von allein, der Segen heilt', () => {
  const roll = start('drifter'), near = put(roll, roll.x, 8);
  roll.useSpecial();
  for (let i = 0; i < 60; i++) roll.step(STEP);
  assert.equal(roll.life, roll.maxLife);
  assert.ok(near.hp < near.max);

  const gun = start('mechanic'), target = put(gun, 95, 200);
  gun.arms = [];
  gun.useSpecial();
  for (let i = 0; i < 90; i++) gun.step(STEP);
  assert.ok(target.hp < target.max && active(gun, 'mechanic'));

  const nun = start('nun'), pushed = put(nun, 95, 60);
  nun.life = 30;
  nun.useSpecial();
  const y = pushed.y;
  for (let i = 0; i < 20; i++) nun.step(STEP);
  assert.ok(nun.life >= 30 + nun.maxLife * SPECIAL.blessing - 0.01 && pushed.y < y);
});
