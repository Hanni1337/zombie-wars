// Woraus der Spielstand besteht. Wer etwas Neues ins Spiel bringt, beschreibt es zuerst hier.
import type { Coin } from '../config/coins.ts';
import type { BlockKind } from '../config/course.ts';
import type { Purse } from './purse.ts';
import type { WeaponId } from './weapons.ts';

export type EnemyKind = 'walker' | 'runner' | 'elite' | 'treasure' | 'carrier' | 'crystal' | 'boss';
export type GemKind = 'red' | Coin; // rote gelten für die Runde, Münzen nimmt man mit nach Hause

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
  l?: number; // Ränder der Straße dort, wo er läuft
  r?: number;
  chase?: boolean; // Verfolger bei der Flucht, man sieht ihn von hinten
  past: boolean; // an der Figur vorbei, kann nicht mehr beißen
  here?: boolean; // Kristallzombie: steht an seinem Platz ...
  stay?: number; // ... und bleibt noch so viele Sekunden
  burn?: number; // Sekunden, die er noch brennt
  heat?: number; // Schaden pro Sekunde dabei
  tick?: number;
  wild?: boolean; // steckt beim Sterben andere an
  freeze?: number;
  slow?: number; // Sekunden, die er noch durch Säure watet
  melt?: number; // Sekunden, die er noch mehr Schaden nimmt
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
  pin?: boolean; // nagelt Getroffene manchmal fest
}

export interface Shot {
  kind: 'grenade' | 'saw' | 'flask' | 'acid' | 'flare';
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
  // Was nach der Landung bleibt
  life: number;
  extra: boolean; // Säure: Zersetzung, Fackel: explodiert am Ende
}

// Fläche auf der Straße, die schadet: Feuer, Säure oder Weihwasser
export interface Zone { kind: 'fire' | 'acid' | 'holy'; x: number; y: number; w: number; h: number; life: number; tick: number; heat: number; melt?: boolean }

// Fackel der Leuchtpistole. Zombies im Umkreis laufen zu ihr statt zur Figur.
export interface Flare { x: number; y: number; life: number; tick: number; heat: number; bang: number }

// Power-up, das auf der Straße liegt
export interface Item { id: string; x: number; y: number; age: number }

// Kristall oder Münze auf der Straße. fly: Sekunden, die er schon zur Figur fliegt
export interface Gem { kind: GemKind; n: number; x: number; y: number; age: number; fly: number }

// Y-Kreuzung. Seiten: -1 links, 1 rechts
export interface Crossing {
  y: number; // hier knicken die Wege ab
  hard: -1 | 1; // auf dieser Seite warten mehr und zähere Zombies ...
  more: number; // ... um diesen Anteil
  side: -1 | 1; // Seite, auf der die Figur gerade ist
  turn: number; // -1: noch auf dem Weg dorthin, danach 0 bis 1 während der Drehung
  waited: number; // so viele Sekunden steht sie schon vor der Figur, weil noch jemand kommt
}

export interface Gate { y: number; options: string[]; chosen: number; fade: number }

// Alles, was Bild und Ton mitbekommen sollen. Die Logik meldet es, ohne zu wissen, was daraus wird.
export type GameEvent =
  // Waffen
  | { t: 'shot'; gun: WeaponId; x: number; y: number }
  | { t: 'swing'; side: number; reach: number; half: number; spin: boolean; hits: number }
  | { t: 'arc'; pts: [number, number][] }
  | { t: 'beam'; x: number; y: number; x1: number; y1: number }
  | { t: 'snipe'; x: number; y: number; x1: number; y1: number }
  | { t: 'dive'; at: [number, number][] } // Krähen stoßen herab
  | { t: 'land'; kind: 'flask' | 'acid' | 'flare'; x: number; y: number }
  | { t: 'evolve'; id: WeaponId }
  | { t: 'special'; who: string } // Spezialfähigkeit ausgelöst
  | { t: 'lob' | 'throw' | 'rage' }
  // Treffer
  | { t: 'hit'; x: number; y: number; boss: boolean }
  | { t: 'blast'; x: number; y: number; r: number }
  | { t: 'kill'; x: number; y: number; kind: EnemyKind; look: number; points: number }
  | { t: 'hurt' | 'shield' | 'revive'; x: number; y: number } // gebissen, Aura fängt den Biss ab, wieder aufgestanden
  // Ablauf der Runde
  | { t: 'wave' | 'warn' | 'boss' | 'crystal' | 'level'; n: number }
  | { t: 'crossing'; side: -1 | 1; more: number } // Kreuzung voraus, side ist der schwerere Weg
  | { t: 'turn'; side: -1 | 1; more: number } // abgebogen, more ist 0 auf dem leichteren Weg
  | { t: 'sprint'; last: boolean } // die Horde legt zu
  | { t: 'steps'; near: number }
  | { t: 'burst'; x: number; y: number; kind: Enemy['kind'] } // ein Zombie zerplatzt
  | { t: 'chop'; side: number; turn: number } // Hieb mit dem Buschmesser, turn: -1 links, 0 vorn, 1 rechts
  | { t: 'held' | 'flight' | 'caught' | 'escaped' | 'thrown' }
  | { t: 'chip'; kind: BlockKind; x: number; y: number }
  | { t: 'smash'; kind: BlockKind; x: number; y: number; half: number; deep: number }
  | { t: 'boom'; x: number; y: number; r: number }
  | { t: 'carrier' | 'gate' | 'shop' | 'levelheal' | 'treasure' | 'over' }
  // Beute
  | { t: 'drop'; x: number; y: number }
  | { t: 'pickup'; id: string; x: number; y: number }
  | { t: 'upgrade'; id: string; slot: number }
  | { t: 'gem'; kind: GemKind; n: number; x: number; y: number }
  | { t: 'shard'; x: number; y: number; n: number; last: boolean }
  | { t: 'bank'; safe: Purse; points: number } // Boss besiegt, safe ist gerade gesichert worden;
