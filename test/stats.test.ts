// Was an Google Analytics geht und wann überhaupt gemessen werden darf.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ANALYTICS } from '../src/config/analytics.ts';
import { Game } from '../src/game/game.ts';
import { endFacts, isReady } from '../src/stats/run.ts';

const full = { ...ANALYTICS, id: 'G-AB12CD34EF', contact: ['Erika Muster'] };

test('Gemessen wird nur mit Mess-ID und Kontakt', () => {
  assert.equal(isReady(full), true);
  assert.equal(isReady({ ...full, id: '' }), false);
  assert.equal(isReady({ ...full, id: 'UA-12345-1' }), false, 'alte Kennungen nimmt Google nicht mehr an');
  assert.equal(isReady({ ...full, contact: [] }), false);
  assert.equal(isReady({ ...full, contact: [' '] }), false);
});

test('Die eingetragene Mess-ID ist vollständig oder leer', () => {
  assert.ok(!ANALYTICS.id || isReady(ANALYTICS), 'id prüfen und contact ausfüllen');
});

test('Eine Runde meldet Ergebnis und Waffen, ein lebender Boss zählt nicht als besiegt', () => {
  const g = new Game(400, {}, 'berserker');
  Object.assign(g, { wave: 6, bossCount: 2, kills: 120, score: 900, time: 61.6 });
  g.boss = { kind: 'boss' } as Game['boss'];
  const facts = endFacts(g, 'died');
  assert.deepEqual(facts, { character: 'berserker', ending: 'died', wave: 6, rank: 1, bosses: 1, kills: 120, score: 900, seconds: 62, weapons: 'axe' });
  // Längere Texte schneidet Google ab.
  for (const value of Object.values(facts))
    assert.ok(String(value).length <= 100);
});
