// Kurven und Brücken in der Stadt, dazu die Dornenhecke der Flucht: woraus sie bestehen und was im Weg steht.
export const COURSE = {
  first: 100, // so viele Pixel nach Beginn der Stadt kommt frühestens die erste Kurve oder Brücke
  gap: [200, 450], // danach so viel gerade Straße dazwischen, ausgewürfelt
  litter: [230, 380], // in der Ödnis steht nach so vielen Pixeln wieder ein Wrack oder Fass am Straßenrand
  slant: 46, // auf so vielen Pixeln geht die Breite eines Stücks in die des nächsten über
  slow: 0.35, // Anteil des Tempos, der vor einer Barrikade über die ganze Straße bleibt
  dug: 0.52, // ... und wie viel, sobald die eigene Spur frei ist
  lane: 50, // so weit muss sie dafür frei sein
  patience: 1.5, // spätestens nach so vielen Sekunden bröckelt, woran man hängt
  sight: 105, // so weit voraus zählt, was im Weg steht
  near: 40, // bis zu dieser Entfernung graben Kugeln mit voller Kraft ...
  far: 110, // ... ab hier nur noch mit einem Bruchteil
  weak: 0.15,
  surge: 0.2, // Sekunden, die die Figur nach einem Durchbruch vorstößt
  surgeRush: 3.6,
  gnaw: 55, // so viele Sekunden bräuchte ein einzelner Zombie, um sich durch einen Block zu fressen
  blast: { barrel: 47, wreck: 34 }, // Radius der Explosion
  fuse: 0.09, // Verzögerung, mit der ein Fass das nächste zündet
};
// street: gerades Stück, in dem die Straße wieder ihre normale Breite bekommt
export type Kind = 'street' | 'bend' | 'bridge' | 'escape';
// secs: Sekunden Dauerfeuer, bis es zerbricht. half/deep: halbe Breite und Tiefe am Boden.
// hits: Hiebe mit dem Buschmesser. vine: Ranken, an ihnen prallen Schüsse ab.
interface Shape { secs?: number; hits: number; half: number; deep: number; vine?: boolean; gem?: 'red' | 'pearl' }
export const BLOCKS = {
  // Dornenhecke der Flucht: hell und dünn oder dunkel und dornig, dazu Kristalle und Perlen in hellen Ranken
  vine: { hits: 2, half: 7.5, deep: 13, vine: true },
  thorn: { hits: 4, half: 7.5, deep: 13, vine: true },
  vineRed: { hits: 2, half: 7.5, deep: 13, vine: true, gem: 'red' },
  vinePearl: { hits: 2, half: 7.5, deep: 13, vine: true, gem: 'pearl' },
  // Hindernisse auf der Straße
  crate: { secs: 0.3, hits: 1, half: 7, deep: 11 },
  concrete: { secs: 1, hits: 3, half: 13, deep: 9 },
  barrel: { secs: 0.1, hits: 1, half: 5, deep: 8 },
  wreck: { secs: 1.3, hits: 3, half: 11, deep: 38 },
  across: { secs: 1.1, hits: 3, half: 20, deep: 18 },
} satisfies Record<string, Shape>;
export const shapeOf = (kind: BlockKind): Shape => BLOCKS[kind];
export type BlockKind = keyof typeof BLOCKS;
