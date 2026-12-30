// Superwaffen: wann zwei Waffen verschmelzen und wie das Ergebnis schießt.
import { EVOLUTIONS, evolution } from '../config/evolutions.ts';
import { WEAPONS } from '../config/weapons.ts';
import type { Evolution } from '../config/evolutions.ts';
import { newArm, shoot } from './weapons.ts';
import type { Arm, WeaponId } from './weapons.ts';
import type { Game } from './game.ts';

// Die beiden Waffen, aus denen eine Superwaffe besteht. Eine normale Waffe besteht nur aus sich selbst.
export function parts(a: Arm): Arm[] {
  const e = evolution(a.id);
  // Die Axt der Blutmühle wirbelt bei jedem Hieb.
  return e ? e.from.map((id, i) => ({ ...a, id, perk: e.perks[i]!, count: id === 'axe' ? WEAPONS.axe.whirlEvery - 1 : a.count })) : [a];
}
// Die Startwaffe hinter einer Superwaffe, davon hängen die Upgrades aus dem Laden ab
export const rootOf = (id: WeaponId): WeaponId => evolution(id)?.from[0] ?? id;

export function evolvedFire(g: Game, a: Arm, dmg: number): boolean {
  const e = evolution(a.id);
  if (!e) return false;
  const [first, second] = parts(a);
  shoot(g, first!, dmg);
  if (a.count % e.every === 0) shoot(g, second!, dmg * e.share);
  return true;
}

// Beide Waffen haben ihren Perk, und die Evolution ist freigekauft.
export function ripe(g: Game): Evolution | undefined {
  const done = (id: WeaponId) => g.arms.some(a => a.id === id && a.perk);
  return EVOLUTIONS.find(e => e.lock <= g.perk('evo') && !g.refused.includes(e.id) && e.from.every(done));
}

export function evolve(g: Game, e: Evolution): void {
  const [a, b] = e.from.map(id => g.arms.find(o => o.id === id)!) as [Arm, Arm];
  // Von jedem Power-up zählt die höhere Stufe.
  const fresh: Arm = { ...newArm(e.id), dmg: Math.max(a.dmg, b.dmg), rate: Math.max(a.rate, b.rate), special: Math.max(a.special, b.special), perk: 'evolved' };
  g.arms = g.arms.filter(o => o !== b).map(o => o === a ? fresh : o);
  g.events.push({ t: 'evolve', id: e.id });
}
