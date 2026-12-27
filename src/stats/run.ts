// Was über eine Runde gemeldet wird. Ohne Browser, damit es sich testen lässt.
import type { Analytics } from '../config/analytics.ts';
import type { Game } from '../game/game.ts';

// Ohne Angabe, wer verantwortlich ist, darf nicht gemessen werden. Deshalb zählt beides.
export const isReady = (a: Analytics): boolean => /^G-[A-Z0-9]+$/.test(a.id) && a.contact.some(line => line.trim());

// died: gefressen worden, quit: mitten in der Runde neu gestartet
export type Ending = 'died' | 'quit';

export const startFacts = (g: Game) => ({ character: g.character.id });

export const endFacts = (g: Game, ending: Ending) => ({
  character: g.character.id,
  ending,
  wave: g.wave,
  rank: g.rank,
  bosses: g.bossCount - (g.boss ? 1 : 0),
  kills: g.kills,
  score: g.score,
  seconds: Math.round(g.time),
  weapons: g.arms.map(a => a.id).sort().join(','), // sortiert, damit gleiche Kombinationen gleich heißen
});

// Alles, was gezählt wird. Neue Ereignisse hier eintragen und in der README erklären.
export interface Facts {
  run_start: ReturnType<typeof startFacts>;
  run_end: ReturnType<typeof endFacts>;
  shelter_buy: { perk: string; step: number };
  app_install: Record<string, never>;
}
