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
  upMax: 8, // mehr passen auf keine Waffe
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

// dmg: Schaden pro Treffer, every: Sekunden zwischen zwei Angriffen, reach: Reichweite als Anteil der Straße,
// focus: Anteil, der auf ein einzelnes Ziel geht (0 = zielt selbst und meidet den Kristallzombie).
// starter: gehört fest zu einer Figur. special: das dritte Power-up neben Schaden und Tempo.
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
    ...DRONE,
    special: { name: 'Bossjäger', effect: `${percent(DRONE.hunter)} mehr Schaden an Bossen` },
    perks: [{ id: 'swarm', name: 'Schwarm', effect: 'Eine zweite Drohne' }, { id: 'collect', name: 'Sammler', effect: 'Holt auch rote Kristalle' }],
  },
};
