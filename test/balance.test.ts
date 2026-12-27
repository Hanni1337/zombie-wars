// Hält die Vorgabe aus docs/anforderungen.md fest: Die allererste Runde schafft den ersten Boss
// und endet kurz danach. Schlägt das hier fehl, hat eine Änderung das Spiel spürbar leichter oder schwerer gemacht.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARACTERS } from '../src/config/player.ts';
import { median, play } from './bot.ts';

for (const c of CHARACTERS)
  test(`Erste Runde: ${c.name} besiegt den ersten Boss und scheitert in Welle 4 bis 6`, () => {
    const runs = Array.from({ length: 10 }, (_, i) => play(c.id, {}, i + 1, { reaction: i % 2 ? 8 : 14, crystals: i % 4 === 0 }));
    const first = runs.filter(r => r.bosses > 0).length, wave = median(runs.map(r => r.wave));
    assert.ok(first >= 8, `nur ${first} von 10 schaffen den ersten Boss`);
    assert.ok(wave >= 4 && wave <= 6, `die mittlere Runde endet in Welle ${wave}`);
  });
