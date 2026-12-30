// Der Beutel mit den sechs Währungen. Rechnet nur, kennt weder Spiel noch Seite.
import { COINS, DROPS } from '../config/coins.ts';
import type { Coin } from '../config/coins.ts';

export type Purse = Record<Coin, number>;
export const COIN_IDS = Object.keys(COINS) as Coin[];

export const purse = (count: (id: Coin) => number = () => 0): Purse => Object.fromEntries(COIN_IDS.map(id => [id, count(id)])) as Purse;
export const plus = (a: Purse, b: Purse): Purse => purse(id => a[id] + b[id]);
export const minus = (a: Purse, b: Purse): Purse => purse(id => a[id] - b[id]);
export const total = (p: Purse): number => COIN_IDS.reduce((n, id) => n + p[id], 0);
// Was von ungesicherten Funden nach dem Scheitern bleibt, zugunsten des Spielers gerundet
export const rescued = (p: Purse): Purse => purse(id => Math.ceil(p[id] * (1 - DROPS.loss)));
