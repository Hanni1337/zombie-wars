// Die Zombies: was sie in Welle 1 aushalten, wie sie laufen und was sie an Punkten bringen.
export const ZOMBIES = {
  walkerHp: 10,
  walkerSpeed: 25,
  runnerHp: 10,
  runnerSpeed: 62,
  // ---- Elite: groß, zäh und langsam. Nur sie haben Blutphiolen ----
  eliteHp: 14, // hält so viel aus wie so viele normale Zombies dieser Welle
  eliteSpeed: 17,
  eliteFrom: 2, // ab dieser Welle kommt einer ...
  eliteEvery: 2, // ... und alle so viele Wellen einer mehr ...
  eliteMost: 6, // ... bis zu so vielen
  // ---- Schatzzombie: kommt nur mit blauen Perlen, siehe shelter.ts ----
  treasureHp: 9,
  treasureSpeed: 30,
  carrierHp: 3, // so viele normale Zombies hält ein Träger aus ...
  carrierExtra: 20, // ... plus dieser feste Zuschlag
  dodge: 60, // auf den letzten Pixeln vor dir laufen Zombies nur noch geradeaus
  pull: 0.2, // wie stark die Horde in deine Richtung zieht
  bite: { walker: 35, runner: 30, carrier: 35, elite: 45, treasure: 35, crystal: 0, boss: 50 }, // so viel Leben kostet ein Biss
  points: { walker: 10, runner: 30, carrier: 50, elite: 100, treasure: 100, crystal: 200, boss: 500 },

  // ---- Kristallzombie: steht still am Straßenrand und gibt grüne Edelsteine, solange man auf ihn hält ----
  crystalEvery: 2, // kommt in jeder zweiten Welle ...
  crystalAt: 2.5, // ... so viele Sekunden nach ihrem Beginn, damit die Horde schon da ist
  crystalStay: 12, // so lange bleibt er stehen, dann verschwindet er im Nebel
  crystalSpot: 0.88, // Standort zwischen Nebel (0) und Figur (1), so tief, dass auch die Axt ihn erreicht
  crystalHp: 65, // hält so viel aus wie so viele normale Zombies dieser Welle ...
  crystalFire: 6.5, // ... aber mindestens so viele Sekunden Dauerfeuer, auch gegen starke Waffen
  crystalGreen: [1, 1, 1, 3], // grüne Edelsteine für jedes verlorene Viertel seines Lebens
  crystalGreenGrow: 0.5, // Zuschlag bei jedem weiteren Kristallzombie der Runde
};
