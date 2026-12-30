// Alle Bilder des Spiels, beim Start einmal gemalt.
import { abilityIcons, coinIcons, menuIcons, streetCoins, weaponIcons } from './icons.ts';
import { crow, elite, flask, mechanic, nun, treasure, turret } from './newcomers.ts';
import { wall } from './wall.ts';
import { buildSprites } from './sprites.js';

export function buildArt() {
  const old = buildSprites();
  const heroes: Record<string, HTMLCanvasElement[]> = { ...old.heroes, mechanic: mechanic(), nun: nun() };
  return {
    ...old, heroes, bare: { ...old.bare, mechanic: mechanic(true), nun: nun(true) } as Record<string, HTMLCanvasElement[]>,
    portraits: Object.fromEntries(Object.entries(heroes).map(([id, f]) => [id, f[1]!.toDataURL()])) as Record<string, string>,
    elite: [elite(0), elite(1)], treasure: [treasure()], turret: turret(), crow: crow(), flask: flask(), coins: streetCoins(), wall: wall(),
    icons: { ...old.icons, ...weaponIcons(), ...abilityIcons(), ...menuIcons() } as Record<string, string>,
    gemIcon: { ...old.gemIcon, ...coinIcons() } as Record<string, string>,
  };
}
export type Art = ReturnType<typeof buildArt>;
