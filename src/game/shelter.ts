// Regeln des Unterschlupfs: was der nächste Schritt kostet und was man schon hat. Kennt weder Spiel noch Seite.
import { CHARACTERS } from '../config/player.ts';
import type { Character } from '../config/player.ts';
import { FIELDS } from '../config/shelter.ts';
import type { Field } from '../config/shelter.ts';
import { purse } from './purse.ts';
import type { Purse } from './purse.ts';

type Perks = Record<string, number>;
export const stageOf = (f: Field, perks: Perks): number => Math.min(f.costs.length, perks[f.id] ?? 0);
export const isFull = (f: Field, perks: Perks): boolean => stageOf(f, perks) >= f.costs.length;
export const canInvest = (f: Field, perks: Perks, coins: Purse): boolean => !isFull(f, perks) && coins[f.coin] >= f.costs[stageOf(f, perks)]!;

// Kauft die nächste Stufe, wenn das Geld reicht.
export function invest(f: Field, perks: Perks, coins: Purse): boolean {
  if (!canInvest(f, perks, coins))
    return false;
  const stage = stageOf(f, perks);
  coins[f.coin] -= f.costs[stage]!;
  perks[f.id] = stage + 1;
  return true;
}

export const improvable = (perks: Perks, coins: Purse): boolean => FIELDS.some(f => canInvest(f, perks, coins));
export const unlocked = (perks: Perks): Character[] => CHARACTERS.slice(0, 1 + (perks.chars ?? 0));

// ---- Spielstände von vor den sechs Währungen ----
// Damals kaufte man mit grünen Kristallen andere Verbesserungen. Was sie gekostet haben, kommt zurück.
const OLD: Record<string, number[]> = {
  heart: [12, 40], rate: [8, 14, 24, 38, 56, 80, 110], damage: [8, 12, 18, 27, 40, 58, 82, 112, 150, 200], magnet: [6, 12, 22, 36], luck: [10, 20, 35, 55], haggle: [10, 24, 45],
};
export function refund(perks: Perks): number {
  return Object.entries(perks).reduce((n, [id, have]) => n + (OLD[id] ?? []).slice(0, have).reduce((a, b) => a + b, 0), 0);
}
export const VERSION = 2;
export function renew<T extends { v?: number; green?: number; risk?: unknown; perks?: Perks }>(old: T): Omit<T, 'green' | 'risk' | 'perks'> & { v: number; coins: Purse; risk: Purse; perks: Perks } {
  if (old.v === VERSION)
    return old as never;
  const { green = 0, risk, perks = {}, ...rest } = old, back = green + Math.ceil((typeof risk === 'number' ? risk : 0) / 2) + refund(perks);
  return { ...rest, v: VERSION, coins: purse(id => id === 'green' ? back : 0), risk: purse(), perks: {} };
}
