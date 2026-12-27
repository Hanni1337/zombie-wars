// Alle Stellschrauben fürs Balancing an einem Ort.
export const WORLD_W = 190; // Breite der Spielwelt in Pixeln
export const ROAD_L = 20; // linker Rand der Fahrbahn
export const ROAD_R = 170; // rechter Rand der Fahrbahn
export const SKY = 0.115; // Anteil der Bildschirmhöhe, ab dem die Straße beginnt
export const FOOT = 0.9; // Anteil der Bildschirmhöhe, auf dem die Figur steht
export const TUNE = {
    hearts: 3,
    maxHearts: 5,
    invuln: 1.6, // Sekunden unverwundbar nach einem Treffer
    playerSpeed: 200, // Höchsttempo der Figur in Pixeln pro Sekunde
    playerEase: 13, // wie weich sie anläuft und abbremst, kleiner ist weicher
    drag: 0.8, // Weg der Figur pro Weg des Fingers
    lead: 36, // so weit darf der Finger der Figur höchstens vorauseilen
    dodge: 60, // auf den letzten Pixeln vor dir laufen Zombies nur noch geradeaus
    body: 3, // halbe Breite der Figur bei Treffern
    pull: 0.2, // wie stark die Horde in deine Richtung zieht
    bossFlow: 0.3, // Zustrom während eines Bosskampfs
    fireInterval: 0.1, // Sekunden zwischen zwei Schüssen
    bulletSpeed: 430,
    scroll: 26, // Tempo der Straße
    gateSpeed: 46,
    firstDrop: 35, // Abschüsse, bis der erste Träger mit einem Power-up kommt
    dropStep: 55, // danach so viele ...
    dropStepGrow: 45, // ... plus so viele mehr pro Träger
    carrierHp: 3, // so viele normale Zombies hält ein Träger aus ...
    carrierExtra: 20, // ... plus dieser feste Zuschlag
    grab: 13, // so nah muss die Figur an ein Power-up heran
    magnet: 26, // ab hier rutscht es ihr von selbst entgegen
    bossEvery: 3, // jede wievielte Welle endet mit einem Boss
    bossHp: 800,
    bossHpWall: 100, // so viel mal mehr hält der zweite Boss aus
    bossHpGrow: 9, // danach Faktor von Boss zu Boss
    bossSpeed: 13,
    bossRush: 4, // wird bei jedem Durchlauf schneller, aber höchstens so viel mal wie zu Beginn
    pack: 20, // Größe eines Schubs zu Beginn und Zuwachs pro Welle
    packGrow: 3,
    packMax: 50,
    flow: 15, // Zombies pro Sekunde zu Beginn und Zuwachs pro Welle
    flowGrow: 2.2,
    flowMax: 44,
    crowd: 220, // mehr sind nie gleichzeitig unterwegs, damit es flüssig bleibt
    waveSize: 110,
    waveSizeGrow: 35,
    // ---- Härtekurve: sanft bis zum ersten Boss, dann die Wand. Weiter kommt man mit dem Unterschlupf. ----
    damage: 10, // Schaden pro Schuss ohne Upgrades
    walkerHp: 10,
    walkerSpeed: 25,
    runnerHp: 10,
    runnerSpeed: 62,
    // Was ein Zombie je Welle aushält. Nach Welle 3 kommt der erste Boss, dann die Wand:
    // Die erste Runde soll in Welle 4 bis 6 enden, weiter geht es erst mit dem Unterschlupf.
    hpSteps: [1, 1.2, 2.2, 16, 90, 400],
    hpGrow: 2.3, // danach Faktor pro Welle
    damageStep: 0.5, // Kaliber: Zuschlag pro Stufe, gilt für die Runde
    blastDamage: 0.2, // Splitter: Anteil des Schadens, den die Nachbarn abbekommen
    perkDamage: 0.4, // Schweres Kaliber: Zuschlag pro Stufe, dauerhaft, jede baut auf der vorigen auf
    perkRate: 0.1, // Abzugsfinger: Zuschlag pro Stufe, dauerhaft
    speedGrow: 0.035, // Zuschlag pro Welle
    // ---- Kristalle ----
    gemRed: { walker: 0.6, runner: 0.8, carrier: 1 }, // Chance auf einen roten Kristall
    gemGreen: { walker: 0.012, runner: 0.035, carrier: 0.25 }, // Chance auf einen grünen
    bossRed: 24, // so viele rote lässt ein Boss fallen, plus ...
    bossRedGrow: 8, // ... so viele mehr pro weiterem Boss
    bossGreen: 10, // so viele grüne: Nach dem ersten Boss reicht es für die erste Verbesserung
    bossGreenGrow: 2,
    greenLoss: 0.5, // so viel der ungesicherten grünen geht beim Scheitern verloren, ein Boss sichert sie
    gemPull: 25, // so nah muss die Figur vorbeilaufen, damit ein Kristall zu ihr fliegt
    gemMax: 170, // liegen mehr herum, werden neue auf die letzten draufgelegt
    shopDelay: 2, // Sekunden vom Tod des Bosses bis zum Laden
    shopOffers: 4, // jedes Angebot gibt es pro Besuch einmal
    bossGate: false, // true: nach dem Laden kommen zusätzlich noch drei Gratis-Tore
    priceGrow: 0.8, // Aufschlag pro Stufe, die man schon hat
    // ---- Kristallzombie: steht still am Straßenrand und gibt grüne Kristalle, solange man auf ihn hält ----
    crystalEvery: 2, // kommt in jeder zweiten Welle ...
    crystalAt: 2.5, // ... so viele Sekunden nach ihrem Beginn, damit die Horde schon da ist
    crystalStay: 12, // so lange bleibt er stehen, dann verschwindet er im Nebel
    crystalSpot: 0.88, // Standort zwischen Nebel (0) und Figur (1), so tief, dass auch die Axt ihn erreicht
    crystalHp: 65, // hält so viel aus wie so viele normale Zombies dieser Welle ...
    crystalFire: 6.5, // ... aber mindestens so viele Sekunden Dauerfeuer, auch gegen starke Waffen
    crystalGreen: [2, 2, 3, 6], // grüne Kristalle für jedes verlorene Viertel seines Lebens
    crystalGreenGrow: 0.5, // Zuschlag bei jedem weiteren Kristallzombie der Runde
    // ---- Erfahrung: Jeder rote Kristall zählt einmal zum Ausgeben und einmal fürs Level ----
    xpBase: 20, // so viel kostet der erste Aufstieg ...
    xpStep: 8, // ... und jeder weitere so viel mehr
    weaponLevels: [6, 9, 18], // hier gibt es eine neue Waffe statt eines Power-ups
    upDamage: 0.3, // Power-up Schaden, je Stufe
    upRate: 0.15, // Power-up Tempo, je Stufe
    upsForPerk: 4, // so viele Power-ups auf einer Waffe schalten ihren Perk frei
    upMax: 8, // mehr passen auf keine Waffe
    points: { walker: 10, runner: 30, carrier: 50, crystal: 200, boss: 500 },
};
// Laden und Kisten. Schnellfeuer und Kaliber gelten für alle Waffen, der Rest für die Startwaffe.
// with: abweichende Wirkung bei einer anderen Startwaffe als der Maschinenpistole.
export const UPGRADES = [
    { id: 'rate', name: 'Schnellfeuer', effect: '+18 % Tempo', price: 90, max: 6 },
    { id: 'damage', name: 'Kaliber', effect: '+50 % Schaden', price: 130, max: Infinity },
    { id: 'multi', name: 'Doppellauf', effect: '+1 Schuss', price: 170, max: 4, with: { axe: '+20 % Reichweite', shotgun: '+3 Kugeln' } },
    { id: 'spread', name: 'Streuung', effect: '+2 schräg', price: 130, max: 2, with: { axe: '20 % breiterer Hieb' } },
    { id: 'pierce', name: 'Durchschlag', effect: '+1 Zombie', price: 110, max: 3, with: { axe: 'Stößt Zombies weiter zurück' } },
    { id: 'blast', name: 'Splitter', effect: 'Explodiert', price: 130, max: 3 },
    { id: 'heal', name: 'Verband', effect: '+1 Herz', price: 90, max: Infinity },
    { id: 'bounty', name: 'Kopfgeld', effect: '+250 Punkte', max: Infinity },
];
// Dauerhaft, bezahlt mit grünen Kristallen im Unterschlupf. costs: Preis je Stufe.
export const PERKS = [
    { id: 'heart', name: 'Dickes Fell', effect: '+1 Herz zum Start', costs: [12, 40] },
    { id: 'rate', name: 'Abzugsfinger', effect: '+10 % Schusstempo', costs: [8, 14, 24, 38, 56, 80, 110] },
    { id: 'damage', name: 'Schweres Kaliber', effect: '+40 % Schaden', costs: [8, 12, 18, 27, 40, 58, 82, 112, 150, 200] },
    { id: 'magnet', name: 'Magnet', effect: 'Größerer Sammelradius', costs: [6, 12, 22, 36] },
    { id: 'luck', name: 'Spürnase', effect: '+20 % grüne Kristalle', costs: [10, 20, 35, 55] },
    { id: 'haggle', name: 'Feilscher', effect: 'Laden 8 % billiger', costs: [10, 24, 45] },
];
export const BOSS_NAMES = ['Der Schlachter', 'Der Totengräber', 'Der Heizer'];

// Drei Figuren, vor jeder Runde wählbar.
export const CHARACTERS = [
    { id: 'guard', name: 'Der Wachmann', weapon: 'smg', hearts: 0, text: 'Trifft auf jede Entfernung' },
    { id: 'berserker', name: 'Der Berserker', weapon: 'axe', hearts: 1, text: 'Mäht alles nieder, was nah ist' },
    { id: 'drifter', name: 'Der Streuner', weapon: 'shotgun', hearts: 0, text: 'Kurze Reichweite, nah verheerend' },
];
// dmg: Schaden pro Treffer, every: Sekunden zwischen zwei Angriffen, reach: Reichweite als Anteil der Straße,
// focus: Anteil, der auf ein einzelnes Ziel geht (0 = zielt selbst und meidet den Kristallzombie).
// starter: gehört fest zu einer Figur. special: das dritte Power-up neben Schaden und Tempo.
export const WEAPONS = {
    smg: {
        name: 'Maschinenpistole', text: 'Dauerfeuer', starter: true, dmg: TUNE.damage, every: TUNE.fireInterval, reach: 1, focus: 1,
        special: { name: 'Durchschlag', effect: 'Trifft 1 Zombie mehr' },
        perks: [{ id: 'twin', name: 'Zwillingslauf', effect: 'Doppelt so viele Kugeln' }, { id: 'burst', name: 'Sprengmunition', effect: 'Kugeln explodieren beim Aufprall' }],
    },
    axe: {
        name: 'Axt', text: 'Trifft alles vor dir', starter: true, dmg: 34, every: 0.45, reach: 0.15, focus: 1,
        half: 35, bossPush: 5, // halbe Breite des Hiebs, so weit stößt jeder Hieb einen Boss zurück
        special: { name: 'Weiter Hieb', effect: '20 % breiter' },
        perks: [{ id: 'whirl', name: 'Wirbelwind', effect: 'Jeder 4. Hieb rundum, doppelt so weit' }, { id: 'rage', name: 'Blutrausch', effect: '10 Kills geben 3 Sekunden doppeltes Tempo' }],
    },
    shotgun: {
        name: 'Schrotflinte', text: 'Kugelhagel auf kurze Distanz', starter: true, dmg: 22, every: 0.55, reach: 0.4, focus: 6,
        pellets: 7, cone: 30, far: 0.5, pierce: 1, // Kugeln, Winkel in Grad, Anteil des Schadens am Ende der Reichweite, Zombies dahinter
        special: { name: 'Mehr Schrot', effect: '+2 Kugeln' },
        perks: [{ id: 'dragon', name: 'Drachenatem', effect: 'Setzt Zombies in Brand' }, { id: 'recoil', name: 'Rückstoß', effect: 'Wirft nahe Zombies in die Horde zurück' }],
    },
    flame: {
        name: 'Flammenwerfer', text: 'Kurzer Kegel, Zombies brennen weiter', starter: false, dmg: 3, every: 0.1, reach: 0.32, focus: 1.5,
        wide: 0.26, burn: 2, heat: 5, wildReach: 24, // Breite je Entfernung, Sekunden Nachbrennen, Brandschaden je Sekunde (mal dmg)
        special: { name: 'Zähes Feuer', effect: 'Brennt 1 Sekunde länger' },
        perks: [{ id: 'wild', name: 'Lauffeuer', effect: 'Brennende stecken beim Sterben andere an' }, { id: 'carpet', name: 'Feuerteppich', effect: 'Lässt die Straße brennen' }],
    },
    tesla: {
        name: 'Teslaspule', text: 'Blitz springt über 3 Zombies', starter: false, dmg: 30, every: 0.9, reach: 0.7, focus: 0,
        chain: 3, jump: 48,
        special: { name: 'Mehr Spannung', effect: 'Springt 1 Zombie weiter' },
        perks: [{ id: 'stun', name: 'Lähmung', effect: 'Getroffene erstarren kurz' }, { id: 'overload', name: 'Überladung', effect: 'Der letzte Zombie explodiert' }],
    },
    grenade: {
        name: 'Granatwerfer', text: 'Große Explosion weit vorn', starter: false, dmg: 45, every: 2.2, reach: 1, focus: 0,
        blast: 28, air: 0.7, // Radius, Flugzeit
        special: { name: 'Mehr Sprengstoff', effect: 'Explosion 20 % größer' },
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
        special: { name: 'Bossjäger', effect: '20 % mehr Schaden an Bossen' },
        perks: [{ id: 'swarm', name: 'Schwarm', effect: 'Eine zweite Drohne' }, { id: 'collect', name: 'Sammler', effect: 'Holt auch rote Kristalle' }],
    },
};
