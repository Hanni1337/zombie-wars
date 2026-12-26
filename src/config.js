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
    bossHpWall: 30, // so viel mal mehr hält der zweite Boss aus
    bossHpGrow: 9, // danach Faktor von Boss zu Boss
    bossSpeed: 13,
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
    hpSteps: [1, 1, 1.5, 6, 19, 60],
    hpGrow: 2.1, // danach Faktor pro Welle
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
    crystalSpot: 0.56, // Standort zwischen Nebel (0) und Figur (1)
    crystalHp: 65, // hält so viel aus wie so viele normale Zombies dieser Welle ...
    crystalFire: 6.5, // ... aber mindestens so viele Sekunden Dauerfeuer, auch gegen starke Waffen
    crystalGreen: [2, 2, 3, 6], // grüne Kristalle für jedes verlorene Viertel seines Lebens
    crystalGreenGrow: 0.5, // Zuschlag bei jedem weiteren Kristallzombie der Runde
    points: { walker: 10, runner: 30, carrier: 50, crystal: 200, boss: 500 },
};
export const UPGRADES = [
    { id: 'rate', name: 'Schnellfeuer', effect: '+18 % Tempo', price: 90, max: 6 },
    { id: 'damage', name: 'Kaliber', effect: '+50 % Schaden', price: 130, max: Infinity },
    { id: 'multi', name: 'Doppellauf', effect: '+1 Schuss', price: 170, max: 4 },
    { id: 'spread', name: 'Streuung', effect: '+2 schräg', price: 130, max: 2 },
    { id: 'pierce', name: 'Durchschlag', effect: '+1 Zombie', price: 110, max: 3 },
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
