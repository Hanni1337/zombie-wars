// Maße der Spielwelt und wann sich die Straße teilt.
export const WORLD_W = 190; // Breite der Spielwelt in Pixeln
export const ROAD_L = 20; // linker Rand der Fahrbahn
export const ROAD_R = 170; // rechter Rand der Fahrbahn
export const SKY = 0.115; // Anteil der Bildschirmhöhe, ab dem die Straße beginnt
export const FOOT = 0.9; // Anteil der Bildschirmhöhe, auf dem die Figur steht
export const SCROLL = 26; // Tempo der Straße
export const RUSH = 3.5; // so viel mal schneller geht es weiter, wenn die Straße leer ist

// ---- Weg in die Stadt: Nach dem ersten Boss rennt die Figur auf sie zu ----
export const CITY = {
  run: 3.2, // Sekunden bis zur nächsten Welle
};

// ---- Kreuzungen in der Stadt ----
export const CROSSING = {
  first: 5, // die erste kommt vor dieser Welle, die meisten ersten Runden erleben sie also noch
  gapMin: 3, // danach alle 3 bis 5 Wellen, ausgewürfelt
  gapMax: 5,
  harder: 0.2, // so viel mehr Zombies kommen auf dem schwereren Weg, und so viel mehr halten sie aus ...
  harderGrow: 0.1, // ... plus dieser Zuschlag bei jeder weiteren Kreuzung
  angle: 35, // so stark knicken die beiden Wege ab, in Grad
  turn: 1.2, // Sekunden, in denen sich die Kamera in den neuen Weg dreht
  crystal: 5, // ein Kristallzombie darf höchstens noch so viele Sekunden bleiben, wenn sie auftaucht
  hold: 34, // so weit vor der Figur bleibt die Kreuzung stehen, bis die Straße frei ist
};
