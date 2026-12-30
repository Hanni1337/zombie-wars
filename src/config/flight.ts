// Die Flucht: Vor dir eine geschlossene Dornenhecke, hinter dir die Horde. Geschossen wird nicht, nur geschnitten.
// Waffen, Figur und Level spielen hier keine Rolle. Schwerer wird es allein mit der Nummer der Flucht.
export const FLIGHT = {
  first: [8, 10], // die erste eröffnet eine dieser Wellen, ausgewürfelt. Früher als in der zweiten Welle der Stadt kommt keine.
  every: [4, 6], // danach alle so viele Wellen

  wait: 12, // so viele Sekunden wartet sie höchstens auf die letzten Zombies der Welle davor

  // ---- Länge: Die erste dauert rund 30 Sekunden, die längste rund 45 ----
  rows: 39, // Reihen der ersten Hecke ...
  rowsGrow: 5, // ... plus so viele bei jeder weiteren ...
  rowsMax: 54, // ... aber höchstens so viele
  rest: 5, // so viele Reihen bleibt es zwischendurch frei, zum Durchatmen
  restEvery: 20, // nach etwa so vielen Reihen Hecke kommt ein freier Abschnitt
  start: 84, // so nah vor der Hecke beginnt die Flucht
  walk: 38, // Tempo der Figur durch freigeschnittene Gänge

  // ---- Hecke und Buschmesser. Wie viele Hiebe eine Ranke braucht, steht bei BLOCKS in course.ts ----
  chop: 0.25, // Sekunden zwischen zwei Hieben
  reach: 5, // so weit vor der Figur trifft das Messer schon
  thornShare: 0.7, // Anteil dorniger Ranken abseits des hellen Wegs
  pearls: 3, // so viele Ranken mit Perlen pro Hecke
  press: 0.07, // so lange muss man gegen eine Ranke drücken, bis sich die Figur dreht

  // ---- Horde ----
  gap: 118, // weiter fällt sie nie zurück, damit man sie immer sieht
  chase: 18.2, // ihr Tempo ...
  hunger: 0.035, // ... plus so viel je Pixel Abstand: Weit weg holt sie auf, nah dran bleibt es zu schaffen
  chaseGrow: 0.4, // Zuschlag bei jeder weiteren Flucht ...
  chaseMax: 1.6, // ... höchstens so viel
  sprints: 2, // so oft rennt sie los, beim letzten Mal kurz vor dem Ausgang. Lange Hecken haben einen mehr.
  sprintLast: 0.84, // Anteil des Wegs, bei dem der letzte Sprint beginnt
  sprintTime: 2.8, // Sekunden
  sprintSpeed: 17, // so viel schneller ist sie dabei
  hurt: 35, // so viel Leben kostet es, wenn sie einen erwischt ...
  bite: 75, // ... so weit wirft sie das zurück
  barrel: 42, // ... und eine Explosion in ihrer Nähe

  // ---- Kamera und Finale ----
  middle: 0.54, // Anteil der Bildschirmhöhe, auf dem die Figur dabei steht
  pan: 1.1, // Sekunden für die Kamerafahrt
};
