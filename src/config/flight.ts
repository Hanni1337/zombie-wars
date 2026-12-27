// Die Flucht: Vor dir eine geschlossene Mauer, hinter dir die Horde.
export const FLIGHT = {
  first: 2, // vor dieser Welle kommt die erste
  every: [2, 3], // danach liegen so viele Wellen dazwischen, ausgewürfelt

  // ---- Länge: Die erste dauert rund 30 Sekunden, die längste rund 45 ----
  rows: 42, // Reihen der ersten Mauer ...
  rowsGrow: 7, // ... plus so viele bei jeder weiteren ...
  rowsMax: 72, // ... aber höchstens so viele
  rest: 5, // so viele Reihen bleibt es zwischendurch frei, zum Durchatmen
  restEvery: 20, // nach etwa so vielen Reihen Mauer kommt ein freier Abschnitt
  start: 84, // so nah vor der Mauer beginnt die Flucht
  walk: 38, // Tempo der Figur durch freigeschossene Gänge

  // ---- Steine: Ihr Leben richtet sich nach der Grabkraft der Waffen, siehe digPower ----
  tough: 1.25, // so viel mehr als auf der Straße halten sie hier aus
  keep: 0.94, // 1: bessere Waffen graben genauso lang wie am Anfang, kleiner: Aufrüsten macht spürbar schneller
  hardShare: 0.7, // Anteil harter Steine abseits des weichen Wegs
  greens: 3, // grüne Kristallsteine pro Mauer
  near: 14, // gegraben wird aus nächster Nähe, sonst wäre der Weg frei, bevor man ihn wählt
  far: 40,
  press: 0.07, // so lange muss man gegen einen Stein drücken, bis sich die Figur dreht

  // ---- Horde ----
  gap: 118, // weiter fällt sie nie zurück, damit man sie immer sieht
  chase: 18.2, // ihr Tempo ...
  hunger: 0.035, // ... plus so viel je Pixel Abstand: Weit weg holt sie auf, nah dran bleibt es zu schaffen
  chaseLevel: 0.12, // Zuschlag je Level der Figur ...
  chaseMax: 3, // ... höchstens so viel
  sprints: 2, // so oft rennt sie los, beim letzten Mal kurz vor dem Ausgang. Lange Mauern haben einen mehr.
  sprintLast: 0.84, // Anteil des Wegs, bei dem der letzte Sprint beginnt
  sprintTime: 2.8, // Sekunden
  sprintSpeed: 17, // so viel schneller ist sie dabei
  bite: 75, // so weit wirft sie ein Biss zurück
  barrel: 42, // ... und eine Explosion in ihrer Nähe

  // ---- Kamera und Finale ----
  middle: 0.54, // Anteil der Bildschirmhöhe, auf dem die Figur dabei steht
  pan: 1.1, // Sekunden für die Kamerafahrt
  loot: 36, // rote Kristalle, wenn hinter dir alles hochgeht
};
