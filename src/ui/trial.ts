// Ausprobieren: ?welle=15 an die Adresse hängen, dann beginnt jede Runde bei dieser Welle.
// Die Figur ist dabei voll ausgebaut und heilt sofort, und nichts davon wird gespeichert.
import { PERKS } from '../config/shelter.ts';
import type { Game } from '../game/game.ts';

export let trialWave = Math.max(0, Math.floor(Number(new URLSearchParams(location.search).get('welle')) || 0));
export const trialPerks: Record<string, number> = Object.fromEntries(PERKS.map(p => [p.id, p.costs.length]));

export function tryFrom(wave: number): void {
  trialWave = wave;
}

export function protect(g: Game): void {
  if (trialWave)
    g.hearts = g.maxHearts;
}
