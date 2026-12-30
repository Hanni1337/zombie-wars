// Die jüngeren Waffen: Geschützturm, die Startwaffen von Mechanikerin und Nonne und alle, die man im Unterschlupf freikauft.
import { ROAD_L, ROAD_R } from '../config/world.ts';
import { SHOTS, WEAPONS } from '../config/weapons.ts';
import { clamp } from './math.ts';
import { alive, bullet, crowd, lob, mid, path, prey, reachOf } from './weapons.ts';
import type { Arm, Fire, WeaponId } from './weapons.ts';
import type { Game } from './game.ts';
import type { Enemy, Flare, Shot } from './types.ts';

// Der Nächste, auf den eine selbst zielende Waffe schießen würde
function nearest(g: Game, x: number, y: number, reach: number, but?: Set<Enemy>): Enemy | null {
  let best: Enemy | null = null, bd = reach;
  for (const e of g.enemies) {
    if (!prey(g, e) || but?.has(e)) continue;
    const d = Math.hypot(e.x - x, mid(e) - y);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

export function turretsAt(g: Game, a: Arm): [number, number][] {
  const at = (side: number): [number, number] => [clamp(g.x + side * 17, ROAD_L, ROAD_R), g.py + 1];
  return a.perk === 'twin' ? [at(-1), at(1)] : [at(-1)];
}
// Schießt von jedem Turm eine Kugel auf den Nächsten
export function turretFire(g: Game, from: [number, number][], dmg: number, reach: number, pierce: number, blast: number): boolean {
  let fired = false;
  for (const [x, y] of from) {
    const e = nearest(g, x, y - 10, reach);
    if (!e) continue;
    const dx = e.x - x, dy = mid(e) + e.speed * 0.1 - (y - 10), d = Math.max(1, Math.hypot(dx, dy));
    g.bullets.push({ gun: 'turret', x, y: y - 10, vx: dx / d * SHOTS.bulletSpeed, vy: Math.min(-40, dy / d * SHOTS.bulletSpeed), dmg, far: dmg, gone: 0.01, reach: reach * 1.2, pierce, hit: [], blast, strong: blast > 0 });
    g.events.push({ t: 'shot', gun: 'turret', x, y: y - 12 });
    fired = true;
  }
  return fired;
}

// Wo eine Flasche landet: beim Ersten, der vor der Figur im Weg ist, sonst ein Stück voraus
export function throwTo(g: Game, x: number, reach: number): number {
  let y = g.py - reach * 0.75;
  for (const e of g.enemies)
    if (alive(g, e) && !e.past && Math.abs(e.x - x) < e.half + 9 && g.py - e.y < reach) y = Math.max(y, e.y + 5);
  for (const b of g.blocks)
    if (b.hp > 0 && Math.abs(b.x - x) < b.half + 4 && b.y < g.py && g.py - b.y < reach) y = Math.max(y, b.y);
  return Math.min(y, g.py - 14);
}

export const chainsawReach = (g: Game, a: Arm): number => {
  const W = WEAPONS.chainsaw;
  return reachOf(g, 'chainsaw') * (1 + W.wider * a.special) * (a.perk === 'full' ? 1 + W.full : 1);
};
export const birdsOf = (a: Arm): number => (WEAPONS.crows.birds + a.special) * (a.perk === 'murder' ? 2 : 1);

export const MORE: Partial<Record<WeaponId, Fire>> = {
  turret(g, a, dmg) {
    return turretFire(g, turretsAt(g, a), dmg, reachOf(g, 'turret') * (1 + WEAPONS.turret.longer * a.special), 0, a.perk === 'flak' ? 1 : 0);
  },

  nail(g, a, dmg) {
    const n = 1 + g.level('multi'), more = { gun: 'nail' as const, dmg, far: dmg, pierce: g.level('pierce') + a.special, blast: g.level('blast'), strong: false, pin: a.perk === 'pin' };
    for (let i = 0; i < n; i++) bullet(g, g.x + 3 + (i - (n - 1) / 2) * 5, 0, more);
    const fan = g.level('spread') + (a.perk === 'fan' ? 1 : 0);
    for (let i = 1; i <= fan; i++)
      for (const s of [-1, 1]) bullet(g, g.x + 3, s * 7 * i, more);
    g.events.push({ t: 'shot', gun: 'nail', x: g.x + 3, y: g.py - 22 });
    return true;
  },

  holy(g, a, dmg) {
    const W = WEAPONS.holy, r = W.splash * (1 + W.bigger * a.special) * (1 + W.spread * g.level('spread')), reach = reachOf(g, 'holy');
    const n = (a.perk === 'twin' ? 2 : 1) + g.level('multi'), gap = r * 1.1;
    for (let i = 0; i < n; i++) {
      const x = clamp(g.x + (i - (n - 1) / 2) * gap, ROAD_L + 4, ROAD_R - 4);
      lob(g, 'flask', x, throwTo(g, x, reach), { dur: W.air, r, dmg: dmg * (1 + W.shards * g.level('blast')), life: W.burn * (a.perk === 'light' ? W.light : 1) + W.longer * g.level('pierce') });
    }
    g.events.push({ t: 'lob' });
    return true;
  },

  chainsaw(g, a, dmg) {
    const r = chainsawReach(g, a), y = g.py - 6;
    let kills = 0;
    for (const e of [...g.enemies]) {
      if (e.hp <= 0 || e.kind === 'crystal' || Math.hypot(e.x - g.x, (e.y - y) * 0.9) > r + e.half) continue;
      g.hurtEnemy(e, dmg, e.x, mid(e), a.count % 3 !== 0);
      if (e.hp <= 0) kills++;
    }
    g.strike(g.x, r * 0.7, y - r, y + 4, dmg, true);
    if (a.perk === 'toll' && kills) g.heal(kills * WEAPONS.chainsaw.toll);
    return true;
  },

  sniper(g, a, dmg) {
    const W = WEAPONS.sniper, x = g.x + 2, y = g.py - 24, taken = new Set<Enemy>();
    for (let n = a.perk === 'double' ? 2 : 1; n > 0; n--) {
      let aim: Enemy | null = null;
      for (const e of g.enemies)
        if (prey(g, e) && !taken.has(e) && g.py - e.y > 20 && (!aim || e.hp > aim.hp)) aim = e;
      if (!aim) break;
      // Die Kugel fliegt durch das Ziel hindurch bis in den Nebel und trifft alle auf ihrem Weg.
      const dx = aim.x - x, dy = mid(aim) - y, d = Math.max(1, Math.hypot(dx, dy)), far = (y - g.horizon) / Math.max(1, -dy) * d;
      for (const e of [...g.enemies]) {
        if (!prey(g, e)) continue;
        const px = e.x - x, py = mid(e) - y, along = (px * dx + py * dy) / d, off = Math.abs(px * dy - py * dx) / d;
        if (along < 0 || off > e.half + 2) continue;
        taken.add(e);
        g.hurtEnemy(e, dmg * (e.kind === 'boss' || e.kind === 'elite' ? 1 + W.hunter * a.special : 1), e.x, mid(e));
      }
      if (a.perk === 'frag') g.explode(aim.x, mid(aim), 26, aim, dmg * 0.7, true);
      g.events.push({ t: 'snipe', x, y, x1: x + dx / d * far, y1: y + dy / d * far });
    }
    return taken.size > 0;
  },

  acid(g, a, dmg) {
    const W = WEAPONS.acid, wide = W.wide * (1 + W.bigger * a.special);
    let last: Enemy | null = null;
    for (let n = a.perk === 'twin' ? 2 : 1; n > 0; n--) {
      const aim = crowd(g, wide * 0.6, 0.35, last);
      if (!aim) break;
      last = aim;
      lob(g, 'acid', aim.x, aim.y + 12, { dur: W.air, r: wide, dmg, life: W.lasts, extra: a.perk === 'melt' });
    }
    if (last) g.events.push({ t: 'lob' });
    return last !== null;
  },

  flare(g, a, dmg) {
    const W = WEAPONS.flare;
    let last: Enemy | null = null;
    for (let n = a.perk === 'twin' ? 2 : 1; n > 0; n--) {
      const aim = crowd(g, W.lure * 0.7, 0.5, last);
      if (!aim) break;
      last = aim;
      lob(g, 'flare', clamp(aim.x, ROAD_L + 14, ROAD_R - 14), Math.max(aim.y + 6, g.horizon + path(g) * 0.24), { dur: W.air, dmg, life: W.lasts + a.special, extra: a.perk === 'bang' });
    }
    if (last) g.events.push({ t: 'shot', gun: 'flare', x: g.x + 2, y: g.py - 22 });
    return last !== null;
  },

  crows(g, a, dmg) {
    const reach = reachOf(g, 'crows'), taken = new Set<Enemy>(), at: [number, number][] = [];
    for (let n = birdsOf(a); n > 0; n--) {
      const e = nearest(g, g.x, g.py - 14, reach, taken);
      if (!e) break;
      // Einen Boss greifen alle gemeinsam an.
      if (e.kind !== 'boss') taken.add(e);
      at.push([e.x, mid(e)]);
      if (a.perk === 'eyes' && e.kind !== 'boss') e.freeze = Math.max(e.freeze ?? 0, 0.5);
      g.hurtEnemy(e, dmg, e.x, mid(e));
    }
    if (at.length) g.events.push({ t: 'dive', at });
    return at.length > 0;
  },
};

// Flasche, Säure oder Fackel kommt am Boden an.
export function land(g: Game, s: Shot): void {
  g.events.push({ t: 'land', kind: s.kind as 'flask', x: s.x, y: s.y });
  if (s.kind === 'flare') {
    g.flares.push({ x: s.x, y: s.y, life: s.life, tick: 0, heat: s.dmg, bang: s.extra ? s.dmg * WEAPONS.flare.bang : 0 });
    return;
  }
  if (s.kind === 'acid') {
    g.zones.push({ kind: 'acid', x: clamp(s.x, ROAD_L + s.r * 0.4, ROAD_R - s.r * 0.4), y: s.y, w: s.r, h: s.r * 0.62, life: s.life, tick: 0, heat: s.dmg, melt: s.extra });
    return;
  }
  for (const e of [...g.enemies])
    if (alive(g, e) && Math.hypot(e.x - s.x, (e.y - s.y) * 1.2) < s.r + e.half) g.hurtEnemy(e, s.dmg, e.x, mid(e));
  g.strike(s.x, s.r * 0.8, s.y - s.r, s.y + 8, s.dmg);
  g.zones.push({ kind: 'holy', x: s.x, y: s.y, w: s.r * 1.8, h: s.r * 1.1, life: s.life, tick: 0, heat: s.dmg * WEAPONS.holy.after });
}

export function moveFlares(g: Game, dt: number): void {
  g.flares = g.flares.filter(f => {
    // Sie wandert mit der Straße, aber nie bis vor die Füße der Figur.
    f.y = Math.min(f.y + g.road * dt, Math.max(f.y, g.py - path(g) * 0.35));
    f.life -= dt;
    f.tick -= dt;
    if (f.tick <= 0) {
      f.tick = 0.25;
      for (const e of [...g.enemies])
        if (alive(g, e) && e.kind !== 'crystal' && Math.hypot(e.x - f.x, e.y - f.y) < 18 + e.half) g.hurtEnemy(e, f.heat * 0.25, e.x, mid(e), true);
    }
    if (f.life <= 0 && f.bang) g.explode(f.x, f.y - 6, 38, null, f.bang, true);
    return f.life > 0;
  });
}

// Zu welcher Fackel es diesen Zombie zieht. Wer schon an ihr vorbei ist, dreht nicht mehr um.
export function lured(g: Game, e: Enemy): Flare | null {
  if (e.past || e.kind === 'boss' || e.kind === 'crystal') return null;
  for (const f of g.flares)
    if (e.y < f.y + 6 && Math.hypot(e.x - f.x, e.y - f.y) < WEAPONS.flare.lure) return f;
  return null;
}
