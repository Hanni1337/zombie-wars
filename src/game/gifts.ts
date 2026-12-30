// Was der Unterschlupf während der Runde bewirkt: Auren, Regeneration, Vampirismus und explosive Leichen.
import { SHELTER } from '../config/shelter.ts';
import { stagger } from './life.ts';
import { might } from './weapons.ts';
import type { Game } from './game.ts';
import type { Enemy } from './types.ts';

// Die Nonne beginnt mit der ersten Stufe und ist den anderen immer eine voraus.
export const auraStage = (g: Game): number => g.perk('aura') + (g.character.aura ? 1 : 0);
export const auraReady = (g: Game): boolean => auraStage(g) > 0 && g.auraIn <= 0;
export const poisonReach = (g: Game): number => SHELTER.poisonNear[g.perk('poison') - 1] ?? 0;

export function moveGifts(g: Game, dt: number) {
  g.auraIn = Math.max(0, g.auraIn - dt);
  // Bei der Flucht zählt nur das Buschmesser.
  if (g.flight)
    return;
  if (g.perk('regen') && g.life > 0)
    g.heal(g.maxLife * SHELTER.regen * g.perk('regen') * dt);
  const reach = poisonReach(g);
  g.poisonIn -= dt;
  if (reach && g.poisonIn <= 0) {
    g.poisonIn = 0.25;
    for (const e of [...g.enemies])
      if (e.hp > 0 && e.kind !== 'crystal' && Math.hypot(e.x - g.x, e.y - g.py + 6) < reach + e.half)
        g.hurtEnemy(e, might(g) * SHELTER.poison * g.perk('poison') * 0.25, e.x, e.y - e.tall / 2, true);
  }
}

// Fängt die Aura diesen Biss ab?
export function shielded(g: Game, e: Enemy): boolean {
  if (!auraReady(g))
    return false;
  g.auraIn = SHELTER.aura[Math.min(SHELTER.aura.length, auraStage(g)) - 1]!;
  g.invuln = Math.max(g.invuln, 0.5);
  if (e.kind === 'boss')
    e.push = 210;
  stagger(g, null, SHELTER.auraNear, SHELTER.auraPush);
  g.events.push({ t: 'shield', x: g.x, y: g.py });
  return true;
}

// Einmal pro Runde wieder aufstehen
export function risen(g: Game): boolean {
  const share = SHELTER.revive[g.perk('revive') - 1];
  if (!share || g.revived)
    return false;
  g.revived = true;
  g.life = g.maxLife * share;
  g.invuln = SHELTER.reviveInvuln;
  stagger(g, null, g.py, SHELTER.auraPush);
  g.events.push({ t: 'revive', x: g.x, y: g.py });
  return true;
}

// Trifft der Schuss kritisch?
export const critical = (g: Game): boolean => g.perk('crit') > 0 && g.rnd() < SHELTER.crit * g.perk('crit');

export function afterKill(g: Game, e: Enemy) {
  if (g.perk('vamp') && !g.over)
    g.heal(SHELTER.vamp * g.perk('vamp'));
  // Wer durch eine solche Explosion stirbt, explodiert nicht noch einmal. Sonst räumt eine Kette die ganze Straße.
  if (g.perk('boom') && !g.booming && e.kind !== 'boss' && e.kind !== 'crystal' && g.rnd() < SHELTER.boom * g.perk('boom')) {
    g.booming = true;
    g.explode(e.x, e.y - e.tall / 2, SHELTER.boomNear, e, e.max * SHELTER.boomShare, true);
    g.events.push({ t: 'burst', x: e.x, y: e.y, kind: e.kind });
    g.booming = false;
  }
}
