// Speichern auf dem Gerät: Rekord, Einstellungen, grüne Kristalle und Verbesserungen.
import { CHARACTERS } from '../config/player.ts';
import { rescued } from '../game/game.ts';
import { trialWave } from './trial.ts';

const KEY = 'nebelstadt.v1';
interface Store {
  best: number;
  bestWave: number;
  muted: boolean;
  stats?: boolean; // Google Analytics erlaubt? Fehlt, solange niemand geantwortet hat
  played: boolean;
  green: number; // sichere grüne Kristalle
  risk: number; // ungesicherte aus der laufenden Runde
  perks: Record<string, number>; // Stufen der Verbesserungen im Unterschlupf
  hints: Record<string, boolean>; // schon gezeigte Erklärungen
  who: string; // zuletzt gewählte Figur
}
export const store: Store = { best: 0, bestWave: 0, muted: false, played: false, green: 0, risk: 0, perks: {}, hints: {}, who: CHARACTERS[0]!.id };
try {
  Object.assign(store, JSON.parse(localStorage.getItem(KEY) ?? '{}'));
}
catch { /* ohne Speicher weiterspielen */ }
export function persist(): void {
  if (trialWave)
    return;
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  }
  catch { /* dito */ }
}

// Ungesicherte grüne Kristalle stehen in store.risk. Endet die Runde, egal wie, bleibt davon ein Teil.
// Das gilt auch, wenn man neu startet oder den Browser mitten im Spiel schließt.
export function settle(): number {
  const n = rescued(store.risk);
  store.green += n;
  store.risk = 0;
  persist();
  return n;
}
