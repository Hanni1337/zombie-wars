// Symbole für Menüs und Anzeige: die Münzen, groß für den Unterschlupf und klein für die Straße.
import type { Coin } from '../config/coins.ts';
import type { WeaponId } from '../game/weapons.ts';
import { EVOLUTIONS } from '../config/evolutions.ts';
import { WEAPON_ICONS, canvas, gem, sprite } from './sprites.js';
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

// ---- Waffen ----
const STEEL = '#98a2a4', STEEL_L = '#e2e8e6', STEEL_D = '#59626a', WOOD = '#6b4a30', BLOOD = '#8e1019';
const ARMS: Partial<Record<WeaponId, Draw>> = {
  turret(p) { p.r(4, 3, 8, 5, STEEL_D).r(5, 3, 6, 1, STEEL).r(11, 4, 5, 2, '#c9d0d2').r(7, 8, 2, 3, STEEL).line(7, 10, 2, 15, '#7e868b', 2).line(8, 10, 13, 15, '#7e868b', 2).r(5, 5, 2, 2, '#ff4a3a'); },
  nail(p) { p.r(2, 4, 10, 4, '#e2a23a').r(2, 4, 10, 1, '#ffd58a').r(12, 5, 4, 1, '#c9d0d2').r(3, 8, 3, 6, STEEL_D).r(6, 8, 3, 6, '#b97a24').r(7, 13, 4, 1, STEEL).r(9, 2, 2, 2, STEEL_D); },
  holy(p) { p.r(7, 0, 3, 2, WOOD).r(7, 2, 3, 3, '#b9c9cc').e(8, 10, 5, 5, '#2f6aa6').e(8, 10, 4, 4, BLUE).r(8, 7, 1, 6, GOLD_L).r(6, 9, 5, 1, GOLD_L).r(5, 8, 1, 2, SHINE); },
  chainsaw(p) { p.r(0, 6, 7, 7, '#c2481f').r(0, 6, 7, 1, '#e8742a').r(1, 3, 5, 2, '#2a3034').r(1, 4, 1, 3, '#2a3034').r(5, 4, 1, 3, '#2a3034').r(2, 8, 3, 2, '#2a3034').r(7, 7, 8, 5, STEEL).r(8, 9, 7, 1, STEEL_D); for (let x = 7; x < 16; x += 2) p.r(x, 6, 1, 1, STEEL_L).r(x, 12, 1, 1, STEEL_L); p.r(15, 8, 1, 3, STEEL_L).r(12, 10, 3, 2, BLOOD); },
  sniper(p) { p.r(0, 8, 5, 3, WOOD).r(0, 10, 3, 2, WOOD).r(4, 8, 6, 2, '#8a9197').r(9, 8, 8, 1, '#c9d0d2').r(4, 4, 7, 2, STEEL_D).r(4, 4, 7, 1, STEEL).r(10, 4, 1, 2, BLUE).r(5, 6, 1, 2, STEEL_D).r(9, 6, 1, 2, STEEL_D).r(5, 10, 2, 4, WOOD).r(11, 9, 1, 4, STEEL_D).r(12, 12, 1, 2, STEEL_D); },
  acid(p) { p.r(0, 4, 5, 9, '#4d7a22').r(0, 4, 5, 1, STEEL).r(1, 6, 2, 5, '#b7f03a').r(5, 7, 4, 3, STEEL).r(3, 10, 2, 4, WOOD).r(9, 7, 1, 3, STEEL_D).line(10, 8, 14, 9, '#b7f03a', 2).r(11, 5, 2, 2, '#7fae2e').r(14, 6, 2, 1, '#b7f03a').r(11, 14, 5, 2, '#7fae2e').r(12, 13, 3, 1, '#b7f03a').r(14, 11, 1, 1, '#b7f03a'); },
  flare(p) { p.r(1, 7, 8, 4, '#c2481f').r(1, 7, 8, 1, '#ef6a63').r(9, 7, 1, 4, '#2a3034').line(2, 11, 1, 14, WOOD, 3).r(5, 11, 2, 2, STEEL_D).e(13, 5, 2.6, 2.6, '#ff4a3a').e(13, 5, 1.4, 1.4, GOLD_L).r(13, 0, 1, 2, '#ffb0a8').r(13, 9, 1, 2, '#ffb0a8').r(9, 4, 1, 1, '#ffb0a8').r(10, 1, 1, 1, '#ff6a5c').r(16, 8, 1, 1, '#ff6a5c'); },
  crows(p) {
    for (const [x, y] of [[1, 1], [7, 8]] as const)
      p.r(x + 3, y + 2, 3, 4, '#3c4456').line(x + 3, y + 3, x, y, '#3c4456', 2).line(x + 5, y + 3, x + 8, y, '#3c4456', 2).r(x + 3, y + 1, 3, 2, '#6b7894').r(x + 4, y + 4, 1, 1, '#ff4a3a').r(x + 4, y + 6, 1, 1, '#e2b45c');
    p.r(12, 2, 3, 1, '#6b7894').r(13, 3, 1, 1, '#3c4456').r(1, 11, 3, 1, '#6b7894').r(2, 12, 1, 1, '#3c4456');
  },
};
// Superwaffe: die erste Waffe, davor klein die zweite, dazu ein goldenes Funkeln
function fused(first: Draw, second: Draw): string {
  const [c, g] = canvas(20, 19);
  g.drawImage(sprite(17, 16, first), 0, 0);
  g.drawImage(sprite(17, 16, second), 8, 8, 12, 11);
  for (const [x, y, w, h] of [[16, 0, 1, 5], [14, 2, 5, 1], [2, 13, 1, 3], [1, 14, 3, 1]] as const) {
    g.fillStyle = '#ffc24a';
    g.fillRect(x, y, w, h);
  }
  return c.toDataURL();
}
export function weaponIcons(): Record<string, string> {
  const draws = { ...WEAPON_ICONS, ...ARMS } as Record<string, Draw>;
  return Object.fromEntries([
    ...Object.entries(ARMS).map(([id, draw]) => [id, picture(17, 16, draw)]),
    ...EVOLUTIONS.map(e => [e.id, fused(draws[e.from[0]]!, draws[e.from[1]]!)]),
  ]);
}

// ---- Spezialfähigkeiten ----
const ABILITY: Record<string, Draw> = {
  guard(p) { for (const [x, y] of [[2, 6], [7, 1], [12, 6]] as const) p.r(x, y + 1, 3, 7, '#c79a4a').r(x, y, 3, 2, '#e8dcb0').r(x + 1, y + 9, 1, 5, '#ff6a5c'); },
  mechanic(p) { p.r(3, 2, 11, 6, STEEL_D).r(3, 2, 11, 1, STEEL).r(5, 0, 1, 3, STEEL_L).r(8, 0, 1, 3, STEEL_L).r(11, 0, 1, 3, STEEL_L).r(7, 4, 3, 2, '#ff4a3a').line(8, 8, 2, 15, '#7e868b', 2).line(8, 8, 14, 15, '#7e868b', 2); },
  drifter(p) { for (let i = 0; i < 11; i++) p.r(8 + Math.cos(i * 0.5 - 0.4) * 6, 8 + Math.sin(i * 0.5 - 0.4) * 6, 2, 2, i > 7 ? '#fffbe8' : '#c9a86a'); p.r(11, 1, 5, 2, '#fffbe8').r(14, 1, 2, 6, '#fffbe8').e(8, 8, 2, 2, '#7a5f3e'); },
  nun(p) { p.r(7, 3, 3, 12, '#ffc24a').r(3, 6, 11, 3, '#ffc24a').r(7, 3, 1, 12, GOLD_L); for (const [x, y] of [[1, 1], [14, 1], [1, 13], [14, 13], [8, 0]] as const) p.r(x, y, 2, 1, GOLD_L); },
  berserker(p) { p.line(3, 14, 10, 4, WOOD, 2).r(7, 1, 7, 6, STEEL).r(13, 1, 2, 7, STEEL_L).r(9, 5, 4, 2, '#e8283a').r(1, 2, 3, 1, '#ff6a5c').r(0, 6, 3, 1, '#ff6a5c').r(12, 12, 4, 1, '#ff6a5c'); },
};
export const abilityIcons = (): Record<string, string> => Object.fromEntries(Object.entries(ABILITY).map(([id, draw]) => ['special-' + id, picture(17, 16, draw)]));

// ---- Waren und Verbesserungen ----
const MENU: Record<string, Draw> = {
  bolt(p) { p.r(2, 9, 5, 3, '#8a9197').line(13, 0, 8, 6, '#7fd8ff', 2).r(7, 6, 6, 2, '#d6fff4').line(11, 7, 6, 15, '#7fd8ff', 2).r(13, 11, 2, 2, '#d6fff4').r(1, 2, 2, 2, '#7fd8ff'); },
  bang(p) { for (let i = 0; i < 12; i++) p.r(8 + Math.cos(i * 0.5236) * 7 - 1, 7.5 + Math.sin(i * 0.5236) * 7 - 1, 2, 2, i % 2 ? '#ffc24a' : '#e8742a'); p.e(8, 7.5, 5.5, 5.5, '#c2481f').e(8, 7.5, 4, 4, '#ffb040').e(8, 7.5, 2, 2, GOLD_L); },
  reroll(p) { p.r(3, 3, 11, 11, BONE).r(3, 3, 11, 1, GOLD_L).r(7, 7, 3, 3, BLUE); for (const [x, y] of [[5, 5], [10, 5], [5, 10], [10, 10]] as const) p.r(x, y, 2, 2, DARK); },
};
export const menuIcons = (): Record<string, string> => Object.fromEntries(Object.entries(MENU).map(([id, draw]) => [id, picture(17, 16, draw)]));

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
