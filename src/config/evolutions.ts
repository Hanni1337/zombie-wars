// Was der Unterschlupf mit Zahnrädern zusätzlich ins Spiel bringt: Perks, die auf jede Waffe passen, und Superwaffen.
import type { WeaponId } from '../game/weapons.ts';
import { percent } from './text.ts';

// ---- Neue Perks: Bekommt eine Waffe ihren Perk, steht zusätzlich einer von diesen zur Wahl ----
export const EXTRA = {
  double: 3, // Doppelschlag: jeder wievielte Angriff sitzt gleich zweimal
  calm: 0.6, // Ruhige Hand: Zuschlag auf den Schaden im Stehen ...
  calmAfter: 0.4, // ... nach so vielen Sekunden
  crowd: 0.006, // Hordenfieber: Zuschlag je Zombie im Bild ...
  crowdMost: 0.8, // ... höchstens so viel
  salvo: 3, // Salve: so viele Sekunden doppeltes Tempo ...
  salvoEvery: 8, // ... alle so viele Sekunden
  last: 1, // Letzte Reserve: Zuschlag auf den Schaden ...
  lastBelow: 0.5, // ... unter diesem Anteil des Lebens
};
// lock: Stufe von "Neue Perks", ab der es ihn gibt
export const EXTRA_PERKS = [
  { id: 'x-double', lock: 1, name: 'Doppelschlag', effect: `Jeder ${EXTRA.double}. Angriff sitzt gleich zweimal` },
  { id: 'x-calm', lock: 2, name: 'Ruhige Hand', effect: `${percent(EXTRA.calm)} mehr Schaden, solange du stillstehst` },
  { id: 'x-crowd', lock: 3, name: 'Hordenfieber', effect: `Je mehr Zombies im Bild, desto mehr Schaden, bis zu ${percent(EXTRA.crowdMost)}` },
  { id: 'x-salvo', lock: 4, name: 'Salve', effect: `Alle ${EXTRA.salvoEvery} Sekunden ${EXTRA.salvo} Sekunden doppeltes Tempo` },
  { id: 'x-last', lock: 5, name: 'Letzte Reserve', effect: 'Doppelter Schaden unter halbem Leben' },
];

// ---- Evolutionen: Haben zwei passende Waffen beide ihren Perk, verschmelzen sie zu einer Superwaffe ----
// Für jede Figur eine, in der Reihenfolge, in der man die Figuren freischaltet.
// from: die beiden Waffen, perks: was sie darin können, every: jeder wievielte Angriff der ersten löst auch die zweite aus,
// share: Schaden der zweiten im Vergleich zur ersten
export interface Evolution { id: WeaponId; lock: number; from: [WeaponId, WeaponId]; perks: [string, string]; every: number; share: number }
export const EVOLUTIONS: Evolution[] = [
  { id: 'storm', lock: 1, from: ['smg', 'tesla'], perks: ['twin', 'overload'], every: 5, share: 4 },
  { id: 'ironguard', lock: 2, from: ['nail', 'turret'], perks: ['fan', 'flak'], every: 1, share: 0.8 },
  { id: 'hellmouth', lock: 3, from: ['shotgun', 'flame'], perks: ['dragon', 'wild'], every: 1, share: 0.7 },
  { id: 'judgement', lock: 4, from: ['holy', 'grenade'], perks: ['twin', 'cluster'], every: 3, share: 1.8 },
  { id: 'bloodmill', lock: 5, from: ['axe', 'saw'], perks: ['whirl', 'back'], every: 3, share: 1.2 },
];
export const evolution = (id: string): Evolution | undefined => EVOLUTIONS.find(e => e.id === id);
