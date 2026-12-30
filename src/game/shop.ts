// Upgrades für diese Runde: Laden nach dem Boss und Tore.
import { ROAD_L, ROAD_R } from '../config/world.ts';
import { LOOT, UPGRADES } from '../config/loot.ts';
import { PLAYER } from '../config/player.ts';
import { SHELTER } from '../config/shelter.ts';
import { clamp } from './math.ts';
import type { Game } from './game.ts';

// Upgrades, die es gerade zu holen gibt
export function available(g: Game) {
  return UPGRADES.filter(u => u.id !== 'bounty' && g.level(u.id) < u.max && !(u.id === 'heal' && g.life >= g.maxLife));
}

export function openShop(g: Game) {
  const pool = available(g), offers: string[] = [];
  // Wer verletzt ist, findet immer einen Verband.
  const heal = pool.findIndex(u => u.id === 'heal');
  if (heal >= 0 && g.life < g.maxLife * 0.7)
    offers.push(pool.splice(heal, 1)[0]!.id);
  while (offers.length < LOOT.shopOffers && pool.length)
    offers.push(pool.splice(Math.floor(g.rnd() * pool.length), 1)[0]!.id);
  g.shop = offers;
  g.sold = [];
  g.events.push({ t: 'shop' });
}

export function price(g: Game, id: string) {
  const u = UPGRADES.find(o => o.id === id)!, step = id === 'heal' ? g.bossCount - 1 : g.level(id);
  return Math.round(u.price * (1 + LOOT.priceGrow * step) * (1 - SHELTER.perkHaggle * g.perk('haggle')));
}

// 'sold': hier schon gekauft, 'full': mehr geht nicht, 'poor': zu wenig rote Kristalle, 'ok': kaufbar
export function canBuy(g: Game, id: string) {
  return g.sold.includes(id) ? 'sold' : !available(g).some(u => u.id === id) ? 'full' : g.red < price(g, id) ? 'poor' : 'ok';
}

export function buy(g: Game, id: string) {
  if (!g.shop?.includes(id) || canBuy(g, id) !== 'ok')
    return false;
  g.red -= price(g, id);
  take(g, id);
  g.sold.push(id);
  return true;
}

// ---- Tore: eins von dreien, indem man hindurchläuft ----
export function openGate(g: Game) {
  g.gateCount++;
  const pool = available(g);
  const options: string[] = [];
  while (options.length < 3 && pool.length)
    options.push(pool.splice(Math.floor(g.rnd() * pool.length), 1)[0]!.id);
  while (options.length < 3)
    options.push('bounty');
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

export function take(g: Game, id: string) {
  if (id === 'heal')
    g.heal(g.maxLife * PLAYER.bandage);
  else if (id === 'bounty')
    g.score += LOOT.bounty;
  else
    g.levels[id] = g.level(id) + 1;
}
