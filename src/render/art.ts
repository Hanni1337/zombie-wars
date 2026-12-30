// Alle Bilder des Spiels, beim Start einmal gemalt.
import { coinIcons, streetCoins } from './icons.ts';
import { elite } from './newcomers.ts';
import { buildSprites } from './sprites.js';

export function buildArt() {
  const old = buildSprites();
  return { ...old, elite: [elite(0), elite(1)], coins: streetCoins(), gemIcon: { ...old.gemIcon, ...coinIcons() } as Record<string, string> };
}
export type Art = ReturnType<typeof buildArt>;
