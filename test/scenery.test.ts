// Der Weg vom Sonnenuntergang in die Nacht, geprüft ohne Bild.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOOKS } from '../src/config/scenery.ts';
import { brightness, lookAt } from '../src/game/scenery.ts';

test('Bis zur tiefen Nacht in Welle 7 wird es mit jeder Welle dunkler', () => {
  for (let wave = 2; wave <= 7; wave++)
    assert.ok(brightness(lookAt(wave)) < brightness(lookAt(wave - 1)) - 0.03, `Welle ${wave} ist nicht dunkler`);
  assert.equal(lookAt(8), lookAt(7));
  assert.ok(lookAt(7).moon);
});

test('Jeder Himmel ist vollständig, und die Einträge stehen in der richtigen Reihenfolge', () => {
  assert.equal(lookAt(0), LOOKS[0]);
  LOOKS.forEach((l, i) => {
    assert.equal(l.sky.length, 9);
    if (i) assert.ok(l.from > LOOKS[i - 1]!.from);
  });
});
