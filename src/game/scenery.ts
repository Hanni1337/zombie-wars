// Welcher Anblick zu welcher Welle gehört. Ohne Bild, damit sich die Reihenfolge testen lässt.
import { LOOKS } from '../config/scenery.ts';
import type { Look } from '../config/scenery.ts';

export const lookAt = (wave: number): Look => LOOKS.findLast(l => l.from <= Math.max(1, wave))!;

// Empfundene Helligkeit von 0 bis 1
export const brightness = ({ light: [r, g, b] }: Look): number => (0.3 * r + 0.59 * g + 0.11 * b) / 255;
