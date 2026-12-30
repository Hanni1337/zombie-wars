// Das Leben der Figur: Bisse, Heilung und das Ende der Runde.
import { PLAYER } from '../config/player.ts';
import { ZOMBIES } from '../config/zombies.ts';
import { risen, shielded } from './gifts.ts';
import type { Game } from './game.ts';
import type { Enemy } from './types.ts';

export function heal(g: Game, amount: number) {
  g.life = Math.min(g.maxLife, g.life + amount);
}

// Nimmt Leben. Wer keins mehr hat, ist gefressen.
export function lose(g: Game, amount: number, invuln = PLAYER.invuln) {
  g.life = Math.max(0, g.life - amount);
  g.invuln = invuln;
  g.events.push({ t: 'hurt', x: g.x, y: g.py });
  if (g.life > 0 || risen(g))
    return;
  g.over = true;
  g.events.push({ t: 'over' });
}

export function bite(g: Game, e: Enemy) {
  if (shielded(g, e))
    return;
  if (e.kind === 'boss')
    e.push = 210;
  else
    e.hp = 0;
  // Ein bisschen Luft verschaffen: Die vorderen Reihen taumeln zurück.
  stagger(g, e, 90, 190);
  lose(g, ZOMBIES.bite[e.kind]);
}

// Stößt alle zurück, die näher als near vor der Figur sind.
export function stagger(g: Game, but: Enemy | null, near: number, shove: number) {
  for (const o of g.enemies)
    if (o.kind !== 'boss' && o.kind !== 'crystal' && o !== but && !o.past && g.py - o.y < near)
      o.shove = Math.max(o.shove, shove);
}
