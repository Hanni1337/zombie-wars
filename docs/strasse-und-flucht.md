# Zufällige Straße und Flucht

Die Straße setzt sich aus zufälligen Bausteinen zusammen, Hindernisse darauf lassen sich wegschießen. Alle zwei bis drei Wellen kommt die Flucht: eine geschlossene Mauer vor der Figur, die Horde im Rücken.

Alles liegt hinter dem Schalter `FEATURES.course` in `src/config/features.ts`. Ausgeschaltet verhält sich das Spiel wie vorher.

## Ausprobieren

`npm run proto` baut den Prototyp als eine einzige Datei nach `dist-proto/index.html`. Er nutzt denselben Code wie das Hauptspiel. Abweichendes Balancing steht nur in `proto/setup.ts`.

## Wo was steht

| Thema | Datei |
| --- | --- |
| Bausteine, Hindernisse, wie viel sie aushalten | `src/config/course.ts`, `src/game/course.ts` |
| Länge, Horde, Sprints, Kamera | `src/config/flight.ts`, `src/game/flight.ts` |
| Straße und Hindernisse zeichnen | `src/render/road.ts`, `src/render/blocks.ts` |
| Regeln als Tests | `test/flight.test.ts` |

## Regeln der Flucht

- Harte Steine halten doppelt so viel aus wie weiche.
- Das Leben der Steine folgt der Grabkraft der Waffen (`digPower`), auch bei Streuung, Splitter und Sprengmunition. `FLIGHT.keep` regelt, wie viel Vorteil durch Aufrüsten bleibt.
- Das Level der Figur macht die Horde schneller, nicht die Steine härter.
- Neue Waffen, Upgrades oder Perks, die Steine treffen, brauchen einen Wert in `DIG` und eine Zeile in den Tests.

## Vor dem Einschalten im Hauptspiel

- [ ] **Kreuzungen:** Mit der neuen Straße gibt es keine. Entscheiden, ob sie wegfallen oder ein Baustein werden.
- [ ] **Ödnis:** Die neue Straße kennt nur die Stadt. Für die ersten drei Wellen fehlt ein passender Untergrund in `road.ts`.
- [ ] **Bestenliste:** Eine Flucht bringt bis zu 180 Abschüsse auf einmal. `src/online/fair.ts` anpassen, sonst lehnt der Server ehrliche Runden ab.
- [ ] **Kristallzombie:** Er steht still, während Hindernisse vorbeiziehen. Platz freihalten oder ihn in die Mauer einbauen.
- [ ] **Balancing:** Grüne Kristalle aus Mauern gegen die Preise im Unterschlupf rechnen, `npm run sim` ansehen.
- [ ] **Erste Flucht:** `FLIGHT.first` festlegen, im Prototyp kommt sie sofort.
