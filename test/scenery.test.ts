// Der Weg vom Sonnenuntergang in die Nacht, geprüft ohne Bild.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../src/game/game.ts';
import { spawnBoss } from '../src/game/bosses.ts';
import { LOOKS } from '../src/config/scenery.ts';
import { brightness, lookAt, placeOf } from '../src/game/scenery.ts';

test('Bis zur tiefen Nacht in Welle 7 wird es mit jeder Welle dunkler', () => {
  for (let wave = 2; wave <= 7; wave++)
    assert.ok(brightness(lookAt(wave)) < brightness(lookAt(wave - 1)) - 0.03, `Welle ${wave} ist nicht dunkler`);
  assert.equal(lookAt(8), lookAt(7));
  assert.ok(lookAt(7).moon);
});

test('Die Runde beginnt in der Ödnis, die Stadt kommt erst nach dem ersten Boss', () => {
  const g = new Game(400);
  g.wave = 3;
  assert.equal(placeOf(g), 'waste');
  spawnBoss(g);
  assert.equal(placeOf(g), 'waste');
  g.hurtEnemy(g.boss!, g.boss!.hp, 95, 100);
  assert.equal(placeOf(g), 'city');
  g.wave = 4;
  assert.equal(placeOf(g), 'city');
});

test('Ab Welle 15 brennt die Stadt, bis Welle 18 greift das Feuer um sich', () => {
  assert.equal(lookAt(14).fire ?? 0, 0);
  const fire = [15, 16, 18].map(w => lookAt(w).fire!);
  assert.ok(0 < fire[0]! && fire[0]! < fire[1]! && fire[1]! < fire[2]!, String(fire));
  assert.ok(brightness(lookAt(15)) > brightness(lookAt(14)), 'das Feuer macht es heller');
  const [r, g, b] = lookAt(15).light;
  assert.ok(r > g * 1.5 && r > b * 1.5, 'das Licht ist rot');
});

test('Jeder Himmel ist vollständig, und die Einträge stehen in der richtigen Reihenfolge', () => {
  assert.equal(lookAt(0), LOOKS[0]);
  LOOKS.forEach((l, i) => {
    assert.equal(l.sky.length, 9);
    if (i) assert.ok(l.from > LOOKS[i - 1]!.from);
  });
});
