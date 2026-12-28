// Das Buschmesser in der Hand der Figur. Der Berserker nimmt seine Axt, das ist nur Optik.
import type { Game } from '../game/game.ts';
import type { Renderer } from './render.ts';

export const CHOP = 0.17; // Sekunden, die ein Hieb zu sehen ist
const WIDE = 1.35; // halber Winkel des Hiebs

export function machete(scene: Renderer, game: Game, py: number) {
  const { g, ox } = scene, { side, turn, life } = scene.chop, axe = game.character.id === 'berserker';
  const hx = Math.round(game.x + ox) + (turn && life > 0 ? turn * 4 : 5), hy = py - 11, long = axe ? 14 : 16;
  // Winkel 0 zeigt nach vorn, also nach oben
  const swing = life > 0, k = swing ? 1 - life / CHOP : 0, ease = 1 - (1 - k) ** 2;
  const mid = turn * 1.45, angle = swing ? mid + (ease * 2 - 1) * WIDE * side : 0.35 + Math.sin(scene.walk * 1.6) * 0.08;
  const dot = (a: number, d: number, w: number, col: string) => {
    g.fillStyle = col;
    g.fillRect(Math.round(hx + Math.sin(a) * d - w / 2), Math.round(hy - Math.cos(a) * d - w / 2), w, w);
  };
  // Lichtspur hinter der Klinge
  if (swing)
    for (let i = 14; i > 0; i--) {
      const a = angle - side * i * 0.11 * Math.min(1, k * 2.5);
      if ((a - mid) * side < -WIDE) continue;
      for (const [d, w] of [[long + 2, 2], [long - 2, 2], [long - 6, 1]] as const)
        dot(a, d, w, i < 5 ? '#fffbe8' : i < 9 ? '#c3ccca' : '#76817f');
    }
  for (let d = 1; d <= long; d++) dot(angle, d, axe ? 3 : 4, '#0d1012');
  for (let d = 0; d <= long; d++)
    dot(angle, d, 2, axe || d < 4 ? '#6b4a30' : '#aab6b8');
  if (axe) {
    for (let u = -2; u <= 5; u++) for (let d = long - 5; d <= long; d++) {
      g.fillStyle = u === 5 ? '#eef4f1' : '#98a2a4';
      g.fillRect(Math.round(hx + Math.sin(angle) * d + Math.cos(angle) * u * side), Math.round(hy - Math.cos(angle) * d + Math.sin(angle) * u * side), 1, 1);
    }
    return;
  }
  // Breite Spitze und blanke Schneide
  for (let d = long - 7; d <= long; d++) dot(angle + side * 0.07, d, 2, '#c9d3d2');
  for (let d = 5; d <= long; d++) dot(angle + side * 0.13, d, 1, '#f4f8f3');
}
