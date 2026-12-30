// Wie viele Zombies kommen und wie viel sie von Welle zu Welle aushalten.
export const WAVES = {
  waveSize: 110,
  waveSizeGrow: 35,
  pack: 20, // Größe eines Schubs zu Beginn und Zuwachs pro Welle
  packGrow: 3,
  packMax: 50,
  flow: 15, // Zombies pro Sekunde zu Beginn und Zuwachs pro Welle
  flowGrow: 2.2,
  flowMax: 44,
  crowd: 220, // mehr sind nie gleichzeitig unterwegs, damit es flüssig bleibt

  // ---- Härtekurve: sanft bis zum ersten Boss, dann die Wand. Weiter kommt man mit dem Unterschlupf. ----
  // Was ein Zombie je Welle aushält. Nach Welle 3 kommt der erste Boss, dann die Wand:
  // Die erste Runde soll in Welle 4 bis 6 enden, weiter geht es erst mit dem Unterschlupf.
  hpSteps: [1, 1.2, 2.2, 20, 130, 600],
  hpGrow: 2.3, // danach Faktor pro Welle
  speedGrow: 0.035, // Zuschlag pro Welle
};
