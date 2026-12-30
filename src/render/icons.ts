// Symbole für Menüs und Anzeige: die Münzen, groß für den Unterschlupf und klein für die Straße.
import type { Coin } from '../config/coins.ts';
import { gem, sprite } from './sprites.js';
import type { Pen } from './sprites.js';

export type Draw = (p: Pen) => void;
export const picture = (w: number, h: number, draw: Draw): string => sprite(w, h, draw).toDataURL();

const BONE = '#d9cfb4', DARK = '#17181b', RUST = '#a85a2c', RUST_L = '#c9793f', GOLD = '#cfc39a', GOLD_L = '#fff4d2', RED = '#c21f2c', GLASS = '#6f8488', BLUE = '#5aa9e6', BLUE_D = '#2f6aa6', SHINE = '#e4f6ff';

// Zahnrad mit acht Zähnen
export function cog(p: Pen, x: number, y: number, r: number, hole: number) {
  for (let i = 0; i < 8; i++)
    p.r(x + Math.cos(i * 0.7854) * r - 1, y + Math.sin(i * 0.7854) * r - 1, 3, 3, RUST);
  p.e(x, y, r - 1, r - 1, RUST).e(x - 1, y - 1, r - 3, r - 3, RUST_L).e(x, y, hole + 1, hole + 1, RUST).e(x, y, hole, hole, '#0b0c10');
}

const LARGE: Record<Coin, Draw> = {
  gear(p) { cog(p, 10, 10, 8, 2); p.r(5, 12, 2, 2, '#6d3417').r(13, 5, 2, 1, '#6d3417').r(12, 14, 3, 1, '#6d3417'); },
  cross(p) { p.r(8, 1, 4, 18, GOLD).r(3, 5, 14, 4, GOLD).r(8, 1, 1, 18, GOLD_L).r(3, 5, 14, 1, GOLD_L).r(9, 6, 2, 2, RED).r(10, 13, 2, 2, '#8d8571').r(4, 8, 2, 1, '#8d8571'); },
  skull(p) { p.e(10, 8, 8, 7, BONE).r(5, 14, 10, 5, BONE).r(5, 7, 4, 4, DARK).r(11, 7, 4, 4, DARK).r(9, 12, 2, 2, DARK).r(7, 16, 1, 3, DARK).r(10, 16, 1, 3, DARK).r(12, 16, 1, 3, DARK).line(13, 1, 11, 4, '#8d8571').r(5, 4, 3, 1, GOLD_L); },
  blood(p) { p.r(8, 0, 4, 3, '#6b4a30').r(7, 3, 6, 2, '#b9c9cc').r(8, 5, 4, 3, GLASS).e(10, 13, 6, 5.5, GLASS).e(10, 14, 5, 4, RED).r(6, 11, 9, 1, '#ff6a5c').r(7, 8, 1, 3, '#e2e8e6').r(6, 12, 1, 3, '#ffb0a8'); },
  pearl(p) { p.e(6, 13, 5, 5, BLUE_D).e(6, 13, 4, 4, BLUE).e(14, 14, 4, 4, BLUE_D).e(14, 14, 3, 3, BLUE).e(11, 6, 5, 5, BLUE_D).e(11, 6, 4, 4, BLUE).r(9, 3, 2, 2, SHINE).r(4, 10, 2, 2, SHINE).r(12, 12, 2, 1, SHINE); },
  green(p) {
    for (let y = 0; y < 18; y++) {
      const r = Math.min(6, y + 1, 17 - y);
      p.r(10 - r, y + 1, r * 2 + 1, 1, '#4be03c').r(10, y + 1, r + 1, 1, '#1f9a2c').r(10 - r, y + 1, Math.max(1, r - 1), 1, y < 8 ? '#ccff9e' : '#4be03c');
    }
    p.r(7, 5, 2, 5, '#fffbe8');
  },
};
export const coinIcons = (): Record<Coin, string> => Object.fromEntries(Object.entries(LARGE).map(([id, draw]) => [id, picture(20, 20, draw)])) as Record<Coin, string>;

// Klein genug, um zwischen Zombies auf der Straße zu liegen. lit: blitzt kurz auf
const SMALL: Record<Exclude<Coin, 'green'>, Draw> = {
  gear(p) { for (const [x, y] of [[3, 0], [3, 7], [0, 3], [7, 3], [1, 1], [6, 1], [1, 6], [6, 6]] as const) p.r(x, y, 2, 2, RUST); p.e(4, 4, 3, 3, RUST_L).r(4, 4, 1, 1, '#0b0c10'); },
  cross(p) { p.r(3, 0, 2, 10, GOLD).r(0, 2, 8, 2, GOLD).r(3, 0, 1, 10, GOLD_L).r(3, 2, 2, 2, RED); },
  skull(p) { p.r(1, 0, 7, 6, BONE).r(0, 1, 9, 4, BONE).r(2, 6, 5, 3, BONE).r(1, 2, 2, 2, DARK).r(6, 2, 2, 2, DARK).r(4, 5, 1, 1, DARK).r(3, 7, 1, 2, DARK).r(5, 7, 1, 2, DARK); },
  blood(p) { p.r(2, 0, 3, 2, '#6b4a30').r(3, 2, 1, 1, GLASS).e(3, 6, 3, 3, GLASS).e(3, 7, 2.4, 2, '#e8283a').r(1, 5, 1, 2, '#ffd0d0'); },
  pearl(p) { p.e(3, 3, 3, 3, BLUE_D).e(3, 3, 2.3, 2.3, BLUE).r(2, 1, 2, 2, SHINE); },
};
const SIZE: Record<keyof typeof SMALL, [number, number]> = { gear: [9, 9], cross: [8, 10], skull: [9, 9], blood: [7, 10], pearl: [7, 7] };
export function streetCoins(): Record<string, HTMLCanvasElement[]> {
  const all: Record<string, HTMLCanvasElement[]> = { green: [gem('green', true, false), gem('green', true, true)] };
  for (const id of Object.keys(SMALL) as (keyof typeof SMALL)[]) {
    const [w, h] = SIZE[id];
    all[id] = [sprite(w, h, SMALL[id]), sprite(w, h, (p: Pen) => { SMALL[id](p); p.r(w / 2 - 1, 1, 2, 3, '#fffbe8'); })];
  }
  return all;
}

// Schein auf der Straße, damit man Münzen im Dunkeln sieht
export const COIN_GLOW: Record<Coin, [number, number, number]> = { gear: [255, 140, 70], cross: [255, 226, 150], skull: [216, 228, 208], blood: [255, 60, 70], pearl: [90, 170, 255], green: [90, 255, 80] };
