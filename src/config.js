// Alle Stellschrauben fürs Balancing an einem Ort.
export const WORLD_W = 190; // Breite der Spielwelt in Pixeln
export const ROAD_L = 20; // linker Rand der Fahrbahn
export const ROAD_R = 170; // rechter Rand der Fahrbahn
export const TUNE = {
    hearts: 3,
    maxHearts: 5,
    invuln: 1.6, // Sekunden unverwundbar nach einem Treffer
    playerSpeed: 520, // Pixel pro Sekunde, folgt dem Finger
    fireInterval: 0.27, // Sekunden zwischen zwei Schüssen
    bulletSpeed: 430,
    scroll: 26, // Tempo der Straße
    gateSpeed: 46,
    firstGate: 10, // Abschüsse bis zum ersten Tor
    gateStep: 12, // danach so viele ...
    gateStepGrow: 4, // ... plus so viele mehr pro Tor
    bossEvery: 3, // jede wievielte Welle endet mit einem Boss
    bossHp: 75,
    bossHpGrow: 1.95, // Faktor von Boss zu Boss
    bossSpeed: 10,
    pack: 1.5, // Gruppengröße zu Beginn und Zuwachs pro Welle
    packGrow: 0.4,
    pause: 0.7, // Pause zwischen Gruppen, pro Kopf und Schrumpfung je Welle
    pausePer: 0.38,
    pauseShrink: 0.93,
    waveSize: 9,
    waveSizeGrow: 3,
    walkerHp: 2,
    walkerSpeed: 27,
    runnerHp: 1,
    runnerSpeed: 74,
    hpGrow: 1.34, // Faktor pro Welle
    speedGrow: 0.035, // Zuschlag pro Welle
    points: { walker: 10, runner: 30, boss: 500 },
};
export const UPGRADES = [
    { id: 'rate', name: 'Schnellfeuer', effect: '+18 % Tempo', max: 6 },
    { id: 'damage', name: 'Kaliber', effect: '+1 Schaden', max: Infinity },
    { id: 'multi', name: 'Doppellauf', effect: '+1 Schuss', max: 4 },
    { id: 'spread', name: 'Streuung', effect: '+2 schräg', max: 2 },
    { id: 'pierce', name: 'Durchschlag', effect: '+1 Zombie', max: 3 },
    { id: 'blast', name: 'Splitter', effect: 'Explodiert', max: 3 },
    { id: 'heal', name: 'Verband', effect: '+1 Herz', max: Infinity },
    { id: 'bounty', name: 'Kopfgeld', effect: '+250 Punkte', max: Infinity },
];
export const BOSS_NAMES = ['Der Schlachter', 'Der Totengräber', 'Der Heizer'];
