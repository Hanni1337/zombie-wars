// Upgrades für diese Runde: Laden nach dem Boss und Tore.
import { ROAD_L, ROAD_R } from '../config/world.ts';
import { BOUNTY, EPIC, LEGENDARY, LOOT, ODDS, WARES, wareOf } from '../config/loot.ts';
import type { Ware } from '../config/loot.ts';
import { PLAYER } from '../config/player.ts';
import { SHELTER } from '../config/shelter.ts';
import { clamp } from './math.ts';
import type { Game } from './game.ts';

// Was es gerade zu holen gibt
export function available(g: Game): Ware[] {
  return WARES.filter(w => (w.rarity < EPIC ? g.level(w.id) < w.max : g.level(w.id) < w.rarity - EPIC + 1) && !(w.id === 'heal' && g.life >= g.maxLife));
}

// Zieht eine Ware: erst die Seltenheit, dann eine passende. Gibt es dort keine mehr, wird neu gezogen.
export function draw(g: Game, pool: Ware[], most = LEGENDARY): Ware | undefined {
  const odds = ODDS[Math.min(ODDS.length - 1, g.perk('offer'))]!;
  for (let n = 0; n < 40; n++) {
    let x = g.rnd() * 100, r = 0;
    while (r < LEGENDARY && x >= odds[r]!) x -= odds[r++]!;
    const fit = pool.filter(w => w.rarity === Math.min(r, most));
    if (fit.length) return fit[Math.floor(g.rnd() * fit.length)];
  }
  const rest = pool.filter(w => w.rarity <= Math.min(most, EPIC - 1));
  return rest[Math.floor(g.rnd() * rest.length)];
}

// Füllt den Laden auf. keep: was schon gekauft ist und stehen bleibt
function stock(g: Game, keep: string[]) {
  const offers = [...keep], ids = () => offers.map(k => wareOf(k).id);
  // Wer verletzt ist, findet immer einen Verband.
  if (g.life < g.maxLife * 0.7 && !ids().includes('heal'))
    offers.push('heal0');
  while (offers.length < LOOT.shopOffers) {
    // Höchstens ein Legendary pro Besuch
    const rich = offers.some(k => wareOf(k).rarity === LEGENDARY), pool = available(g).filter(w => !ids().includes(w.id) && !(rich && w.rarity === LEGENDARY));
    const w = draw(g, pool);
    if (!w) break;
    offers.push(w.key);
  }
  g.shop = offers;
}

export function openShop(g: Game) {
  g.sold = [];
  stock(g, []);
  g.events.push({ t: 'shop' });
}

// Neu würfeln: Alles, was noch nicht gekauft ist, wird ausgetauscht.
export function rerollShop(g: Game): boolean {
  if (!g.shop || g.rerolls <= 0 || g.sold.length >= g.shop.length)
    return false;
  g.rerolls--;
  stock(g, g.sold);
  return true;
}

export function price(g: Game, key: string) {
  const w = wareOf(key), step = w.id === 'heal' ? g.bossCount - 1 : w.rarity < EPIC ? g.level(w.id) : 0;
  return Math.round(w.price * (1 + LOOT.priceGrow * step) * (1 - SHELTER.perkHaggle * g.perk('haggle')));
}

// 'sold': hier schon gekauft, 'full': mehr geht nicht, 'poor': zu wenig rote Kristalle, 'ok': kaufbar
export function canBuy(g: Game, key: string) {
  return g.sold.includes(key) ? 'sold' : !available(g).some(w => w.key === key) ? 'full' : g.red < price(g, key) ? 'poor' : 'ok';
}

export function buy(g: Game, key: string) {
  if (!g.shop?.includes(key) || canBuy(g, key) !== 'ok')
    return false;
  g.red -= price(g, key);
  take(g, key);
  g.sold.push(key);
  return true;
}

// ---- Tore: eins von dreien, indem man hindurchläuft ----
export function openGate(g: Game) {
  g.gateCount++;
  const pool = available(g).filter(w => w.rarity < EPIC);
  const options: string[] = [];
  while (options.length < 3 && pool.length)
    options.push(pool.splice(Math.floor(g.rnd() * pool.length), 1)[0]!.key);
  while (options.length < 3)
    options.push(BOUNTY.key);
  g.gate = { y: g.horizon + 6, options, chosen: -1, fade: 1 };
  g.events.push({ t: 'gate' });
}

export function slotAt(x: number) {
  return clamp(Math.floor((x - ROAD_L) / ((ROAD_R - ROAD_L) / 3)), 0, 2);
}

export function moveGate(g: Game, dt: number) {
  const gate = g.gate;
  if (!gate)
    return;
  gate.y += LOOT.gateSpeed * g.stretch * dt;
  if (gate.chosen < 0 && gate.y >= g.py - 2) {
    gate.chosen = slotAt(g.x);
    const id = gate.options[gate.chosen]!;
    take(g, id);
    g.events.push({ t: 'upgrade', id, slot: gate.chosen });
  }
  if (gate.chosen >= 0) {
    gate.fade -= dt * 1.8;
    if (gate.fade <= 0)
      g.gate = null;
  }
}

export function take(g: Game, key: string) {
  const w = wareOf(key);
  if (w.id === 'heal')
    g.heal(g.maxLife * PLAYER.bandage);
  else if (w.id === 'bounty')
    g.score += LOOT.bounty;
  else {
    g.levels[w.id] = w.rarity < EPIC ? g.level(w.id) + 1 : w.rarity - EPIC + 1;
    if (w.id === 'damage' || w.id === 'rate')
      g.boost[w.id] += w.gain;
  }
}
