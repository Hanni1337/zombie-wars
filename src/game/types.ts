// Woraus der Spielstand besteht. Wer etwas Neues ins Spiel bringt, beschreibt es zuerst hier.
import type { WeaponId } from './weapons.ts';

export type EnemyKind = 'walker' | 'runner' | 'carrier' | 'crystal' | 'boss';
export type GemKind = 'red' | 'green';

export interface Enemy {
  kind: EnemyKind;
  hp: number;
  max: number;
  x: number;
  y: number; // Füße
  half: number; // halbe Breite
  tall: number;
  speed: number;
  look: number; // welches Aussehen, beim Kristallzombie die Zahl der verlorenen Viertel
  phase: number; // Schrittfolge
  flash: number; // blitzt nach einem Treffer
  push: number; // Rückstoß durch Treffer
  shove: number; // kräftiger Stoß zurück in die Horde
  past: boolean; // an der Figur vorbei, kann nicht mehr beißen
  here?: boolean; // Kristallzombie: steht an seinem Platz ...
  stay?: number; // ... und bleibt noch so viele Sekunden
  burn?: number; // Sekunden, die er noch brennt
  heat?: number; // Schaden pro Sekunde dabei
  tick?: number;
  wild?: boolean; // steckt beim Sterben andere an
  freeze?: number;
}

export interface Bullet {
  gun: WeaponId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  far: number; // Schaden am Ende der Reichweite
  gone: number; // zurückgelegter Weg
  reach: number;
  pierce: number; // so viele Zombies durchschlägt sie noch
  hit: Enemy[];
  blast: number;
  strong: boolean;
  burn?: number;
  recoil?: boolean;
}

export interface Shot {
  kind: 'grenade' | 'saw';
  x: number;
  y: number;
  t: number;
  dmg: number;
  r: number;
  // Granate
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  dur: number;
  split: boolean;
  wave: boolean;
  // Säge
  vx: number;
  vy: number;
  back: boolean;
  hit: Map<Enemy, number>;
}

// Brennender Streifen auf der Straße
export interface Zone { x: number; y: number; w: number; h: number; life: number; tick: number; heat: number }

// Power-up, das auf der Straße liegt
export interface Item { id: string; x: number; y: number; age: number }

// Kristall auf der Straße. fly: Sekunden, die er schon zur Figur fliegt
export interface Gem { kind: GemKind; n: number; x: number; y: number; age: number; fly: number }

export interface Gate { y: number; options: string[]; chosen: number; fade: number }

// Alles, was Bild und Ton mitbekommen sollen. Die Logik meldet es, ohne zu wissen, was daraus wird.
export type GameEvent =
  // Waffen
  | { t: 'shot'; gun: WeaponId; x: number; y: number }
  | { t: 'swing'; side: number; reach: number; half: number; spin: boolean; hits: number }
  | { t: 'arc'; pts: [number, number][] }
  | { t: 'beam'; x: number; y: number; x1: number; y1: number }
  | { t: 'lob' | 'throw' | 'rage' }
  // Treffer
  | { t: 'hit'; x: number; y: number; boss: boolean }
  | { t: 'blast'; x: number; y: number; r: number }
  | { t: 'kill'; x: number; y: number; kind: EnemyKind; look: number; points: number }
  | { t: 'hurt'; x: number; y: number }
  // Ablauf der Runde
  | { t: 'wave' | 'warn' | 'boss' | 'crystal' | 'level'; n: number }
  | { t: 'carrier' | 'gate' | 'shop' | 'levelheal' | 'over' }
  // Beute
  | { t: 'drop'; x: number; y: number }
  | { t: 'pickup'; id: string; x: number; y: number }
  | { t: 'upgrade'; id: string; slot: number }
  | { t: 'gem'; kind: GemKind; n: number; x: number; y: number }
  | { t: 'shard'; x: number; y: number; n: number; last: boolean }
  | { t: 'bank'; n: number; points: number };
