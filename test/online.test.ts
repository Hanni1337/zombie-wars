// Regeln der Bestenliste: welche Namen gehen und welche Ergebnisse der Server glaubt.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ONLINE } from '../src/config/online.ts';
import { CHARACTERS } from '../src/config/player.ts';
import { isFair, isRun } from '../src/online/fair.ts';
import { nameProblem, tidy } from '../src/online/name.ts';
import type { Run } from '../src/online/types.ts';
import { play } from './bot.ts';

test('Gewöhnliche Namen gehen', () => {
  for (const name of ['Jo', 'Zoë', 'Max 2', 'Dr. Müller', 'x-ray_9', 'Ignazio', 'Marschall', 'Ashitaka', 'Örsi'])
    assert.equal(nameProblem(tidy(name)), '', name);
});

test('Schimpfwörter fallen auf, auch verkleidet', () => {
  for (const name of ['Hitler', 'H1tl3r', 'xx f.u.c.k', 'Arsch', 'der Arsch', 'Nazi', 'N4zi 88', 'Scheiße'])
    assert.notEqual(nameProblem(tidy(name)), '', name);
});

test('Zu kurz, zu lang, unsichtbar oder mit Sonderzeichen geht nicht', () => {
  for (const name of ['', ' ', 'a', 'a'.repeat(ONLINE.nameMax + 1), '\u200b\u200b\u200b', '<b>Max</b>', '...'])
    assert.notEqual(nameProblem(tidy(name)), '', JSON.stringify(name));
  assert.equal(tidy('  Max   Power '), 'Max Power');
});

const PERKS: Record<string, number>[] = [{}, { damage: 3, rate: 2, heart: 1 }, { damage: 7, rate: 5, heart: 2, magnet: 2, luck: 2, haggle: 1 }];
const run = (who: string, perks: Record<string, number>, seed: number): Run => {
  const { wave, score, kills, bosses, seconds } = play(who, perks, seed, { maxWave: 30, crystals: seed % 2 === 0, path: 'hard' });
  return { wave, score, kills, bosses, seconds, who };
};

test('Ehrlich gespielte Runden kommen durch, vom Anfänger bis zum Profi', () => {
  for (const c of CHARACTERS)
    for (const perks of PERKS)
      for (let seed = 1; seed <= 2; seed++) {
        const r = run(c.id, perks, seed);
        assert.ok(isRun(r) && isFair(r), JSON.stringify(r));
      }
});

test('Erfundene Ergebnisse fallen auf', () => {
  const real = run('guard', PERKS[0]!, 1);
  assert.ok(isFair(real));
  for (const [what, lie] of Object.entries({
    'zu viele Punkte': { score: 1e9 },
    'Punkte ohne Abschüsse': { kills: 0, score: real.score },
    'zu viele Abschüsse': { kills: 1e6, score: 1e7 },
    'zu schnell': { seconds: 5 },
    'Welle 50 ohne Bosse': { wave: 50 },
    'zu lange': { seconds: 1e6 },
    'Welle ohne Ende': { wave: 1e12, bosses: 3e11, seconds: 100 },
  }))
    assert.ok(!isFair({ ...real, ...lie }), what);
  for (const broken of [null, 'x', {}, { ...real, score: '5' }, { ...real, kills: 1.5 }, { ...real, seconds: NaN }, { ...real, who: 'admin' }])
    assert.ok(!isRun(broken), JSON.stringify(broken));
});
