// Größe des Spielbilds: ganze Bildschirmpixel pro Spielpixel.
import { FOOT, WORLD_W } from '../config/world.ts';
import { game, render, stage, view } from './app.ts';
import { frozen } from './screens.ts';

export let scale = 1; // Bildschirmpixel pro Spielpixel

export function layout(): void {
  const box = stage.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  if (box.width < 10 || box.height < 10)
    return;
  const w = box.width * dpr, k = Math.max(1, Math.floor(w / WORLD_W));
  const W = Math.ceil(w / k), H = Math.ceil(box.height * dpr / k);
  scale = k / dpr;
  if (W === render.W && H === render.H && view.width === W)
    return;
  render.resize(W, H);
  view.style.width = W * scale + 'px';
  view.style.height = H * scale + 'px';
  if (game) {
    const dy = Math.round(H * FOOT) - game.py;
    for (const e of [...game.enemies, ...game.items, ...game.gems])
      e.y += dy;
    if (game.gate)
      game.gate.y += dy;
    if (game.crossing)
      game.crossing.y += dy;
    game.h = H;
    // Hinter Laden, Pause und Unterschlupf nach der Runde steht das Bild still, die neue Größe hat es gerade gelöscht.
    if (frozen())
      render.draw(game, 0, 'play');
  }
}
