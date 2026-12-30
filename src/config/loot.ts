// Alles, was auf der Straße liegt oder nach dem Boss verkauft wird: Kristalle, Kisten, Tore und Laden.
import { PLAYER } from './player.ts';
import { percent } from './text.ts';
import { WEAPONS } from './weapons.ts';

export const LOOT = {
  // ---- Kristalle ----
  gemRed: { walker: 0.6, runner: 0.8, carrier: 1, elite: 5 }, // so viele rote Kristalle, unter 1 ist es die Chance auf einen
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
  shopOffers: 4, // jedes Angebot gibt es pro Besuch einmal
  priceGrow: 0.8, // Aufschlag pro Stufe, die man schon hat
  bossGate: false, // true: nach dem Laden kommen zusätzlich noch drei Gratis-Tore
  gateSpeed: 46,

  // ---- Upgrades ----
  damageStep: 0.5, // Kaliber: Zuschlag pro Stufe, gilt für die Runde
  rateStep: 0.85, // Schnellfeuer: So viel der Wartezeit zwischen zwei Angriffen bleibt pro Stufe
  bounty: 250, // Kopfgeld: Punkte
};

export interface Upgrade {
  id: string;
  name: string;
  effect: string;
  price: number;
  max: number;
  with?: Record<string, string>; // abweichende Wirkung bei einer anderen Startwaffe als der Maschinenpistole
}

// Laden und Kisten. Schnellfeuer und Kaliber gelten für alle Waffen, der Rest für die Startwaffe.
export const UPGRADES: Upgrade[] = [
  { id: 'rate', name: 'Schnellfeuer', effect: `+${percent(1 / LOOT.rateStep - 1)} Tempo`, price: 90, max: 6 },
  { id: 'damage', name: 'Kaliber', effect: `+${percent(LOOT.damageStep)} Schaden`, price: 130, max: Infinity },
  { id: 'multi', name: 'Doppellauf', effect: '+1 Schuss', price: 170, max: 4, with: { axe: `+${percent(WEAPONS.axe.longer)} Reichweite`, shotgun: `+${WEAPONS.shotgun.multi} Kugeln`, holy: '+1 Flasche' } },
  { id: 'spread', name: 'Streuung', effect: '+2 schräg', price: 130, max: 2, with: { axe: `${percent(WEAPONS.axe.wider)} breiterer Hieb`, holy: `${percent(WEAPONS.holy.spread)} größere Pfützen` } },
  { id: 'pierce', name: 'Durchschlag', effect: '+1 Zombie', price: 110, max: 3, with: { axe: 'Stößt Zombies weiter zurück', holy: 'Pfützen brennen länger' } },
  { id: 'blast', name: 'Splitter', effect: 'Explodiert', price: 130, max: 3, with: { holy: `+${percent(WEAPONS.holy.shards)} Schaden der Flaschen` } },
  { id: 'heal', name: 'Verband', effect: `Heilt ${percent(PLAYER.bandage)}`, price: 90, max: Infinity },
  { id: 'bounty', name: 'Kopfgeld', effect: `+${LOOT.bounty} Punkte`, price: 0, max: Infinity },
];
