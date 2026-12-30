// Regeln des Spiels, geprüft ohne Browser. Jeder Test baut sich seine Lage selbst.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WORLD_W } from '../src/config/world.ts';
import { PLAYER, CHARACTERS } from '../src/config/player.ts';
import { ZOMBIES } from '../src/config/zombies.ts';
import { BOSSES } from '../src/config/bosses.ts';
import { LEVELS, WEAPONS } from '../src/config/weapons.ts';
import { EPIC, LEGENDARY, LOOT, ODDS, RARITIES, WARES, wareOf } from '../src/config/loot.ts';
import { Game } from '../src/game/game.ts';
import { purse, rescued, total } from '../src/game/purse.ts';
import { spawnBoss } from '../src/game/bosses.ts';
import { spawnCrystal } from '../src/game/crystal.ts';
import { bite } from '../src/game/life.ts';
import { xpFor } from '../src/game/levels.ts';
import { available, openGate, openShop, take } from '../src/game/shop.ts';
import { spawn } from '../src/game/waves.ts';
import { newArm } from '../src/game/weapons.ts';
import type { WeaponId } from '../src/game/weapons.ts';
import { play, seeded } from './bot.ts';

const STEP = 1 / 60;
const start = (who = 'guard', perks = {}, seed = 1) => new Game(400, perks, who, seeded(seed));
// Lässt das Spiel laufen, die Figur ist dabei unverwundbar. Auswahl und Laden werden sofort beantwortet.
function run(g: Game, seconds: number, each = () => {}) {
  for (let i = 0; i < seconds * 60; i++) {
    g.invuln = 1;
    g.step(STEP);
    if (g.shop) g.closeShop();
    while (g.choice) g.choose(0);
    each();
    g.events.length = 0;
  }
}

test('Gleicher Startwert ergibt genau dieselbe Runde', () => {
  assert.deepEqual(play('guard', {}, 7), play('guard', {}, 7));
});

for (const c of CHARACTERS)
  test(`${c.name} spielt mit jeder Waffe und jedem Perk ohne Absturz`, () => {
    for (const id of Object.keys(WEAPONS) as WeaponId[])
      for (const perk of [null, ...WEAPONS[id].perks.map(p => p.id)]) {
        if (WEAPONS[id].starter && id !== c.weapon) continue;
        const g = start(c.id);
        if (id !== c.weapon) g.arms.push(newArm(id));
        Object.assign(g.arms.at(-1)!, { perk, dmg: 1, rate: 1, special: 1 });
        g.levels = { multi: 1, spread: 1, pierce: 1, blast: 1 };
        g.wave = 1;
        run(g, 15);
        assert.ok(g.kills > 0, `${id} ${perk}: kein einziger Zombie erledigt`);
        for (const e of g.enemies) assert.ok(Number.isFinite(e.x + e.y + e.hp), `${id} ${perk}: kaputte Werte`);
      }
  });

test('Jeder Biss kostet Leben, ohne Leben ist Schluss', () => {
  const g = start();
  for (let i = 0; i < Math.ceil(PLAYER.life / ZOMBIES.bite.walker); i++) {
    assert.equal(g.life, PLAYER.life - i * ZOMBIES.bite.walker);
    assert.equal(g.over, false);
    spawn(g, 'walker');
    bite(g, g.enemies.at(-1)!);
  }
  assert.equal(g.over, true);
  assert.ok(g.events.some(e => e.t === 'over'));
});

test('Ein Zombie, der daneben ankommt, kann nicht mehr von der Seite beißen', () => {
  const g = start();
  g.arms = [];
  g.lull = 99;
  spawn(g, 'walker', 40);
  g.enemies[0]!.y = g.py - 12;
  for (let i = 0; i < 120; i++) {
    g.target = 45;
    g.step(STEP);
  }
  assert.equal(g.life, PLAYER.life);
});

test('Vor dem Boss stehen drei Wellen, danach öffnet der Laden mit vier Angeboten', () => {
  const g = start('guard', { damage: 5, rate: 5 });
  let offers = 0;
  for (let i = 0; i < 60 * 200 && !offers; i++) {
    g.invuln = 1;
    if (g.boss) g.target = g.boss.x;
    g.step(STEP);
    if (g.boss) assert.equal(g.wave, BOSSES.bossEvery);
    while (g.choice) g.choose(0);
    offers = g.shop?.length ?? 0;
  }
  assert.equal(offers, LOOT.shopOffers);
  assert.equal(new Set(g.shop).size, offers, 'Angebote doppelt');
});

test('Einkaufen kostet rote Kristalle, aber keine Erfahrung', () => {
  const g = start();
  g.shop = ['damage2'];
  g.red = g.price('damage2') + 5;
  g.xp = 12;
  assert.equal(g.buy('damage2'), true);
  assert.deepEqual([g.red, g.xp, g.power], [5, 12, 1.5]);
  assert.equal(g.buy('damage2'), false, 'jedes Angebot gibt es nur einmal');
});

test('Wer zu wenig hat, kann nicht kaufen', () => {
  const g = start();
  g.shop = ['rate0'];
  g.red = g.price('rate0') - 1;
  assert.equal(g.canBuy('rate0'), 'poor');
  assert.equal(g.buy('rate0'), false);
});

test('Ungesicherte Münzen: Beim Scheitern bleibt von jeder Sorte die Hälfte, ein Boss sichert alle', () => {
  const g = start();
  g.bag.gear = 10;
  g.safe.gear = 3;
  g.bag.blood = 1;
  assert.deepEqual([g.risk.gear, g.risk.blood], [7, 1]);
  assert.deepEqual([g.kept.gear, g.kept.blood], [3 + 4, 1]);
  assert.deepEqual(rescued(purse()), purse());
  spawnBoss(g);
  g.hurtEnemy(g.boss!, g.boss!.hp, 95, 100);
  assert.equal(total(g.risk), 0);
});

test('Kristallzombie: kommt in jeder zweiten Welle, steht still und verschwindet wieder', () => {
  const g = start('guard', { damage: 8, rate: 7 }), waves = new Set<number>();
  run(g, 90, () => {
    if (g.events.some(e => e.t === 'crystal')) waves.add(g.wave);
  });
  assert.ok(waves.size > 0);
  for (const w of waves) assert.equal(w % ZOMBIES.crystalEvery, 0, `Welle ${w}`);

  const quiet = start();
  quiet.arms = [];
  quiet.lull = 99;
  quiet.wave = 2;
  spawnCrystal(quiet);
  run(quiet, ZOMBIES.crystalStay + 10);
  assert.equal(quiet.crystal, null);
  assert.equal(quiet.gems.length, 0, 'ohne Treffer keine Beute');
});

test('Auf Level 6, 9 und 18 gibt es eine neue Waffe, sonst Power-ups', () => {
  const g = start();
  for (let rank = 2; rank <= 18; rank++) {
    g.xp = xpFor(g.rank);
    g.step(STEP);
    assert.equal(g.rank, rank);
    assert.equal(g.choice!.kind, LEVELS.weaponLevels.includes(rank) ? 'weapon' : 'power', `Level ${rank}`);
    assert.equal(g.choice!.options.length, 3);
    while (g.choice) g.choose(0);
  }
  assert.equal(g.arms.length, 4);
  assert.equal(new Set(g.arms.map(a => a.id)).size, 4, 'Waffe doppelt');
});

test('Vier Power-ups auf einer Waffe schalten einen von zwei Perks frei', () => {
  const g = start();
  g.arms[0]!.dmg = LEVELS.upsForPerk - 1;
  g.xp = xpFor(1);
  g.step(STEP);
  g.choose(0);
  assert.equal(g.choice!.kind, 'perk');
  assert.equal(g.choice!.options.length, 2);
  g.choose(1);
  assert.equal(g.arms[0]!.perk, WEAPONS.smg.perks[1]!.id);
});

test('Laden, Kisten und Tore bieten nichts an, das schon voll ausgebaut ist', () => {
  const g = start();
  for (const w of WARES) if (w.max < Infinity) g.levels[w.id] = w.max;
  g.life = g.maxLife;
  assert.ok(available(g).every(w => w.max === Infinity && w.id !== 'heal'));
  openGate(g);
  assert.equal(g.gate!.options.length, 3);
});

test('Speichern und Laden: Die Runde geht mit demselben Stand am Anfang der Welle weiter', () => {
  const g = start('berserker');
  run(g, 45);
  const again = start('guard');
  again.load(JSON.parse(JSON.stringify(g.save())));
  for (const key of ['score', 'kills', 'red', 'bag', 'safe', 'xp', 'rank', 'life', 'levels', 'boost'] as const) assert.deepEqual(again[key], g[key], key);
  assert.equal(again.character.id, 'berserker');
  assert.deepEqual(again.arms, g.arms);
  assert.equal(again.wave, g.wave - 1);
  run(again, 5);
  assert.equal(again.wave, g.wave);
});

test('Die Figur bleibt auf der Straße, egal wie weit der Finger geht', () => {
  const g = start();
  for (let i = 0; i < 300; i++) {
    g.drag(500);
    g.step(STEP);
  }
  assert.ok(g.x < WORLD_W && g.x > 0);
});

test('Seltenes wird genau im Verhältnis zu seiner Stärke teurer', () => {
  for (const id of ['damage', 'rate']) {
    const worth = WARES.filter(w => w.id === id).map(w => w.gain * 100 / w.price);
    for (const n of worth) assert.ok(Math.abs(n / worth[0]! - 1) < 0.08, `${id}: ${worth}`);
  }
  assert.deepEqual(ODDS.map(row => row.reduce((a, b) => a + b, 0)), [100, 100, 100, 100, 100, 100]);
  assert.equal(ODDS[0]![LEGENDARY], 0);
});

test('Bessere Ware bringt mehr Epic und Legendary, im Laden liegt nie mehr als ein Legendary', () => {
  const count = (stage: number) => {
    const seen = RARITIES.map(() => 0);
    for (let seed = 1; seed <= 400; seed++) {
      const g = start('guard', { offer: stage }, seed);
      openShop(g);
      const list = g.shop!.map(wareOf);
      assert.equal(new Set(list.map(w => w.id)).size, LOOT.shopOffers, 'dieselbe Verbesserung doppelt');
      assert.ok(list.filter(w => w.rarity === LEGENDARY).length <= 1);
      for (const w of list) seen[w.rarity]!++;
    }
    return seen;
  };
  const [none, best] = [count(0), count(5)];
  assert.equal(none[LEGENDARY], 0);
  assert.ok(best[LEGENDARY]! > 40 && best[EPIC]! > none[EPIC]! * 4 && best[0]! < none[0]! / 2, `${none} / ${best}`);
});

test('Neu würfeln tauscht alles aus, was noch nicht gekauft ist, und verbraucht einen Wurf', () => {
  const g = start();
  openShop(g);
  assert.equal(g.rerollShop(), false, 'ohne Perlen kein Wurf');
  g.rerolls = 1;
  g.red = 999;
  const bought = g.shop![2]!;
  g.buy(bought);
  assert.equal(g.rerollShop(), true);
  assert.ok(g.shop!.includes(bought) && g.shop!.length === LOOT.shopOffers);
  assert.equal(g.rerolls, 0);
});

test('Epic und Legendary: Jeder 10. und jeder 4. Schuss explodiert', () => {
  for (const [key, every] of [['bang3', 10], ['bang4', 4]] as const) {
    const g = start();
    g.lull = 999;
    g.straight = 9999;
    take(g, key);
    spawn(g, 'walker', 95);
    Object.assign(g.enemies[0]!, { hp: 1e6, max: 1e6, speed: 0, y: g.py - 100 });
    const from = g.arms[0]!.count;
    let blasts = 0;
    for (let i = 0; i < 300; i++) { g.step(STEP); blasts += g.events.filter(e => e.t === 'blast').length; g.events.length = 0; }
    assert.equal(blasts, Math.floor(g.arms[0]!.count / every) - Math.floor(from / every));
  }
  const g = start();
  take(g, 'bang4');
  assert.ok(!available(g).some(w => w.id === 'bang'), 'nur einmal pro Runde');
});
