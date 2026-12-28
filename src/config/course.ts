// Die zufällige Straße (FEATURES.course): ihre Bausteine und was darauf im Weg steht.
export const COURSE = {
  slant: 46, // auf so vielen Pixeln geht die Breite eines Stücks in die des nächsten über
  slow: 0.35, // Anteil des Tempos, der vor einer Barrikade über die ganze Straße bleibt
  dug: 0.52, // ... und wie viel, sobald die eigene Spur frei ist
  lane: 50, // so weit muss sie dafür frei sein
  patience: 1.5, // spätestens nach so vielen Sekunden bröckelt, woran man hängt
  sight: 105, // so weit voraus zählt, was im Weg steht
  idleRush: 1.6, // so viel schneller geht es weiter, wenn weder Zombies noch Hindernisse in der Nähe sind
  near: 40, // bis zu dieser Entfernung graben Kugeln mit voller Kraft ...
  far: 110, // ... ab hier nur noch mit einem Bruchteil
  weak: 0.15,
  surge: 0.2, // Sekunden, die die Figur nach einem Durchbruch vorstößt
  surgeRush: 3.6,
  gnaw: 55, // so viele Sekunden bräuchte ein einzelner Zombie, um sich durch einen Block zu fressen
  meter: 13, // Pixel pro angezeigtem Meter
  blast: { barrel: 47, wreck: 34 }, // Radius der Explosion
  fuse: 0.09, // Verzögerung, mit der ein Fass das nächste zündet
  alarm: 5, // Sekunden Autoalarm
};
export type Kind = 'street' | 'jam' | 'alley' | 'plaza' | 'bridge' | 'collapse' | 'bend' | 'slalom' | 'escape';
export const NAMES: Record<Kind, string> = {
  street: 'Hauptstraße', jam: 'Stau', alley: 'Enge Gasse', plaza: 'Marktplatz', bridge: 'Brücke',
  collapse: 'Eingestürztes Haus', bend: 'Kurven', slalom: 'Straßensperre', escape: 'Flucht',
};
// secs: Sekunden Dauerfeuer, bis es zerbricht. half/deep: halbe Breite und Tiefe am Boden.
// hits: Hiebe mit dem Buschmesser. vine: Ranken, an ihnen prallen Schüsse ab.
interface Shape { secs?: number; hits: number; half: number; deep: number; vine?: boolean; gem?: 'red' | 'green' }
export const BLOCKS = {
  // Dornenhecke der Flucht: hell und dünn oder dunkel und dornig, dazu Kristalle in hellen Ranken
  vine: { hits: 2, half: 7.5, deep: 13, vine: true },
  thorn: { hits: 4, half: 7.5, deep: 13, vine: true },
  vineRed: { hits: 2, half: 7.5, deep: 13, vine: true, gem: 'red' },
  vineGreen: { hits: 2, half: 7.5, deep: 13, vine: true, gem: 'green' },
  // Hindernisse auf der Straße
  rubble: { secs: 0.38, hits: 3, half: 7.5, deep: 13 },
  hard: { secs: 0.76, hits: 3, half: 7.5, deep: 13 }, // Stahlbeton, dunkel und mit Nieten: hält doppelt so viel aus wie rubble
  green: { secs: 0.8, hits: 3, half: 7.5, deep: 13, gem: 'green' },
  red: { secs: 0.6, hits: 3, half: 7.5, deep: 13, gem: 'red' },
  crate: { secs: 0.3, hits: 1, half: 7, deep: 11 },
  planks: { secs: 0.6, hits: 3, half: 15, deep: 8 },
  concrete: { secs: 1, hits: 3, half: 13, deep: 9 },
  barrel: { secs: 0.1, hits: 1, half: 5, deep: 8 },
  wreck: { secs: 1.3, hits: 3, half: 11, deep: 38 },
  across: { secs: 1.1, hits: 3, half: 20, deep: 18 },
  alarm: { secs: 1.3, hits: 3, half: 11, deep: 38 },
} satisfies Record<string, Shape>;
export const shapeOf = (kind: BlockKind): Shape => BLOCKS[kind];
export type BlockKind = keyof typeof BLOCKS;
