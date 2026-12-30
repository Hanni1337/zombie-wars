// Kristalle, Kisten und Tore.
import { wareOf } from '../config/loot.ts';
import { ROAD_L, ROAD_R } from '../config/world.ts';
import { Pen } from './sprites.js';
import type { Game } from '../game/game.ts';
import type { Enemy, Gem } from '../game/types.ts';
import type { Renderer } from './render.ts';

// Kristalle und Münzen leuchten im Dunkeln, liegen aber am Boden: Zombies verdecken sie.
export function gems(scene: Renderer, game: Game, list: Enemy[]) {
  if (!game.gems.length)
    return;
  const { sg, g, ox, spr, W, H } = scene;
  const put = (to: CanvasRenderingContext2D, c: Gem) => {
    const lit = !scene.calm && (c.age * 1.3 + c.x * 0.13) % 1.6 < 0.16 ? 1 : 0, s = c.kind === 'red' ? spr.gems.red![c.n > 2 ? 1 : 0]![lit]! : spr.coins[c.kind]![lit]!;
    const hop = c.fly ? 0 : Math.max(0, Math.sin(Math.min(1, c.age * 2.4) * Math.PI)) * 7;
    to.drawImage(s, Math.round(c.x + ox - s.width / 2), Math.round(c.y - s.height + 1 - hop));
  };
  sg.globalCompositeOperation = 'source-over';
  sg.clearRect(0, 0, W, H);
  for (const c of game.gems)
    if (!c.fly)
      put(sg, c);
  sg.globalCompositeOperation = 'destination-out';
  for (const e of list) {
    const L = spr[e.kind][e.look]!, s = L.frames[Math.floor(e.phase) % 4];
    sg.drawImage(s, Math.round(e.x + ox - s.width / 2), Math.round(e.y) - s.height + 2);
  }
  g.drawImage(scene.shine, 0, 0);
  for (const c of game.gems)
    if (c.fly)
      put(g, c);
}

// Kisten mit Power-ups
export function crates(scene: Renderer, game: Game) {
  const { g, ox, spr } = scene;
  for (const p of game.items) {
    const pop = Math.max(0, Math.sin(Math.min(1, p.age * 3) * Math.PI)) * 12, bob = scene.calm ? 0 : Math.round(Math.sin(p.age * 5));
    g.drawImage(spr.crates[wareOf(p.id).icon]![Math.floor(p.age * 4) % 2]!, Math.round(p.x + ox) - 12, Math.round(p.y - 20 - pop) + bob);
  }
}

export function gatePosts(scene: Renderer, y: number, fade: number) {
  const p = new Pen(scene.g), Y = Math.round(y), w = (ROAD_R - ROAD_L) / 3;
  scene.g.globalAlpha = fade;
  p.r(scene.ox + ROAD_L - 4, Y - 42, ROAD_R - ROAD_L + 8, 5, '#7e8587').r(scene.ox + ROAD_L - 4, Y - 38, ROAD_R - ROAD_L + 8, 1, '#3a4044');
  for (let x = ROAD_L; x < ROAD_R; x += 12)
    p.r(scene.ox + x, Y - 42, 6, 4, '#a4312c');
  for (let i = 0; i <= 3; i++) {
    const x = scene.ox + ROAD_L + i * w - 2;
    p.r(x, Y - 44, 5, 46, '#5b6468').r(x, Y - 44, 1, 46, '#98a2a4').r(x + 4, Y - 44, 1, 46, '#2a3034').r(x - 2, Y, 9, 4, '#3a4044');
  }
  scene.g.globalAlpha = 1;
}

export function gateGlow(scene: Renderer, game: Game, y: number, chosen: number, fade: number) {
  const g = scene.g, Y = Math.round(y), w = (ROAD_R - ROAD_L) / 3, aim = chosen >= 0 ? chosen : game.slotAt(game.x);
  for (let i = 0; i < 3; i++) {
    const x = Math.round(scene.ox + ROAD_L + i * w) + 3, on = i === aim;
    g.globalAlpha = fade * (on ? 0.42 : 0.2);
    g.fillStyle = on ? '#e8dcb0' : '#8fa3a3';
    for (let k = 0; k < 36; k += 2)
      g.fillRect(x, Y - 37 + k + (Math.floor(scene.t * 8) % 2), w - 5, 1);
    g.fillRect(x, Y - 37, w - 5, 37);
    g.globalAlpha = fade;
    if (on) {
      g.fillStyle = '#e8dcb0';
      g.fillRect(x, Y - 37, w - 5, 1);
      g.fillRect(x, Y - 1, w - 5, 2);
      g.fillRect(x, Y - 37, 1, 37);
      g.fillRect(x + w - 6, Y - 37, 1, 37);
    }
  }
  g.globalAlpha = 1;
}
