// Welcher Anblick zu welcher Welle gehört. Ohne Bild, damit sich die Reihenfolge testen lässt.
import { LOOKS } from '../config/scenery.ts';
import type { Look } from '../config/scenery.ts';
import { AREAS } from '../config/world.ts';
import { BOSSES } from '../config/bosses.ts';
import type { Game } from './game.ts';

export type Place = 'waste' | 'city';

// Dieser Boss steht zwischen Ödnis und Stadt. Sobald er am Boden liegt, endet die Ödnis.
export const CITY_BOSS = Math.floor((AREAS.city - 1) / BOSSES.bossEvery);
export function placeOf(g: Pick<Game, 'wave' | 'bossCount' | 'boss'>): Place {
  return g.wave >= AREAS.city || g.bossCount - (g.boss ? 1 : 0) >= CITY_BOSS ? 'city' : 'waste';
}

export const lookAt = (wave: number): Look => LOOKS.findLast(l => l.from <= Math.max(1, wave))!;

// Empfundene Helligkeit von 0 bis 1
export const brightness = ({ light: [r, g, b] }: Look): number => (0.3 * r + 0.59 * g + 0.11 * b) / 255;
