// Waffen: wann sie feuern, wen sie treffen, was dabei auf der Straße entsteht. Die jüngeren stehen in newarms.ts.
// Werte stehen in config/weapons.ts. Gezeichnet wird anderswo, hier entstehen nur Ereignisse und Zustände.
import type { Game as Host } from './game.ts';
import { EXTRA } from '../config/evolutions.ts';
import { evolvedFire, parts } from './evolutions.ts';
import { active, specialDamage, specialRate } from './special.ts';
import { proc } from './procs.ts';
import { MORE, land, moveFlares } from './newarms.ts';
import type { Bullet, Enemy, Gem, Shot } from './types.ts';
import { ROAD_L, ROAD_R } from '../config/world.ts';
import { SHOTS, LEVELS, WEAPONS, weapon } from '../config/weapons.ts';

export type WeaponId = keyof typeof WEAPONS;
export type Kind = 'dmg' | 'rate' | 'special';

// Eine Waffe in der Hand der Figur, mit ihren Power-ups
export interface Arm {
  id: WeaponId;
  dmg: number;
  rate: number;
  special: number;
  perk: string | null;
  cool: number;
  count: number; // Angriffe bisher
  kills: number; // für den Blutrausch
  rage: number; // Sekunden doppeltes Tempo
}

export const newArm = (id: WeaponId): Arm => ({ id, dmg: 0, rate: 0, special: 0, perk: null, cool: 0.4, count: 0, kills: 0, rage: 0 });
export const upsOf = (a: Arm): number => a.dmg + a.rate + a.special;
export const mostUps = (a: Arm): number => weapon(a.id).evolved ? LEVELS.upMaxEvolved : LEVELS.upMax;
export const path = (g: Host) => g.span;
export const reachOf = (g: Host, id: WeaponId): number => path(g) * WEAPONS[id].reach;
export const damageOf = (g: Host, a: Arm): number => WEAPONS[a.id].dmg * g.power * (1 + LEVELS.upDamage * a.dmg) * (weapon(a.id).machine ? 1 + (g.character.machines ?? 0) : 1) * moodOf(g, a) * specialDamage(g, a);
// Grundschaden für alles, was keine Waffe ist, etwa Auren und Fähigkeiten. Wächst mit Level, Laden und Unterschlupf.
export const might = (g: Host): number => 10 * g.power * (1 + LEVELS.might * (g.rank - 1));
// Neue Perks, die vom Augenblick abhängen
function moodOf(g: Host, a: Arm): number {
  if (a.perk === 'x-calm') return g.still >= EXTRA.calmAfter ? 1 + EXTRA.calm : 1;
  if (a.perk === 'x-crowd') return 1 + Math.min(EXTRA.crowdMost, EXTRA.crowd * g.enemies.length);
  if (a.perk === 'x-last') return g.life < g.maxLife * EXTRA.lastBelow ? 1 + EXTRA.last : 1;
  return 1;
}
export const everyOf = (g: Host, a: Arm): number => WEAPONS[a.id].every * g.haste / (1 + LEVELS.upRate * a.rate) * (a.rage > 0 || (a.perk === 'x-salvo' && g.time % EXTRA.salvoEvery < EXTRA.salvo) ? 0.5 : 1) / specialRate(g, a);
export const mid = (e: Enemy) => e.y - e.tall / 2;
export const alive = (g: Host, e: Enemy) => e.hp > 0 && e.y > g.horizon + 6;
// Waffen, die selbst zielen, lassen den Kristallzombie in Ruhe: Ihn anzugreifen soll eine Entscheidung bleiben.
export const prey = (g: Host, e: Enemy) => alive(g, e) && e.kind !== 'crystal' && e.y < g.py + 4;

// Schaden pro Sekunde auf ein einzelnes Ziel, auf das man hält. Danach richtet sich der Kristallzombie.
export function focusOf(g: Host): number {
  let sum = 0;
  for (const arm of g.arms) {
    const a = parts(arm)[0]!;
    let n = damageOf(g, arm) / (WEAPONS[arm.id].every * g.haste / (1 + LEVELS.upRate * a.rate)) * WEAPONS[arm.id].focus;
    if (a.id === 'smg') n *= (1 + g.level('multi')) * (arm.perk === 'twin' ? 2 : 1);
    if (a.id === 'nail') n *= 1 + g.level('multi') + (arm.perk === 'fan' ? 0.6 : 0);
    if (arm.id === 'holy' && arm.perk === 'twin') n *= 1.6;
    if (a.id === 'shotgun') n *= pellets(g, a) / WEAPONS.shotgun.pellets;
    sum += n;
  }
  return sum;
}

export function ignite(e: Enemy, seconds: number, heat: number, wild = false): void {
  e.burn = Math.max(e.burn ?? 0, seconds);
  e.heat = Math.max(e.heat ?? 0, heat);
  e.wild ||= wild;
}

// Lauffeuer: Wer brennend stirbt, steckt die Nachbarn an.
export function spreadFire(g: Host, dead: Enemy): void {
  for (const e of g.enemies)
    if (e !== dead && e.hp > 0 && e.kind !== 'crystal' && Math.hypot(e.x - dead.x, e.y - dead.y) < WEAPONS.flame.wildReach)
      ignite(e, WEAPONS.flame.burn, dead.heat ?? 0, true);
}

const pellets = (g: Host, a: Arm) => WEAPONS.shotgun.pellets + WEAPONS.shotgun.more * a.special + WEAPONS.shotgun.multi * g.level('multi');

export function bullet(g: Host, x: number, deg: number, more: Pick<Bullet, 'gun' | 'dmg' | 'far' | 'blast' | 'strong'> & Partial<Bullet>): void {
  const a = deg * Math.PI / 180;
  g.bullets.push({ x, y: g.py - 22, vx: Math.sin(a) * SHOTS.bulletSpeed, vy: -Math.cos(a) * SHOTS.bulletSpeed, pierce: g.level('pierce'), hit: [], gone: 0, reach: Infinity, ...more });
}

// Jede Waffe meldet, ob sie wirklich losging. Ohne Ziel wartet sie.
export type Fire = (g: Host, a: Arm, dmg: number) => boolean;
const FIRE = {
  smg(g: Host, a: Arm, dmg: number) {
    const n = (1 + g.level('multi')) * (a.perk === 'twin' ? 2 : 1), gap = Math.min(5, 34 / n);
    const more = { gun: 'smg' as const, dmg, far: dmg, pierce: g.level('pierce') + a.special, blast: g.level('blast') + (a.perk === 'burst' ? 2 : 0), strong: a.perk === 'burst' };
    for (let i = 0; i < n; i++) bullet(g, g.x + 2 + (i - (n - 1) / 2) * gap, 0, more);
    for (let i = 1; i <= g.level('spread'); i++) {
      bullet(g, g.x + 2, 9 * i, more);
      bullet(g, g.x + 2, -9 * i, more);
    }
    g.events.push({ t: 'shot', gun: 'smg', x: g.x + 2, y: g.py - 22 });
    return true;
  },

  axe(g: Host, a: Arm, dmg: number) {
    const W = WEAPONS.axe, spin = active(g, 'berserker') || (a.perk === 'whirl' && a.count % W.whirlEvery === W.whirlEvery - 1);
    const reach = reachOf(g, 'axe') * (1 + W.longer * g.level('multi')) * (spin ? 2 : 1);
    const half = W.half * (1 + W.wider * a.special + W.wider * g.level('spread')) * (spin ? 1.7 : 1);
    const blast = g.level('blast');
    let hits = 0;
    for (const e of [...g.enemies]) {
      if (!alive(g, e) || e.y < g.py - reach || e.y > g.py + (spin ? 24 : 12) || Math.abs(e.x - g.x) > half + e.half) continue;
      hits++;
      g.hurtEnemy(e, dmg, e.x, mid(e));
      if (blast > 0) g.explode(e.x, mid(e), 12 + blast * 6, e, dmg);
      if (e.hp <= 0) {
        if (a.perk === 'rage' && a.rage <= 0 && ++a.kills >= W.rageKills) {
          a.kills = 0;
          a.rage = W.rageTime;
          g.events.push({ t: 'rage' });
        }
      } else if (e.kind === 'boss') e.y = Math.max(g.horizon + 20, e.y - W.bossPush);
      else if (e.kind !== 'crystal') e.shove = Math.max(e.shove, 45 * g.level('pierce'));
    }
    hits += g.strike(g.x, half, g.py - reach, g.py + 6, dmg);
    g.events.push({ t: 'swing', side: a.count % 2 ? 1 : -1, reach, half, spin, hits });
    return true;
  },

  shotgun(g: Host, a: Arm, dmg: number) {
    const W = WEAPONS.shotgun, n = pellets(g, a), reach = reachOf(g, 'shotgun');
    const more = { gun: 'shotgun' as const, dmg, far: dmg * W.far, reach, pierce: W.pierce + g.level('pierce'), blast: g.level('blast'), strong: false, burn: a.perk === 'dragon' ? dmg * 0.9 : 0, recoil: a.perk === 'recoil' };
    for (let i = 0; i < n; i++) bullet(g, g.x + 2, ((i + 0.5) / n - 0.5) * W.cone + (g.rnd() - 0.5) * 2, more);
    for (let i = 1; i <= g.level('spread'); i++)
      for (const s of [-1, 1]) bullet(g, g.x + 2, s * (W.cone / 2 + 5 * i), more);
    g.events.push({ t: 'shot', gun: 'shotgun', x: g.x + 2, y: g.py - 22 });
    return true;
  },

  flame(g: Host, a: Arm, dmg: number) {
    const W = WEAPONS.flame, reach = reachOf(g, 'flame');
    for (const e of [...g.enemies]) {
      const d = g.py - e.y;
      if (!alive(g, e) || d > reach || d < -4 || Math.abs(e.x - g.x) > 6 + d * W.wide + e.half) continue;
      g.hurtEnemy(e, dmg, e.x, mid(e), true);
      if (e.hp > 0) ignite(e, W.burn + a.special, dmg * W.heat, a.perk === 'wild');
    }
    g.strike(g.x, 12, g.py - reach, g.py - 4, dmg * 1.5, true);
    // Feuerteppich: Alle paar Stöße bleibt ein brennender Streifen liegen.
    if (a.perk === 'carpet' && a.count % 12 === 11)
      g.zones.push({ kind: 'fire', x: g.x, y: g.py - reach * 0.75, w: 34, h: 26, life: 4, tick: 0, heat: dmg * W.heat * 1.5 });
    return true;
  },

  tesla(g: Host, a: Arm, dmg: number) {
    const W = WEAPONS.tesla, reach = reachOf(g, 'tesla'), hit = new Set<Enemy>();
    const nearest = (x: number, y: number, max: number) => {
      let best: Enemy | null = null, bd = max;
      for (const e of g.enemies) {
        if (hit.has(e) || !prey(g, e)) continue;
        const d = Math.hypot(e.x - x, mid(e) - y);
        if (d < bd) { bd = d; best = e; }
      }
      return best;
    };
    const pts: [number, number][] = [[g.x, g.py - 24]];
    let at = nearest(g.x, g.py - 24, reach), last: Enemy | null = null;
    if (!at) return false;
    for (let i = W.chain + a.special; i > 0 && at; i--) {
      const e: Enemy = at;
      hit.add(e);
      last = e;
      pts.push([e.x, mid(e)]);
      if (a.perk === 'stun' && e.kind !== 'boss' && !e.past) e.freeze = Math.max(e.freeze ?? 0, 0.5);
      g.hurtEnemy(e, dmg, e.x, mid(e));
      at = nearest(e.x, mid(e), W.jump);
    }
    if (last && a.perk === 'overload') g.explode(last.x, mid(last), 26, last, dmg, true);
    g.events.push({ t: 'arc', pts });
    return true;
  },

  grenade(g: Host, a: Arm, dmg: number) {
    const W = WEAPONS.grenade, aim = crowd(g, W.blast, 0.22);
    if (!aim) return false;
    lob(g, 'grenade', aim.x, aim.y + 5, { dur: W.air, r: W.blast * (1 + W.bigger * a.special), dmg, split: a.perk === 'cluster', wave: a.perk === 'wave' });
    g.events.push({ t: 'lob' });
    return true;
  },

  saw(g: Host, a: Arm, dmg: number) {
    const W = WEAPONS.saw, dir = a.count % 2 ? 1 : -1, wide = ROAD_R - ROAD_L;
    for (const s of a.perk === 'twin' ? [dir, -dir] : [dir])
      g.shots.push({ ...blank, kind: 'saw', x: g.x, y: g.py - 16, dmg, r: 8, vx: s * W.speed, vy: -path(g) / ((W.bounces + a.special + 0.3) * wide / W.speed), back: a.perk === 'back', hit: new Map() });
    g.events.push({ t: 'throw' });
    return true;
  },

  drone(g: Host, a: Arm, dmg: number) {
    const reach = reachOf(g, 'drone');
    let fired = false;
    const taken = new Set<Enemy>();
    for (const [x, y] of dronesAt(g, a)) {
      let aim: Enemy | null = null;
      for (const e of g.enemies)
        if (prey(g, e) && !taken.has(e) && g.py - e.y < reach && (!aim || e.hp > aim.hp || (e.hp === aim.hp && e.y > aim.y))) aim = e;
      // Zwei Drohnen teilen sich die Ziele, einen Boss nehmen sie gemeinsam.
      if (!aim) continue;
      if (aim.kind !== 'boss') taken.add(aim);
      g.events.push({ t: 'beam', x, y, x1: aim.x, y1: mid(aim) });
      g.hurtEnemy(aim, dmg * (aim.kind === 'boss' ? 1 + WEAPONS.drone.hunter * a.special : 1), aim.x, mid(aim));
      fired = true;
    }
    return fired;
  },
} satisfies Partial<Record<WeaponId, Fire>>;

// Die dichteste Stelle der Horde, ein paar Stichproben genügen. near: Anteil des Wegs vor der Figur, der nicht zählt
export function crowd(g: Host, radius: number, near: number, but: Enemy | null = null): Enemy | null {
  const far = g.enemies.filter(e => prey(g, e) && e.y < g.py - path(g) * near && (!but || Math.hypot(e.x - but.x, e.y - but.y) > radius));
  let aim = far[0] ?? null, most = -1;
  for (let i = 0; i < 7 && far.length; i++) {
    const c = far[Math.floor(g.rnd() * far.length)]!, n = far.reduce((s, e) => s + (Math.hypot(e.x - c.x, e.y - c.y) < radius ? 1 : 0), 0) + (c.kind === 'boss' ? 6 : 0);
    if (n > most) { most = n; aim = c; }
  }
  return aim;
}

const blank = { t: 0, x0: 0, y0: 0, x1: 0, y1: 0, dur: 0, r: 0, dmg: 0, split: false, wave: false, vx: 0, vy: 0, back: false, hit: new Map<Enemy, number>(), life: 0, extra: false };
// Im hohen Bogen, normalerweise aus der Hand der Figur
export function lob(g: Host, kind: Shot['kind'], x1: number, y1: number, more: Partial<Shot>, x0 = g.x, y0 = g.py - 22): void {
  g.shots.push({ ...blank, kind, x: x0, y: y0, x0, y0, x1, y1, ...more });
}

export function dronesAt(g: Host, a: Arm): [number, number][] {
  const at = (side: number): [number, number] => [g.x + side * 17, g.py - 33 + Math.sin(g.time * 3 + side) * 2];
  return a.perk === 'swarm' ? [at(1), at(-1)] : [at(1)];
}

const OLD: Partial<Record<WeaponId, Fire>> = FIRE;
export const shoot = (g: Host, a: Arm, dmg: number): boolean => (OLD[a.id] ?? MORE[a.id] ?? evolvedFire)(g, a, dmg);

export function fireArms(g: Host, dt: number): void {
  for (const a of g.arms) {
    a.rage = Math.max(0, a.rage - dt);
    a.cool -= dt;
    // Sehr schnelle Waffen feuern auch zweimal pro Schritt.
    for (let i = 0; i < 3 && a.cool <= 0; i++) {
      if (!shoot(g, a, damageOf(g, a))) {
        a.cool = 0.1;
        break;
      }
      // Doppelschlag: gleich noch einmal
      if (a.perk === 'x-double' && a.count % EXTRA.double === EXTRA.double - 1) shoot(g, a, damageOf(g, a));
      a.count++;
      if (a === g.arms[0]) proc(g, a);
      a.cool += everyOf(g, a);
    }
    if (a.id === 'drone' && a.perk === 'collect') collect(g);
  }
}

// Sammler: Die Drohne holt den nächsten roten Kristall, der sonst liegen bliebe.
function collect(g: Host): void {
  if (Math.floor(g.time * 5) === Math.floor((g.time - 1 / 60) * 5)) return;
  let best: Gem | null = null;
  for (const c of g.gems)
    if (c.kind === 'red' && !c.fly && c.y > g.py - path(g) * 0.5 && (!best || c.y > best.y)) best = c;
  if (best) best.fly = 0.001;
}

export function moveArms(g: Host, dt: number): void {
  const add: (() => void)[] = [];
  g.shots = g.shots.filter(s => {
    s.t += dt;
    if (s.kind !== 'saw') {
      const k = Math.min(1, s.t / s.dur);
      s.x = s.x0 + (s.x1 - s.x0) * k;
      s.y = s.y0 + (s.y1 - s.y0) * k;
      if (k < 1) return true;
      if (s.kind !== 'grenade') {
        land(g, s);
        return false;
      }
      g.explode(s.x, s.y - 6, s.r, null, s.dmg, true);
      if (s.wave)
        for (const e of g.enemies)
          if (e.hp > 0 && e.kind !== 'boss' && e.kind !== 'crystal' && Math.hypot(e.x - s.x, e.y - s.y) < s.r * 1.3) e.shove = Math.max(e.shove, 170);
      if (s.split)
        for (let i = 0; i < 3; i++) {
          const w = i * 2.09 + g.rnd();
          add.push(() => lob(g, 'grenade', s.x + Math.cos(w) * s.r, s.y + Math.sin(w) * s.r * 0.8, { dur: 0.35, r: s.r * 0.6, dmg: s.dmg * 0.4 }, s.x, s.y));
        }
      return false;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if ((s.x < ROAD_L + 5 && s.vx < 0) || (s.x > ROAD_R - 5 && s.vx > 0)) s.vx = -s.vx;
    if (s.y < g.horizon + 4) {
      if (!s.back) return false;
      s.back = false;
      s.vy = -s.vy;
    }
    for (const e of g.enemies) {
      if (!prey(g, e) || Math.abs(e.x - s.x) > e.half + s.r || Math.abs(mid(e) + 3 - s.y) > e.tall / 2 + s.r * 0.6 || s.t < (s.hit.get(e) ?? 0)) continue;
      s.hit.set(e, s.t + 0.35);
      g.hurtEnemy(e, s.dmg, e.x, mid(e));
    }
    return s.y < g.py + 10;
  });
  for (const f of add) f();

  g.zones = g.zones.filter(z => {
    z.y += g.road * dt;
    z.life -= dt;
    z.tick -= dt;
    if (z.tick <= 0) {
      z.tick = 0.25;
      for (const e of g.enemies)
        // Weihwasser hat die Nonne selbst dorthin geworfen, das trifft auch den Kristallzombie.
        if (alive(g, e) && (e.kind !== 'crystal' || z.kind === 'holy') && Math.abs(e.x - z.x) < z.w / 2 + e.half && Math.abs(e.y - z.y) < z.h / 2 + 3) {
          if (z.kind === 'fire') {
            ignite(e, 1, z.heat);
            continue;
          }
          if (z.kind === 'acid') e.slow = 0.4;
          if (z.melt) e.melt = 0.5;
          g.hurtEnemy(e, z.heat * 0.25, e.x, mid(e), true);
        }
    }
    return z.life > 0 && z.y < g.py + 30;
  });

  moveFlares(g, dt);

  for (const e of g.enemies) {
    if (e.slow) e.slow = Math.max(0, e.slow - dt);
    if (e.melt) e.melt = Math.max(0, e.melt - dt);
    if (e.freeze) e.freeze = Math.max(0, e.freeze - dt);
    if (!e.burn || e.hp <= 0) continue;
    e.burn = Math.max(0, e.burn - dt);
    e.tick = (e.tick ?? 0) + dt;
    if (e.tick >= 0.25) {
      e.tick -= 0.25;
      g.hurtEnemy(e, (e.heat ?? 0) * 0.25, e.x, mid(e), true);
    }
  }
}
