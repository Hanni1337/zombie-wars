# Kurven, Brücken und Flucht

In der Stadt und in der brennenden Stadt wechselt die gerade Straße mit Kurven und Brücken ab. Alle paar Wellen kommt die Flucht: eine geschlossene Dornenhecke vor der Figur, die Horde im Rücken. Dann steckt die Figur die Waffe weg und schlägt sich mit dem Buschmesser durch.

## Ausprobieren

`npm run vorschau` baut das ganze Spiel als eine einzige Datei nach `dist-vorschau/index.html`, ohne Bestenliste und mit eigenem Spielstand. Im Titelbild springt man direkt zu Kreuzung, Stadt, Flucht oder Feuer. Es ist derselbe Code wie im Hauptspiel, nur `vorschau/setup.ts` stellt etwas um.

## Wo was steht

| Thema | Datei |
| --- | --- |
| Ab welcher Welle welcher Abschnitt kommt | `AREAS` in `src/config/world.ts` |
| Kurven, Brücken, Hindernisse und was sie aushalten | `src/config/course.ts`, `src/game/course.ts` |
| Wann die Flucht kommt, Länge, Horde, Kamera | `src/config/flight.ts`, `src/game/flight.ts` |
| Zeichnen | `src/render/sections.ts`, `src/render/blocks.ts`, `src/render/machete.ts` |
| Regeln als Tests | `test/flight.test.ts`, `test/journey.test.ts` |

## Wann was kommt

- Die Flucht eröffnet eine Welle: erst die Hecke, dann die Zombies dieser Welle.
- Flucht und Kreuzung eröffnen nie dieselbe Welle.
- Bosse, Kristallzombies, Kreuzungen und die Flucht warten, bis eine Kurve oder Brücke vorbei ist.
- In der Ödnis gibt es keine Kurven, dafür einzelne Wracks und Fässer am Straßenrand (`litter`). Sonst käme man dort nicht an Zahnräder.
- Kurven und Brücken wechseln sich ab. Auf ihnen stehen Kisten, Fässer, Betonsperren und Wracks, die sich wegschießen lassen.

## Regeln der Flucht

- Helle Ranken brauchen 2 Hiebe, dornige 4 (`hits` bei `BLOCKS`). Nach vorn und zur Seite schneidet man gleich gut.
- Waffen, Level und Figur ändern nichts. Neue Waffen brauchen deshalb hier keine Abstimmung. Nur das Buschmesser aus dem Unterschlupf schlägt schneller zu.
- Schwerer wird es nur mit der Nummer der Flucht: längere Hecke, schnellere Horde.
- Fässer sprengen Ranken weg.
- Wer entkommt, lässt alle Verfolger explodieren. Dafür gibt es keine Punkte, keine Kristalle und keine Abschüsse. Rote Kristalle und blaue Perlen hängen nur in der Hecke.

## Wenn etwas nicht ankommt

Kreuzung und Flucht warten, bis alle Zombies der Welle davor durch sind. Blitze können einen Zombie aber endlos lähmen. Deshalb hat das Warten eine Grenze: `CROSSING.wait` und `FLIGHT.wait`. Danach laufen die Nachzügler einfach aus dem Bild.
