// Die Figur: Steuerung, Leben und die drei zur Wahl.
import type { WEAPONS } from './weapons.ts';

export const PLAYER = {
  life: 100, // so viel Leben hat man. Was ein Biss kostet, steht in zombies.ts
  bandage: 0.35, // Anteil des Lebens, den ein Verband zurückgibt
  invuln: 1.6, // Sekunden unverwundbar nach einem Treffer
  playerSpeed: 200, // Höchsttempo der Figur in Pixeln pro Sekunde
  playerEase: 13, // wie weich sie anläuft und abbremst, kleiner ist weicher
  drag: 0.8, // Weg der Figur pro Weg des Fingers
  lead: 36, // so weit darf der Finger der Figur höchstens vorauseilen
  body: 3, // halbe Breite der Figur bei Treffern
};

export interface Character {
  id: string;
  name: string;
  weapon: keyof typeof WEAPONS;
  life: number; // zusätzliches Leben
  text: string;
}

// Drei Figuren, vor jeder Runde wählbar.
export const CHARACTERS: Character[] = [
  { id: 'guard', name: 'Der Wachmann', weapon: 'smg', life: 0, text: 'Trifft auf jede Entfernung' },
  { id: 'berserker', name: 'Der Berserker', weapon: 'axe', life: 35, text: 'Mäht alles nieder, was nah ist' },
  { id: 'drifter', name: 'Der Streuner', weapon: 'shotgun', life: 0, text: 'Kurze Reichweite, nah verheerend' },
];
