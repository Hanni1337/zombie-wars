// Erfahrung, Level und die Auswahl dazwischen: neue Waffe, Power-up, Perk oder Superwaffe.
import { PLAYER } from '../config/player.ts';
import { LEVELS, WEAPONS, weapon } from '../config/weapons.ts';
import { EXTRA_PERKS } from '../config/evolutions.ts';
import { evolve, ripe } from './evolutions.ts';
import { newArm, upsOf } from './weapons.ts';
import type { Game as Host } from './game.ts';
import type { Kind, WeaponId } from './weapons.ts';

export type Choice =
  | { kind: 'weapon'; options: { id: WeaponId }[] }
  | { kind: 'power'; options: { arm: number; what: Kind }[] }
  | { kind: 'perk'; options: { arm: number; id: string }[] }
  | { kind: 'evolve'; options: { id: WeaponId | null }[] }; // null: getrennt lassen

// So viel Erfahrung kostet der Schritt von diesem Level zum nächsten.
export const xpFor = (level: number): number => LEVELS.xpBase + LEVELS.xpStep * (level - 1);

function shuffle<T>(list: T[], rnd: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
}

// Drei Karten. Wer mehrere Waffen hat, sieht immer mindestens zwei davon.
function cards(g: Host): { arm: number; what: Kind }[] {
  const all = shuffle(g.arms.flatMap((a, arm) => upsOf(a) < LEVELS.upMax ? (['dmg', 'rate', 'special'] as const).map(what => ({ arm, what })) : []), g.rnd);
  const pick = all.slice(0, 3), other = all.find(c => c.arm !== pick[0]?.arm);
  if (other && pick.every(c => c.arm === pick[0]!.arm)) pick[2] = other;
  return pick;
}

// Steht ein Aufstieg an, hält das Spiel an, bis gewählt ist. Mehrere kommen nacheinander.
export function levelUp(g: Host): void {
  while (!g.over && !g.shop && !g.choice && g.xp >= xpFor(g.rank)) {
    g.xp -= xpFor(g.rank);
    g.rank++;
    if (LEVELS.weaponLevels.includes(g.rank)) {
      const free = (Object.keys(WEAPONS) as WeaponId[]).filter(id => !weapon(id).starter && !weapon(id).evolved && (weapon(id).lock ?? 0) <= g.perk('weapons') && !g.arms.some(a => a.id === id));
      g.choice = { kind: 'weapon', options: shuffle(free, g.rnd).slice(0, 3).map(id => ({ id })) };
    } else {
      const options = cards(g);
      if (options.length) g.choice = { kind: 'power', options };
      else {
        // Alles ausgebaut: ein Verband
        g.heal(g.maxLife * PLAYER.bandage);
        g.events.push({ t: 'levelheal' });
      }
    }
    if (g.choice) g.events.push({ t: 'level', n: g.rank });
  }
}

// Die beiden eigenen Perks der Waffe und, wenn freigekauft, einer der neuen
function perksFor(g: Host, id: WeaponId): string[] {
  const own = weapon(id).perks.map(p => p.id), more = EXTRA_PERKS.filter(p => p.lock <= g.perk('perks')).map(p => p.id);
  return [...own, ...shuffle(more, g.rnd).slice(0, 1)];
}

export function choose(g: Host, i: number): void {
  const c = g.choice;
  if (!c?.options[i]) return;
  g.choice = null;
  if (c.kind === 'weapon') g.arms.push(newArm(c.options[i]!.id));
  else if (c.kind === 'perk') {
    const o = c.options[i]!;
    g.arms[o.arm]!.perk = o.id;
    const e = ripe(g);
    if (e) g.choice = { kind: 'evolve', options: [{ id: e.id }, { id: null }] };
  } else if (c.kind === 'evolve') {
    const e = ripe(g)!;
    if (c.options[i]!.id) evolve(g, e);
    else g.refused.push(e.id);
  } else {
    const o = c.options[i]!, a = g.arms[o.arm]!;
    a[o.what]++;
    if (upsOf(a) === LEVELS.upsForPerk && !a.perk && !weapon(a.id).evolved) g.choice = { kind: 'perk', options: perksFor(g, a.id).map(id => ({ arm: o.arm, id })) };
  }
  // Einen Moment Luft, bis der Finger wieder liegt
  if (!g.choice) g.invuln = Math.max(g.invuln, 0.5);
  levelUp(g);
}
