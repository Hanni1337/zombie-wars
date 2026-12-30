// Alle Waffen mit ihren Perks, dazu Erfahrung und Level, über die man sie ausbaut.
import { percent } from './text.ts';

export const SHOTS = {
  bulletSpeed: 430,
  blastDamage: 0.2, // Splitter: Anteil des Schadens, den die Nachbarn abbekommen
};

// Erfahrung: Jeder rote Kristall zählt einmal zum Ausgeben und einmal fürs Level.
export const LEVELS = {
  xpBase: 20, // so viel kostet der erste Aufstieg ...
  xpStep: 8, // ... und jeder weitere so viel mehr
  weaponLevels: [6, 9, 18], // hier gibt es eine neue Waffe statt eines Power-ups
  upDamage: 0.3, // Power-up Schaden, je Stufe
  upRate: 0.15, // Power-up Tempo, je Stufe
  upsForPerk: 4, // so viele Power-ups auf einer Waffe schalten ihren Perk frei
  might: 0.1, // so viel stärker werden Auren und Fähigkeiten mit jedem Level
  upMax: 8, // mehr passen auf keine Waffe ...
  upMaxEvolved: 14, // ... außer auf eine Superwaffe, die beide mitbringt
};

// Diese Werte kommen auch in den Beschreibungen vor. Die Texte unten rechnen damit, so passen beide immer zusammen.
const AXE = {
  wider: 0.2, // Weiter Hieb und Streuung: Zuschlag auf die Breite pro Stufe
  longer: 0.2, // Doppellauf: Zuschlag auf die Reichweite pro Stufe
  whirlEvery: 4, // Wirbelwind: jeder wievielte Hieb
  rageKills: 10, // Blutrausch: so viele Kills lösen ihn aus ...
  rageTime: 3, // ... für so viele Sekunden
};
const SHOTGUN = {
  more: 2, // Mehr Schrot: zusätzliche Kugeln pro Stufe
  multi: 3, // Doppellauf: zusätzliche Kugeln pro Stufe
};
const TESLA = { chain: 3 }; // so viele Zombies trifft ein Blitz
const GRENADE = { bigger: 0.2 }; // Mehr Sprengstoff: Zuschlag auf den Radius pro Stufe
const DRONE = { hunter: 0.2 }; // Bossjäger: Zuschlag pro Stufe gegen Bosse
const TURRET = { longer: 0.2 }; // Weitsicht: Zuschlag auf die Reichweite pro Stufe
const NAIL = { pin: 0.2, pinned: 0.6 }; // Festgenagelt: Chance pro Treffer und Sekunden, die der Zombie steht
const HOLY = { bigger: 0.15, burn: 2.5, light: 2, spread: 0.15, shards: 0.2, longer: 0.6 }; // Große Flaschen: Zuschlag pro Stufe. Sekunden, die eine Pfütze brennt, Heiliges Feuer: mal so lange.
// spread, shards, longer: was Streuung, Splitter und Durchschlag aus dem Laden bei ihr bewirken
const SAW = { wider: 0.12, full: 0.35, toll: 0.4 }; // Längeres Blatt: Zuschlag pro Stufe, Vollgas: größerer Kreis, Blutzoll: Leben pro Kill
const SNIPER = { hunter: 0.25 }; // Panzerbrecher: Zuschlag pro Stufe gegen Bosse und Elite
const ACID = { bigger: 0.2, slow: 0.45, melt: 0.35 }; // Mehr Säure: Zuschlag pro Stufe, Tempo in der Säure, Zersetzung: so viel mehr Schaden
const CROWS = { birds: 3 }; // Krähen im Schwarm

// dmg: Schaden pro Treffer, every: Sekunden zwischen zwei Angriffen, reach: Reichweite als Anteil der Straße,
// focus: Anteil, der auf ein einzelnes Ziel geht (0 = zielt selbst und meidet den Kristallzombie).
// starter: gehört fest zu einer Figur. special: das dritte Power-up neben Schaden und Tempo.
// lock: erst ab dieser Stufe von "Neue Waffen" im Unterschlupf. machine: profitiert von der Mechanikerin.
export const WEAPONS = {
  smg: {
    name: 'Maschinenpistole', text: 'Dauerfeuer', starter: true, dmg: 10, every: 0.1, reach: 1, focus: 1,
    special: { name: 'Durchschlag', effect: 'Trifft 1 Zombie mehr' },
    perks: [{ id: 'twin', name: 'Zwillingslauf', effect: 'Doppelt so viele Kugeln' }, { id: 'burst', name: 'Sprengmunition', effect: 'Kugeln explodieren beim Aufprall' }],
  },
  axe: {
    name: 'Axt', text: 'Trifft alles vor dir', starter: true, dmg: 34, every: 0.45, reach: 0.15, focus: 1,
    half: 35, bossPush: 5, // halbe Breite des Hiebs, so weit stößt jeder Hieb einen Boss zurück
    ...AXE,
    special: { name: 'Weiter Hieb', effect: `${percent(AXE.wider)} breiter` },
    perks: [{ id: 'whirl', name: 'Wirbelwind', effect: `Jeder ${AXE.whirlEvery}. Hieb rundum, doppelt so weit` }, { id: 'rage', name: 'Blutrausch', effect: `${AXE.rageKills} Kills geben ${AXE.rageTime} Sekunden doppeltes Tempo` }],
  },
  shotgun: {
    name: 'Schrotflinte', text: 'Kugelhagel auf kurze Distanz', starter: true, dmg: 22, every: 0.55, reach: 0.4, focus: 6,
    pellets: 7, cone: 30, far: 0.5, pierce: 1, // Kugeln, Winkel in Grad, Anteil des Schadens am Ende der Reichweite, Zombies dahinter
    ...SHOTGUN,
    special: { name: 'Mehr Schrot', effect: `+${SHOTGUN.more} Kugeln` },
    perks: [{ id: 'dragon', name: 'Drachenatem', effect: 'Setzt Zombies in Brand' }, { id: 'recoil', name: 'Rückstoß', effect: 'Wirft nahe Zombies in die Horde zurück' }],
  },
  flame: {
    name: 'Flammenwerfer', text: 'Kurzer Kegel, Zombies brennen weiter', starter: false, dmg: 3, every: 0.1, reach: 0.32, focus: 1.5,
    wide: 0.26, burn: 2, heat: 5, wildReach: 24, // Breite je Entfernung, Sekunden Nachbrennen, Brandschaden je Sekunde (mal dmg)
    special: { name: 'Zähes Feuer', effect: 'Brennt 1 Sekunde länger' },
    perks: [{ id: 'wild', name: 'Lauffeuer', effect: 'Brennende stecken beim Sterben andere an' }, { id: 'carpet', name: 'Feuerteppich', effect: 'Lässt die Straße brennen' }],
  },
  tesla: {
    name: 'Teslaspule', text: `Blitz springt über ${TESLA.chain} Zombies`, starter: false, dmg: 30, every: 0.9, reach: 0.7, focus: 0,
    ...TESLA, jump: 48,
    special: { name: 'Mehr Spannung', effect: 'Springt 1 Zombie weiter' },
    perks: [{ id: 'stun', name: 'Lähmung', effect: 'Getroffene erstarren kurz' }, { id: 'overload', name: 'Überladung', effect: 'Der letzte Zombie explodiert' }],
  },
  grenade: {
    name: 'Granatwerfer', text: 'Große Explosion weit vorn', starter: false, dmg: 45, every: 2.2, reach: 1, focus: 0,
    blast: 28, air: 0.7, ...GRENADE, // Radius, Flugzeit
    special: { name: 'Mehr Sprengstoff', effect: `Explosion ${percent(GRENADE.bigger)} größer` },
    perks: [{ id: 'cluster', name: 'Streubombe', effect: 'Zerfällt in 3 kleine Granaten' }, { id: 'wave', name: 'Druckwelle', effect: 'Wirft Überlebende zurück' }],
  },
  saw: {
    name: 'Sägeblatt', text: 'Prallt zwischen den Straßenrändern ab', starter: false, dmg: 24, every: 2.4, reach: 1, focus: 0,
    bounces: 2, speed: 170,
    special: { name: 'Abpraller', effect: '1 Abpraller mehr' },
    perks: [{ id: 'twin', name: 'Zwilling', effect: 'Wirft zwei Blätter' }, { id: 'back', name: 'Rückkehr', effect: 'Kommt zurück und trifft noch einmal' }],
  },
  drone: {
    name: 'Drohne', text: 'Zielt selbst auf den stärksten Zombie', starter: false, dmg: 18, every: 0.4, reach: 0.75, focus: 0,
    machine: true,
    ...DRONE,
    special: { name: 'Bossjäger', effect: `${percent(DRONE.hunter)} mehr Schaden an Bossen` },
    perks: [{ id: 'swarm', name: 'Schwarm', effect: 'Eine zweite Drohne' }, { id: 'collect', name: 'Sammler', effect: 'Holt auch rote Kristalle' }],
  },
  turret: {
    name: 'Geschützturm', text: 'Läuft mit und ballert auf den Nächsten', starter: false, dmg: 7, every: 0.16, reach: 0.6, focus: 0,
    machine: true,
    ...TURRET,
    special: { name: 'Weitsicht', effect: `${percent(TURRET.longer)} mehr Reichweite` },
    perks: [{ id: 'twin', name: 'Zwillingsgeschütz', effect: 'Ein zweiter Turm auf der anderen Seite' }, { id: 'flak', name: 'Flak', effect: 'Kugeln explodieren beim Aufprall' }],
  },
  nail: {
    name: 'Nagelpistole', text: 'Schnelle Nägel', starter: true, dmg: 10, every: 0.1, reach: 1, focus: 1,
    ...NAIL,
    special: { name: 'Lange Nägel', effect: 'Trifft 1 Zombie mehr' },
    perks: [{ id: 'fan', name: 'Nagelfächer', effect: 'Schießt drei Nägel auf einmal' }, { id: 'pin', name: 'Festgenagelt', effect: 'Getroffene bleiben manchmal stehen' }],
  },
  holy: {
    name: 'Weihwasser', text: 'Flaschen, die brennende Pfützen hinterlassen', starter: true, dmg: 30, every: 0.45, reach: 0.62, focus: 1.3,
    splash: 19, air: 0.3, after: 0.6, ...HOLY, // Radius, Flugzeit, Schaden der Pfütze je Sekunde (mal dmg)
    special: { name: 'Große Flaschen', effect: `${percent(HOLY.bigger)} größere Pfützen` },
    perks: [{ id: 'twin', name: 'Doppelwurf', effect: 'Wirft zwei Flaschen auf einmal' }, { id: 'light', name: 'Heiliges Feuer', effect: `Pfützen brennen ${HOLY.light}-mal so lange` }],
  },
  chainsaw: {
    name: 'Kettensäge', text: 'Zerlegt alles direkt um dich', starter: false, lock: 1, dmg: 11, every: 0.1, reach: 0.13, focus: 0,
    ...SAW,
    special: { name: 'Längeres Blatt', effect: `${percent(SAW.wider)} größerer Kreis` },
    perks: [{ id: 'toll', name: 'Blutzoll', effect: 'Jeder Kill der Säge heilt dich' }, { id: 'full', name: 'Vollgas', effect: `${percent(SAW.full)} größerer Kreis` }],
  },
  sniper: {
    name: 'Scharfschützengewehr', text: 'Durchschlägt eine ganze Reihe', starter: false, lock: 2, dmg: 110, every: 1.7, reach: 1, focus: 0,
    ...SNIPER,
    special: { name: 'Panzerbrecher', effect: `${percent(SNIPER.hunter)} mehr Schaden an Bossen und Elite` },
    perks: [{ id: 'double', name: 'Doppelschuss', effect: 'Feuert auf zwei Reihen' }, { id: 'frag', name: 'Sprenggeschoss', effect: 'Das Ziel explodiert' }],
  },
  acid: {
    name: 'Säurespritze', text: 'Ätzende Pfütze weit vorn', starter: false, lock: 3, dmg: 34, every: 3, reach: 1, focus: 0,
    wide: 46, lasts: 4.5, air: 0.6, ...ACID, // Breite der Pfütze, Sekunden, Flugzeit. dmg ist Schaden je Sekunde.
    special: { name: 'Mehr Säure', effect: `${percent(ACID.bigger)} größere Pfütze` },
    perks: [{ id: 'twin', name: 'Doppelstrahl', effect: 'Spritzt zwei Pfützen' }, { id: 'melt', name: 'Zersetzung', effect: `Zombies in der Säure nehmen ${percent(ACID.melt)} mehr Schaden` }],
  },
  flare: {
    name: 'Leuchtpistole', text: 'Die Fackel lockt Zombies an', starter: false, lock: 4, dmg: 26, every: 8, reach: 1, focus: 0,
    lure: 62, lasts: 4, air: 0.5, bang: 5, // Umkreis, Sekunden, Flugzeit, Magnesium: Schaden der Explosion (mal dmg). dmg ist Schaden je Sekunde an der Fackel.
    special: { name: 'Lange Brenndauer', effect: 'Brennt 1 Sekunde länger' },
    perks: [{ id: 'bang', name: 'Magnesium', effect: 'Die Fackel explodiert am Ende' }, { id: 'twin', name: 'Zweite Fackel', effect: 'Schießt zwei Fackeln' }],
  },
  crows: {
    name: 'Krähenschwarm', text: 'Kreist um dich und stößt auf Zombies herab', starter: false, lock: 5, dmg: 30, every: 1, reach: 0.6, focus: 0,
    ...CROWS,
    special: { name: 'Mehr Krähen', effect: 'Eine Krähe mehr' },
    perks: [{ id: 'eyes', name: 'Augen aushacken', effect: 'Getroffene bleiben kurz stehen' }, { id: 'murder', name: 'Riesenschwarm', effect: 'Doppelt so viele Krähen' }],
  },

  // ---- Superwaffen: Was sie tun, steht in evolutions.ts. Tempo und Reichweite sind die der ersten Waffe. ----
  storm: { name: 'Gewitterfront', text: 'Kugelhagel, aus dem Blitze springen', starter: false, evolved: true, dmg: 10, every: 0.1, reach: 1, focus: 2, special: { name: 'Durchschlag', effect: 'Trifft 1 Zombie mehr' }, perks: [] },
  ironguard: { name: 'Eiserne Garde', text: 'Nagelfächer und Geschütz im Dauerfeuer', starter: false, evolved: true, machine: true, dmg: 12, every: 0.1, reach: 1, focus: 1.6, special: { name: 'Lange Nägel', effect: 'Trifft 1 Zombie mehr' }, perks: [] },
  hellmouth: { name: 'Höllenschlund', text: 'Brennender Schrot aus einer Wand aus Feuer', starter: false, evolved: true, dmg: 21, every: 0.5, reach: 0.4, focus: 6, special: { name: 'Mehr Schrot', effect: `+${SHOTGUN.more} Kugeln` }, perks: [] },
  judgement: { name: 'Jüngstes Gericht', text: 'Weihwasser und heilige Granaten', starter: false, evolved: true, dmg: 35, every: 0.42, reach: 0.62, focus: 2, special: { name: 'Große Flaschen', effect: `${percent(HOLY.bigger)} größere Pfützen` }, perks: [] },
  bloodmill: { name: 'Blutmühle', text: 'Wirbelt bei jedem Hieb und schleudert Sägeblätter', starter: false, evolved: true, dmg: 24, every: 0.42, reach: 0.15, focus: 1, special: { name: 'Weiter Hieb', effect: `${percent(AXE.wider)} breiter` }, perks: [] },
};

// Was alle Waffen gemeinsam haben, für Code, der jede gleich behandelt
export interface Weapon {
  name: string;
  text: string;
  starter: boolean;
  lock?: number;
  machine?: boolean;
  evolved?: boolean;
  dmg: number;
  every: number;
  reach: number;
  focus: number;
  special: { name: string; effect: string };
  perks: { id: string; name: string; effect: string }[];
}
export const weapon = (id: keyof typeof WEAPONS): Weapon => WEAPONS[id];
