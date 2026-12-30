// Jede der sechs Währungen hat genau eine Quelle.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DROPS } from '../src/config/coins.ts';
import type { Coin } from '../src/config/coins.ts';
import { spawnBoss } from '../src/game/bosses.ts';
import { smash } from '../src/game/course.ts';
import type { Block } from '../src/game/course.ts';
import { spawnCrystal } from '../src/game/crystal.ts';
import { Game } from '../src/game/game.ts';
import { elitesIn, spawn } from '../src/game/waves.ts';
import { seeded } from './bot.ts';

const STEP = 1 / 60;
const start = () => new Game(400, {}, 'guard', seeded(1));
const lying = (g: Game, kind: Coin) => g.gems.filter(c => c.kind === kind).length;
const kill = (g: Game) => { const e = g.enemies.at(-1)!; g.hurtEnemy(e, e.hp, e.x, e.y); };
const block = (kind: 'wreck' | 'barrel' | 'crate' | 'vinePearl'): Block => ({ kind, x: 95, y: 200, half: 7, deep: 10, hp: 1, max: 1, flash: 0, look: 0, fuse: -1 });

test('Nur Elite-Zombies haben Blutphiolen, normale Zombies keine Münzen', () => {
  const g = start();
  for (const kind of ['walker', 'runner', 'carrier'] as const)
    for (let i = 0; i < 40; i++) {
      spawn(g, kind);
      kill(g);
    }
  assert.ok(g.gems.every(c => c.kind === 'red'));
  spawn(g, 'elite');
  kill(g);
  assert.equal(lying(g, 'blood'), DROPS.blood);
});

test('Jeder Boss lässt genau einen Totenschädel fallen', () => {
  const g = start();
  for (let i = 0; i < 3; i++) {
    g.gems = [];
    spawnBoss(g);
    kill(g);
    assert.equal(lying(g, 'skull'), 1);
  }
});

test('Grüne Edelsteine gibt es nur vom Kristallzombie', () => {
  const g = start();
  g.wave = 2;
  spawnCrystal(g);
  kill(g);
  assert.ok(lying(g, 'green') > 0);
  assert.equal(g.gems.length, lying(g, 'green'));
});

test('Zahnräder stecken in Wracks und Fässern, Perlen in der Hecke', () => {
  const g = start();
  smash(g, block('crate'));
  assert.equal(lying(g, 'gear'), 0);
  smash(g, block('wreck'));
  assert.equal(lying(g, 'gear'), DROPS.wreck);
  smash(g, block('barrel'));
  assert.equal(lying(g, 'gear'), DROPS.wreck + DROPS.barrel);
  smash(g, block('vinePearl'));
  assert.equal(lying(g, 'pearl'), DROPS.pearl);
});

test('Kreuze liegen nur auf dem schwereren Weg, bei jeder Kreuzung mehr', () => {
  for (const [side, crossings] of [[-1, 0], [1, 0], [-1, 2]] as const) {
    const g = start();
    g.crossings = crossings;
    g.lull = 99;
    g.x = g.target = 60;
    g.crossing = { y: g.py - 1, hard: side, more: 0.2, side: -1, turn: -1, waited: 0 };
    for (let i = 0; i < 90; i++) g.step(STEP);
    assert.equal(g.crossing, null);
    assert.equal(lying(g, 'cross') + g.bag.cross, side === -1 ? DROPS.cross + DROPS.crossMore * crossings : 0);
  }
});

test('In der Ödnis steht Schrott am Straßenrand, ab Welle 2 kommt die Elite', () => {
  const g = start();
  let scrap = 0, elite = 0;
  for (let i = 0; i < 60 * 60 && g.wave < 4; i++) {
    g.life = g.maxLife;
    g.step(STEP);
    if (g.shop) g.closeShop();
    while (g.choice) g.choose(0);
    if (g.boss) g.boss.hp = 1;
    scrap = Math.max(scrap, g.blocks.length);
    if (g.enemies.some(e => e.kind === 'elite')) elite = elite || g.wave;
    g.events.length = 0;
  }
  assert.ok(scrap > 0, 'kein Schrott');
  assert.equal(elite, 2);
  assert.equal(elitesIn(1), 0);
});
