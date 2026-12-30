// Der Unterschlupf: 23 Felder in sechs Kategorien, eine je Währung. Was hier steht, bleibt zwischen den Runden erhalten.
import { ABILITIES } from './abilities.ts';
import { COINS } from './coins.ts';
import type { Coin } from './coins.ts';
import { EVOLUTIONS, EXTRA_PERKS } from './evolutions.ts';
import { EPIC, LEGENDARY, ODDS } from './loot.ts';
import { CHARACTERS } from './player.ts';
import { percent } from './text.ts';
import { WEAPONS, weapon } from './weapons.ts';

export const COSTS = [5, 10, 20, 40, 100]; // Preise der fünf Stufen, wenn nichts anderes dasteht

// Was eine Stufe bewirkt. Listen haben einen Eintrag je Stufe, einzelne Zahlen gelten pro Stufe.
export const SHELTER = {
  machete: 0.12, // Buschmesser: so viel schneller schlägt es zu
  aura: [45, 36, 29, 23, 18, 14], // Heilige Aura: Sekunden, bis sie wieder schützt. Die Nonne ist immer eine Stufe weiter.
  auraNear: 70, // ... in diesem Umkreis stößt sie alle zurück ...
  auraPush: 260, // ... und zwar so kräftig
  revive: [0.2, 0.35, 0.5, 0.75, 1], // Wiederbelebung: Anteil des Lebens, mit dem man aufsteht
  reviveInvuln: 3, // Sekunden unverwundbar danach
  life: 0.05, // Mehr Leben
  regen: 0.002, // Regeneration: Anteil des Lebens pro Sekunde
  poisonNear: [30, 34, 38, 42, 48], // Giftaura: Umkreis ...
  poison: 0.3, // ... und Schaden je Sekunde, verglichen mit dem Grundschaden
  dmg: 0.05, // Mehr Schaden
  crit: 0.04, // Kritische Treffer: Chance ...
  critTimes: 3, // ... auf so vielfachen Schaden
  vamp: 0.03, // Vampirismus: Leben pro Kill
  boom: 0.05, // Explosive Leichen: Chance ...
  boomNear: 24, // ... Umkreis ...
  boomShare: 0.6, // ... und Schaden, verglichen mit dem Leben des Toten
  reroll: 2, // Neu würfeln: so oft pro Runde
  magnet: 0.35, // Magnet: Zuschlag auf den Sammelradius
  treasure: 0.08, // Schatzzombies: Chance pro Welle
  xp: 0.1, // Schneller lernen: Zuschlag auf die Erfahrung
  early: [[5, 9, 16], [5, 8, 15], [4, 8, 14], [4, 7, 13], [3, 6, 12]], // Früher bewaffnet: auf diesen Leveln gibt es eine Waffe
  choice: [0.3, 0.5, 0.65, 0.8, 1], // Viertes Power-up: Chance
};

export interface Step { label: string; sub?: string; icon?: string } // icon: Bild einer Waffe oder Figur
export interface Field { id: string; coin: Coin; name: string; text: string; costs: number[]; steps: Step[] }
export interface Category { coin: Coin; title: string; from: string; fields: Field[] }

const field = (coin: Coin, id: string, name: string, text: string, steps: Step[] | ((n: number) => string), costs = COSTS): Field =>
  ({ id, coin, name, text, costs, steps: typeof steps === 'function' ? costs.map((_, i) => ({ label: steps(i + 1) })) : steps });
const category = (coin: Coin, title: string, fields: Field[]): Category => ({ coin, title, from: COINS[coin].from, fields });
const sum = (share: number, what: string) => (n: number) => `+${percent(share * n)} ${what}`;
const locked = (Object.keys(WEAPONS) as (keyof typeof WEAPONS)[]).filter(id => weapon(id).lock).sort((a, b) => weapon(a).lock! - weapon(b).lock!);

export const SHELVES: Category[] = [
  category('gear', 'Waffen', [
    field('gear', 'weapons', 'Neue Waffen', 'Mehr Waffen zur Wahl', locked.map(id => ({ label: WEAPONS[id].name, sub: WEAPONS[id].text, icon: id }))),
    field('gear', 'perks', 'Neue Perks', 'Ein dritter Perk zur Wahl', EXTRA_PERKS.map(p => ({ label: p.name, sub: p.effect }))),
    field('gear', 'machete', 'Buschmesser', 'Schneller durch die Ranken', n => `${percent(SHELTER.machete * n)} schneller`),
    field('gear', 'evo', 'Evolutionen', 'Zwei Waffen mit Perk werden eine Superwaffe', EVOLUTIONS.map(e => ({ label: WEAPONS[e.id].name, sub: e.from.map(id => WEAPONS[id].name).join(' und '), icon: e.id }))),
  ]),
  category('cross', 'Überleben', [
    field('cross', 'aura', 'Heilige Aura', 'Fängt einen Biss ab und stößt Zombies weg', n => `Alle ${SHELTER.aura[n - 1]} Sekunden`),
    field('cross', 'revive', 'Wiederbelebung', 'Einmal pro Runde wieder aufstehen', n => `Mit ${percent(SHELTER.revive[n - 1]!)} Leben`),
    field('cross', 'life', 'Mehr Leben', `+${percent(SHELTER.life)} Leben pro Stufe`, sum(SHELTER.life, 'Leben')),
    field('cross', 'regen', 'Regeneration', 'Dein Leben füllt sich von selbst auf', n => `${percent(SHELTER.regen * 60 * n)} pro Minute`),
  ]),
  category('skull', 'Charaktere', [
    // Die Figuren kosten jedes Mal gleich viel mehr.
    field('skull', 'chars', 'Neue Figuren', 'Eine neue Figur pro Stufe', CHARACTERS.slice(1).map(c => ({ label: c.name, sub: `${WEAPONS[c.weapon].name}, ${ABILITIES[c.id]!.name}`, icon: c.id })), [5, 15, 25, 35]),
    field('skull', 'poison', 'Giftaura', 'Schädigt alle Zombies um dich herum', n => n === 1 ? 'Giftige Wolke um dich' : 'Größer und giftiger'),
    field('skull', 'special', 'Spezialfähigkeit', 'Lädt sich durch Kills auf', n => n === 1 ? 'Frei für alle Figuren' : 'Hält länger und trifft härter'),
  ]),
  category('blood', 'Schaden', [
    field('blood', 'dmg', 'Mehr Schaden', `+${percent(SHELTER.dmg)} Schaden pro Stufe`, sum(SHELTER.dmg, 'Schaden')),
    field('blood', 'crit', 'Kritische Treffer', 'Lassen Zombies zerplatzen', n => `${percent(SHELTER.crit * n)} Chance auf ${SHELTER.critTimes}-fachen Schaden`),
    field('blood', 'vamp', 'Vampirismus', 'Jeder Kill heilt dich ein wenig', n => `${Math.round(SHELTER.vamp * 100 * n)} Leben je 100 Kills`),
    field('blood', 'boom', 'Explosive Leichen', 'Sterbende reißen ihre Nachbarn mit', n => `${percent(SHELTER.boom * n)} Chance`),
  ]),
  category('pearl', 'Glück', [
    field('pearl', 'reroll', 'Neu würfeln', 'Tauscht Angebote aus, die nicht passen', n => `${SHELTER.reroll * n}-mal pro Runde`),
    field('pearl', 'magnet', 'Magnet', 'Zieht Kristalle von weiter weg an', n => `${percent(SHELTER.magnet * n)} weiter`),
    field('pearl', 'offer', 'Bessere Ware', 'Seltenere Ware nach dem Boss', COSTS.map((_, i) => ({ label: `Legendary ${ODDS[i + 1]![LEGENDARY]} %`, sub: `Epic ${ODDS[i + 1]![EPIC]} %, Rare ${ODDS[i + 1]![EPIC - 1]} %` }))),
    field('pearl', 'treasure', 'Schatzzombies', 'Selten, aber voller Kristalle', n => `${percent(SHELTER.treasure * n)} Chance pro Welle`),
  ]),
  category('green', 'Erfahrung', [
    field('green', 'xp', 'Schneller lernen', 'Mehr Erfahrung pro Kristall', sum(SHELTER.xp, 'Erfahrung')),
    field('green', 'start', 'Vorsprung', 'Die Runde beginnt auf höherem Level', n => `Start auf Level ${n + 1}`),
    field('green', 'early', 'Früher bewaffnet', 'Zusatzwaffen kommen früher', n => `Auf Level ${SHELTER.early[n - 1]!.join(', ')}`),
    field('green', 'choice', 'Viertes Power-up', 'Chance auf eine Wahl mehr beim Level-up', n => `${percent(SHELTER.choice[n - 1]!)} Chance`),
  ]),
];
export const FIELDS: Field[] = SHELVES.flatMap(s => s.fields);
