// Licht: Alles wird abgedunkelt, nur Lampen, Feuer und Waffen hellen es auf.
import { dronesAt, reachOf } from '../game/weapons.ts';
import { parts } from '../game/evolutions.ts';
import { gearLights } from './gear.ts';
import { blockLights } from './blocks.ts';
import { SLASH } from './effects.ts';
import type { Blaze } from './inferno.ts';
import type { Game } from '../game/game.ts';
import type { Renderer } from './render.ts';

export function lights(scene: Renderer, game: Game, hz: number, py: number, sx: number, sy: number, blazes: Blaze[]) {
  const { lg, W, H, ox } = scene;
  const add = (s: HTMLCanvasElement, x: number, y: number, a: number) => { lg.globalAlpha = Math.max(0, Math.min(1, a)); lg.drawImage(s, Math.round(x - s.width / 2), Math.round(y - s.height / 2)); };
  lg.globalCompositeOperation = 'source-over';
  lg.globalAlpha = 1;
  lg.fillStyle = scene.air.tint(!!game.boss);
  lg.fillRect(0, 0, W, H);
  lg.globalCompositeOperation = 'lighter';
  if (!game.over) {
    lg.globalAlpha = scene.air.blend(l => l.torch) + (scene.muzzle > 0 ? 0.12 : 0);
    lg.drawImage(scene.cone, Math.round(game.x + ox) - 85, py - (scene.cone.height - 30) - 6);
  }
  for (const l of scene.things(c => c.lamps)) {
    if (l.y < hz - 60 || l.y > H + 60)
      continue;
    if (l.kind === 'lamp')
      add(scene.lamp, l.x, l.y + 6, Math.sin(scene.t * 1.7 + l.seed) > 0.93 && !scene.calm ? 0.15 : 0.66 - 0.36 * scene.air.fire);
    else
      add(scene.fire, l.x, l.y, 0.62 + (scene.calm ? 0 : Math.sin(scene.t * 11 + l.seed) * 0.06 + Math.sin(scene.t * 23 + l.seed) * 0.05));
  }
  // Jede zweite Brandstelle leuchtet, mehr sieht man nicht und kostet nur Zeit.
  blazes.forEach((b, i) => {
    if (i % 2 === 0)
      add(scene.glare, b.x, b.y - 8, b.size * (0.72 + (scene.calm ? 0 : Math.sin(scene.t * 9 + b.seed) * 0.08 + Math.sin(scene.t * 21 + b.seed * 3) * 0.06)));
  });
  if (scene.muzzle > 0 && !game.over && !scene.calm)
    add(scene.spark, game.x + ox + 2, py - 28, 0.7);
  for (const r of scene.rings)
    add(scene.spark, r.x + ox, r.y, r.life * 4);
  for (const e of game.enemies)
    if (e.kind === 'carrier')
      add(scene.charge, e.x + ox, e.y - 9, 0.85);
    else if (e.kind === 'crystal')
      add(scene.aura, e.x + ox, e.y - 16, 0.95 - e.look * 0.12);
  blockLights(scene, game.blocks.filter(b => b.y > hz - 30 && b.y - b.deep < H + 30), add);
  const flicker = scene.calm ? 0 : Math.sin(scene.t * 17) * 0.07;
  for (const z of game.zones)
    add({ fire: scene.fire, acid: scene.aura, holy: scene.vein }[z.kind], z.x + ox, z.y - 4, Math.min(1, z.life) * 0.7 + flicker);
  gearLights(scene, game, add);
  if (!game.over)
    for (const a of game.arms.flatMap(parts)) {
      if (a.id === 'flame')
        add(scene.fire, game.x + ox, py - 22 - reachOf(game, 'flame') * 0.5, 0.75 + flicker);
      if (a.id === 'drone')
        for (const [x, y] of dronesAt(game, a))
          add(scene.sparkRed, x + ox, y, 0.45);
    }
  for (const s of scene.slashes)
    add(scene.spark, game.x + ox, py - s.reach * 0.6, s.life / SLASH * 0.8);
  for (const b of scene.bolts)
    if (b.zig)
      for (const [x, y] of b.pts)
        add(scene.charge, x + ox, y, b.life * 6);
  let torches = 0;
  for (const e of game.enemies)
    if ((e.burn ?? 0) > 0 && ++torches <= 16)
      add(scene.torch, e.x + ox, e.y - 8, 0.6 + flicker);
  for (const c of game.gems)
    if (c.kind !== 'red')
      add(scene.sheen[c.kind], c.x + ox, c.y - 4, 0.8);
  for (const p of game.items)
    add(scene.charge, p.x + ox, p.y - 8, 0.8);
  if (game.boss?.look === 2)
    add(scene.belly, game.boss.x + ox, game.boss.y - 20, 0.8);
  if (game.gate)
    add(scene.spark, W / 2, game.gate.y, 0.5 * game.gate.fade);
  lg.globalAlpha = 1;
  scene.g.globalCompositeOperation = 'multiply';
  scene.g.drawImage(scene.light, -sx, -sy);
  scene.g.globalCompositeOperation = 'source-over';
}
