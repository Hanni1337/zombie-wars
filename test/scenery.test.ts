// Der Weg vom Sonnenuntergang in die Nacht, geprüft ohne Bild.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../src/game/game.ts';
import { spawnBoss } from '../src/game/bosses.ts';
import { AREAS } from '../src/config/world.ts';
import { LOOKS } from '../src/config/scenery.ts';
import { brightness, lookAt, placeOf } from '../src/game/scenery.ts';

test('Bis zur tiefen Nacht in Welle 10 wird es mit jeder Welle dunkler', () => {
  for (let wave = 2; wave <= 10; wave++)
    assert.ok(brightness(lookAt(wave)) < brightness(lookAt(wave - 1)) - 0.02, `Welle ${wave} ist nicht dunkler`);
  assert.equal(lookAt(12), lookAt(10));
  assert.ok(lookAt(10).moon);
});

test('Die Ödnis dauert sechs Wellen, die Stadt kommt nach dem zweiten Boss', () => {
  const g = new Game(400);
  for (g.wave = 1; g.wave < 6; g.wave++) {
    g.bossCount = g.wave > 3 ? 1 : 0;
    assert.equal(placeOf(g), 'waste', `Welle ${g.wave}`);
  }
  spawnBoss(g);
  assert.equal(placeOf(g), 'waste');
  g.hurtEnemy(g.boss!, g.boss!.hp, 95, 100);
  assert.equal(placeOf(g), 'city');
  g.wave = AREAS.city;
  assert.equal(placeOf(g), 'city');
  // Die ferne Stadt am Horizont sieht man genau so lange, wie man noch draußen ist.
  for (let wave = 1; wave <= 20; wave++)
    assert.equal(!!lookAt(wave).skyline, wave < AREAS.city, `Welle ${wave}`);
});

test('Ab Welle 13 brennt die Stadt, bis Welle 16 greift das Feuer um sich', () => {
  assert.equal(AREAS.fire, 13);
  for (let wave = 1; wave < AREAS.fire; wave++) assert.equal(lookAt(wave).fire ?? 0, 0);
  const fire = [13, 14, 16].map(w => lookAt(w).fire!);
  assert.ok(0 < fire[0]! && fire[0]! < fire[1]! && fire[1]! < fire[2]!, String(fire));
  assert.ok(brightness(lookAt(13)) > brightness(lookAt(12)), 'das Feuer macht es heller');
  const [r, g, b] = lookAt(13).light;
  assert.ok(r > g * 1.5 && r > b * 1.5, 'das Licht ist rot');
});

test('Jeder Himmel ist vollständig, und die Einträge stehen in der richtigen Reihenfolge', () => {
  assert.equal(lookAt(0), LOOKS[0]);
  LOOKS.forEach((l, i) => {
    assert.equal(l.sky.length, 9);
    if (i) assert.ok(l.from > LOOKS[i - 1]!.from);
  });
});
