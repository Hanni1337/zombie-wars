// Die Figur: Steuerung, Leben und die fünf zur Wahl.
import { percent } from './text.ts';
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

const MACHINES = 0.5;

export interface Character {
  id: string;
  name: string;
  weapon: keyof typeof WEAPONS;
  life: number; // zusätzliches Leben
  text: string;
  machines?: number; // so viel mehr Schaden machen Drohne und Geschützturm
  aura?: boolean; // beginnt mit der heiligen Aura
}

// Die Figuren, vor jeder Runde wählbar. In dieser Reihenfolge schaltet man sie frei, die erste hat jeder.
export const CHARACTERS: Character[] = [
  { id: 'guard', name: 'Der Wachmann', weapon: 'smg', life: 0, text: 'Trifft auf jede Entfernung' },
  { id: 'mechanic', name: 'Die Mechanikerin', weapon: 'nail', life: 0, machines: MACHINES, text: `Drohne und Geschützturm machen ${percent(MACHINES)} mehr Schaden` },
  { id: 'drifter', name: 'Der Streuner', weapon: 'shotgun', life: 0, text: 'Kurze Reichweite, nah verheerend' },
  { id: 'nun', name: 'Die Nonne', weapon: 'holy', life: 0, aura: true, text: 'Beginnt mit der heiligen Aura' },
  { id: 'berserker', name: 'Der Berserker', weapon: 'axe', life: 35, text: 'Mäht alles nieder, was nah ist' },
];
