// Speichern auf dem Gerät: Rekord, Einstellungen, Münzen und Verbesserungen.
import { CHARACTERS } from '../config/player.ts';
import { FEATURES } from '../config/features.ts';
import { plus, purse, rescued } from '../game/purse.ts';
import { VERSION, renew, unlocked } from '../game/shelter.ts';
import type { Purse } from '../game/purse.ts';
import type { Run } from '../online/types.ts';
import { trialWave } from './trial.ts';

const KEY = FEATURES.saveKey;
interface Store {
  v: number; // Fassung des Spielstands, siehe game/shelter.ts
  best: number;
  bestWave: number;
  muted: boolean;
  auto: boolean; // Spezialfähigkeit löst von selbst aus
  stats?: boolean; // Google Analytics erlaubt? Fehlt, solange niemand geantwortet hat
  played: boolean;
  coins: Purse; // sichere Münzen
  risk: Purse; // ungesicherte aus der laufenden Runde
  perks: Record<string, number>; // Stufen der Verbesserungen im Unterschlupf
  hints: Record<string, boolean>; // schon gezeigte Erklärungen
  who: string; // zuletzt gewählte Figur
  name: string; // für die Bestenliste, leer vor der ersten Eingabe
  player: string; // geheime Kennung dieses Geräts, siehe online/types.ts
  pending: Run | null; // bestes Ergebnis, das der Server noch nicht hat
}
export const store: Store = { v: VERSION, best: 0, bestWave: 0, muted: false, auto: true, played: false, coins: purse(), risk: purse(), perks: {}, hints: {}, who: CHARACTERS[0]!.id, name: '', player: '', pending: null };
try {
  const old = localStorage.getItem(KEY);
  if (old)
    Object.assign(store, renew(JSON.parse(old)));
  // Diese Figur gab es früher geschenkt, jetzt muss man sie freikaufen.
  if (!unlocked(store.perks).some(c => c.id === store.who))
    store.who = CHARACTERS[0]!.id;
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

// Ungesicherte Münzen stehen in store.risk. Endet die Runde, egal wie, bleibt davon ein Teil.
// Das gilt auch, wenn man neu startet oder den Browser mitten im Spiel schließt.
export function settle(): Purse {
  const back = rescued(store.risk);
  store.coins = plus(store.coins, back);
  store.risk = purse();
  persist();
  return back;
}
