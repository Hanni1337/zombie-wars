// Alles, was auf der Straße liegt oder nach dem Boss verkauft wird: Kristalle, Kisten, Tore und Laden.
import { PLAYER } from './player.ts';
import { percent } from './text.ts';
import { WEAPONS } from './weapons.ts';

export const LOOT = {
  // ---- Kristalle ----
  gemRed: { walker: 0.6, runner: 0.8, carrier: 1, elite: 5, treasure: 35 }, // so viele rote Kristalle, unter 1 ist es die Chance auf einen
  gemPull: 25, // so nah muss die Figur vorbeilaufen, damit ein Kristall zu ihr fliegt
  gemMax: 170, // liegen mehr herum, werden neue auf die letzten draufgelegt

  // ---- Kisten mit Power-ups ----
  firstDrop: 35, // Abschüsse, bis der erste Träger mit einem Power-up kommt
  dropStep: 55, // danach so viele ...
  dropStepGrow: 45, // ... plus so viele mehr pro Träger
  grab: 13, // so nah muss die Figur an ein Power-up heran
  magnet: 26, // ab hier rutscht es ihr von selbst entgegen

  // ---- Laden und Tore ----
  shopDelay: 2, // Sekunden vom Tod des Bosses bis zum Laden
  shopOffers: 4, // jede Verbesserung gibt es pro Besuch höchstens einmal
  priceGrow: 0.8, // Aufschlag pro Stufe, die man schon hat
  bossGate: false, // true: nach dem Laden kommen zusätzlich noch drei Gratis-Tore
  gateSpeed: 46,
  bounty: 250, // Kopfgeld: Punkte
};

// ---- Seltenheiten: Je seltener, desto stärker und im selben Verhältnis teurer. Pro Kristall ist jede gleich viel wert. ----
export const RARITIES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'] as const;
export const [EPIC, LEGENDARY] = [3, 4];
// Chancen in Prozent, eine Zeile je Stufe von "Bessere Ware" im Unterschlupf
export const ODDS = [
  [70, 22, 7, 1, 0],
  [60, 26, 10, 3, 1],
  [50, 30, 14, 4, 2],
  [41, 32, 18, 6, 3],
  [33, 33, 22, 8, 4],
  [25, 33, 26, 11, 5],
];

// Epic und Legendary: Jeder so vielte Angriff der Startwaffe löst zusätzlich etwas aus.
// share: Schaden, verglichen mit dem, was die Waffe in derselben Zeit an einem Ziel anrichtet
export const PROCS = {
  bang: [{ every: 10, share: 0.5, r: 24 }, { every: 4, share: 0.7, r: 36 }],
  bolt: [{ every: 10, share: 0.35, chain: 4 }, { every: 4, share: 0.45, chain: 6 }],
};

export interface Ware {
  key: string; // eindeutig, aus id und Seltenheit
  id: string; // was sie verbessert
  rarity: number;
  icon: string;
  name: string;
  effect: string;
  price: number;
  max: number; // so oft kann man sie in einer Runde haben
  gain: number; // Zuschlag bei Schaden und Tempo
  with?: Partial<Record<string, string>>; // abweichende Wirkung bei einer anderen Startwaffe
}
const ware = (id: string, rarity: number, name: string, effect: string, price: number, more: Partial<Ware> = {}): Ware => ({ key: id + rarity, id, rarity, icon: id, name, effect, price, max: Infinity, gain: 0, ...more });
const hit = (every: number): Record<string, string> => ({ axe: `Jeder ${every}. Hieb`, holy: `Jeder ${every}. Wurf` });
const proc = (every: number, what: string) => ({ text: `Jeder ${every}. Schuss ${what}`, with: Object.fromEntries(Object.entries(hit(every)).map(([gun, who]) => [gun, `${who} ${what}`])) });
const [bangE, bangL, boltE, boltL] = [proc(PROCS.bang[0]!.every, 'explodiert'), proc(PROCS.bang[1]!.every, 'explodiert riesig'), proc(PROCS.bolt[0]!.every, 'wird zum Blitz'), proc(PROCS.bolt[1]!.every, 'wird zum Blitz')];

// Laden und Kisten. Schnellfeuer und Kaliber gelten für alle Waffen, der Rest für die Startwaffe.
// Was man nur ganz oder gar nicht haben kann, etwa einen Schuss mehr, hat eine feste Seltenheit.
export const WARES: Ware[] = [
  ...[0.3, 0.4, 0.5].map((gain, r) => ware('damage', r, 'Kaliber', `+${percent(gain)} Schaden`, [80, 105, 130][r]!, { gain })),
  ...[0.11, 0.14, 0.18].map((gain, r) => ware('rate', r, 'Schnellfeuer', `+${percent(gain)} Tempo`, [55, 75, 90][r]!, { gain })),
  ware('heal', 0, 'Verband', `Heilt ${percent(PLAYER.bandage)}`, 90),
  ware('pierce', 1, 'Durchschlag', 'Trifft 1 Zombie mehr', 110, { max: 3, with: { axe: 'Stößt Zombies weiter zurück', holy: 'Pfützen brennen länger' } }),
  ware('spread', 1, 'Streuung', '2 schräge Schüsse mehr', 130, { max: 2, with: { axe: `${percent(WEAPONS.axe.wider)} breiterer Hieb`, holy: `${percent(WEAPONS.holy.spread)} größere Pfützen` } }),
  ware('multi', 2, 'Doppellauf', '1 Schuss mehr', 170, { max: 4, with: { axe: `+${percent(WEAPONS.axe.longer)} Reichweite`, shotgun: `+${WEAPONS.shotgun.multi} Kugeln`, holy: '1 Flasche mehr' } }),
  ware('blast', 2, 'Splitter', 'Treffer verletzen Nachbarn', 130, { max: 3, with: { holy: `+${percent(WEAPONS.holy.shards)} Schaden der Flaschen` } }),
  ware('bang', EPIC, 'Sprengsatz', bangE.text, 170, { max: 1, with: bangE.with, icon: 'blast' }),
  ware('bolt', EPIC, 'Kettenblitz', boltE.text, 170, { max: 1, with: boltE.with }),
  ware('bang', LEGENDARY, 'Großer Knall', bangL.text, 260, { max: 2, with: bangL.with }),
  ware('bolt', LEGENDARY, 'Gewittersturm', boltL.text, 260, { max: 2, with: boltL.with }),
];
export const BOUNTY = ware('bounty', 0, 'Kopfgeld', `+${LOOT.bounty} Punkte`, 0);
export const wareOf = (key: string): Ware => WARES.find(w => w.key === key) ?? BOUNTY;
