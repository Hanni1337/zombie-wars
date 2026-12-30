// Spezialfähigkeiten der Figuren: aufladen durch Kills, auslösen von Hand oder von selbst.
import { ABILITIES, SPECIAL } from '../config/abilities.ts';
import { WORLD_W } from '../config/world.ts';
import { PLAYER } from '../config/player.ts';
import { stagger } from './life.ts';
import { might, reachOf } from './weapons.ts';
import { turretFire } from './newarms.ts';
import type { Arm } from './weapons.ts';
import type { Game } from './game.ts';

export interface Special {
  charge: number; // Kills seit dem letzten Mal
  left: number; // Sekunden, die sie noch wirkt
  spot: [number, number] | null; // dort steht das Geschütz der Mechanikerin
  cool: number;
}
export const newSpecial = (): Special => ({ charge: 0, left: 0, spot: null, cool: 0 });

const stage = (g: Game): number => g.perk('special');
export const abilityOf = (g: Game) => ABILITIES[g.character.id]!;
export const chargeFor = (g: Game): number => SPECIAL.kills + SPECIAL.killsGrow * g.wave;
export const charged = (g: Game): number => Math.min(1, g.special.charge / chargeFor(g));
export const secondsOf = (g: Game): number => abilityOf(g).seconds * (1 + SPECIAL.longer * (stage(g) - 1));
const force = (g: Game): number => 1 + SPECIAL.stronger * (stage(g) - 1);
// Wirkt sie gerade, und zwar bei dieser Figur?
export const active = (g: Game, who: string): boolean => g.special.left > 0 && g.character.id === who;

export function chargeUp(g: Game) {
  if (stage(g) && g.special.left <= 0)
    g.special.charge++;
}

export const ready = (g: Game): boolean => stage(g) > 0 && charged(g) >= 1 && g.special.left <= 0 && !g.flight && !g.over && !g.crossing;

export function trigger(g: Game): boolean {
  if (!ready(g))
    return false;
  const s = g.special, who = g.character.id;
  s.charge = 0;
  s.left = secondsOf(g);
  if (who === 'drifter')
    g.invuln = Math.max(g.invuln, s.left);
  if (who === 'mechanic')
    s.spot = [g.x + (g.x < WORLD_W / 2 ? 25 : -25), g.py - 4];
  if (who === 'nun') {
    g.heal(g.maxLife * SPECIAL.blessing * force(g));
    stagger(g, null, g.py, SPECIAL.push);
    if (g.boss)
      g.boss.push = SPECIAL.push;
    for (const e of [...g.enemies])
      if (e.kind !== 'crystal' && !e.past)
        g.hurtEnemy(e, might(g) * SPECIAL.holy * force(g), e.x, e.y - e.tall / 2, true);
  }
  g.events.push({ t: 'special', who });
  return true;
}

// Von selbst nur, wenn es sich lohnt: Die Rolle rettet, der Segen heilt, der Rest braucht Gegner.
function worth(g: Game): boolean {
  const near = g.enemies.filter(e => !e.past && e.kind !== 'crystal' && g.py - e.y < g.span * 0.6);
  if (g.character.id === 'drifter')
    return near.some(e => g.py - e.y < 26 && Math.abs(e.x - g.x) < e.half + PLAYER.body + 4);
  if (g.character.id === 'nun')
    return g.life < g.maxLife * 0.6 || near.some(e => g.py - e.y < 40 && Math.abs(e.x - g.x) < 14);
  return near.length >= SPECIAL.crowd || near.some(e => e.kind === 'boss');
}

export function moveSpecial(g: Game, dt: number) {
  if (g.autoSpecial && ready(g) && worth(g))
    trigger(g);
  const s = g.special;
  if (s.left <= 0)
    return;
  s.left -= dt;
  if (g.character.id === 'drifter') {
    // Wer beim Rollen im Weg steht, fliegt zur Seite.
    for (const e of [...g.enemies])
      if (!e.past && e.kind !== 'crystal' && Math.hypot(e.x - g.x, e.y - g.py) < 24) {
        g.hurtEnemy(e, might(g) * SPECIAL.roll * force(g) * dt, e.x, e.y - 8, true);
        if (e.kind !== 'boss')
          e.shove = Math.max(e.shove, 160);
      }
  }
  if (s.spot) {
    s.spot[1] = Math.min(g.py + 30, s.spot[1] + g.road * dt * 0.3);
    s.cool -= dt;
    while (s.cool <= 0) {
      s.cool += SPECIAL.turretEvery;
      turretFire(g, [s.spot], might(g) * SPECIAL.turret * force(g) * (1 + (g.character.machines ?? 0)), reachOf(g, 'smg'), 1, 1);
    }
  }
  if (s.left <= 0) {
    s.left = 0;
    s.spot = null;
  }
}

// Was Sperrfeuer und Raserei mit der Startwaffe machen
export const specialRate = (g: Game, a: Arm): number => a === g.arms[0] && active(g, 'guard') ? SPECIAL.barrage : a === g.arms[0] && active(g, 'berserker') ? SPECIAL.frenzy : 1;
export const specialDamage = (g: Game, a: Arm): number => a !== g.arms[0] ? 1 : active(g, 'berserker') ? SPECIAL.furious * force(g) : active(g, 'guard') ? force(g) : 1;
