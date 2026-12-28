# Zufällige Straße und Flucht

Die Straße setzt sich aus zufälligen Bausteinen zusammen, Hindernisse darauf lassen sich wegschießen. Alle zwei bis drei Wellen kommt die Flucht: eine geschlossene Dornenhecke vor der Figur, die Horde im Rücken. Dann steckt die Figur die Waffe weg und schlägt sich mit dem Buschmesser durch.

Alles liegt hinter dem Schalter `FEATURES.course` in `src/config/features.ts`. Ausgeschaltet verhält sich das Spiel wie vorher.

## Ausprobieren

`npm run proto` baut den Prototyp als eine einzige Datei nach `dist-proto/index.html`. Er nutzt denselben Code wie das Hauptspiel. Abweichendes Balancing steht nur in `proto/setup.ts`.

## Wo was steht

| Thema | Datei |
| --- | --- |
| Bausteine, Hindernisse, wie viel sie aushalten | `src/config/course.ts`, `src/game/course.ts` |
| Länge, Horde, Sprints, Kamera | `src/config/flight.ts`, `src/game/flight.ts` |
| Straße, Hindernisse und Buschmesser zeichnen | `src/render/road.ts`, `src/render/blocks.ts`, `src/render/machete.ts` |
| Regeln als Tests | `test/flight.test.ts` |

## Regeln der Flucht

- Helle Ranken brauchen 2 Hiebe, dornige 4 (`hits` bei `BLOCKS`). Nach vorn und zur Seite schneidet man gleich gut.
- Waffen, Upgrades, Level und Figur ändern nichts. Neue Waffen brauchen deshalb hier keine Abstimmung.
- Schwerer wird es nur mit der Nummer der Flucht: längere Hecke, schnellere Horde.
- Schüsse prallen an Ranken ab, Fässer sprengen sie weg.
- Steine gibt es nur auf der normalen Straße, dort wird geschossen. Ranken gibt es nur bei der Flucht, dort wird geschnitten.

## Vor dem Einschalten im Hauptspiel

- [ ] **Kreuzungen:** Mit der neuen Straße gibt es keine. Entscheiden, ob sie wegfallen oder ein Baustein werden.
- [ ] **Ödnis:** Die neue Straße kennt nur die Stadt. Für die ersten drei Wellen fehlt ein passender Untergrund in `road.ts`.
- [ ] **Bestenliste:** Eine Flucht bringt bis zu 180 Abschüsse auf einmal. `src/online/fair.ts` anpassen, sonst lehnt der Server ehrliche Runden ab.
- [ ] **Kristallzombie:** Er steht still, während Hindernisse vorbeiziehen. Platz freihalten oder ihn in die Hecke einbauen.
- [ ] **Balancing:** Grüne Kristalle aus Hecken gegen die Preise im Unterschlupf rechnen, `npm run sim` ansehen.
- [ ] **Erste Flucht:** `FLIGHT.first` festlegen, im Prototyp kommt sie sofort.
