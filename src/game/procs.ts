// Epic und Legendary aus dem Laden: Jeder so vielte Angriff der Startwaffe explodiert oder wird zum Blitz.
import { PROCS } from '../config/loot.ts';
import { weapon } from '../config/weapons.ts';
import { damageOf, mid, prey } from './weapons.ts';
import type { Arm } from './weapons.ts';
import type { Game } from './game.ts';
import type { Enemy } from './types.ts';

// Auf wen die Figur gerade hält: der Nächste in ihrer Spur, sonst der Nächste überhaupt
function ahead(g: Game): Enemy | null {
  let best: Enemy | null = null, bd = Infinity;
  for (const e of g.enemies) {
    if (!prey(g, e)) continue;
    const d = g.py - e.y + Math.abs(e.x - g.x) * (Math.abs(e.x - g.x) < e.half + 8 ? 0.2 : 4);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

export function proc(g: Game, a: Arm) {
  for (const id of ['bang', 'bolt'] as const) {
    const p = PROCS[id][g.level(id) - 1];
    if (!p || a.count % p.every) continue;
    const e = ahead(g), dmg = damageOf(g, a) * weapon(a.id).focus * p.every * p.share;
    if (!e) continue;
    if ('r' in p) {
      g.explode(e.x, mid(e), p.r, null, dmg, true);
      continue;
    }
    const pts: [number, number][] = [[g.x, g.py - 24]], hit = new Set<Enemy>();
    for (let at: Enemy | undefined = e; at && hit.size < p.chain;) {
      hit.add(at);
      const x: number = at.x, y: number = mid(at), far = (o: Enemy): number => Math.hypot(o.x - x, mid(o) - y);
      pts.push([x, y]);
      g.hurtEnemy(at, dmg, x, y);
      at = g.enemies.filter(o => !hit.has(o) && prey(g, o) && far(o) < 48).sort((m, n) => far(m) - far(n))[0];
    }
    g.events.push({ t: 'arc', pts });
  }
}
