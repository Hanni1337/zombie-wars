# Unterschlupf und sechs Währungen

Was man in einer Runde findet, macht einen auf Dauer stärker. Jede Währung hat eine eigene Quelle und ein eigenes Regal im Unterschlupf. So bringt jede Spielsituation ihre eigene Belohnung.

| Währung | Woher | Wofür | Felder |
| --- | --- | --- | --- |
| Zahnräder | Wracks und Fässer auf der Straße | Waffen | Neue Waffen, Neue Perks, Buschmesser, Evolutionen |
| Kreuze | auf dem schwereren Weg nach einer Kreuzung | Überleben | Heilige Aura, Wiederbelebung, Mehr Leben, Regeneration |
| Totenschädel | einer von jedem Boss | Charaktere | Neue Figuren, Giftaura, Spezialfähigkeit |
| Blutphiolen | Elite-Zombies | Schaden | Mehr Schaden, Kritische Treffer, Vampirismus, Explosive Leichen |
| Blaue Perlen | Ranken in der Hecke bei der Flucht | Glück | Neu würfeln, Magnet, Bessere Ware, Schatzzombies |
| Grüne Edelsteine | Kristallzombies | Erfahrung | Schneller lernen, Vorsprung, Früher bewaffnet, Viertes Power-up |

- Jedes Feld hat fünf Stufen für 5, 10, 20, 40 und 100. Ausnahme sind die Figuren mit 5, 15, 25 und 35.
- Sicher sind Funde erst nach dem nächsten Boss. Wer vorher scheitert, verliert von jeder Sorte die Hälfte, aufgerundet zu seinen Gunsten.
- Die Flucht bleibt eine Prüfung für alle: Dort hilft nur das Buschmesser. Leben und Wiederbelebung gelten natürlich auch dort.

## Wo was steht

| Thema | Datei |
| --- | --- |
| Namen, Quellen und Mengen der Währungen | `src/config/coins.ts` |
| Felder, Preise und Wirkung | `src/config/shelter.ts` |
| Auren, Regeneration, Vampirismus, Explosionen | `src/game/gifts.ts` |
| Kaufen, Freischalten, alte Spielstände umrechnen | `src/game/shelter.ts` |
| Seltenheiten, Chancen und Preise im Schwarzmarkt | `src/config/loot.ts` |
| Neue Perks und Superwaffen | `src/config/evolutions.ts` |
| Spezialfähigkeiten | `src/config/abilities.ts`, `src/game/special.ts` |
| Bildschirm | `src/ui/shelter.ts` |
| Regeln als Tests | `test/shelter.test.ts`, `test/coins.test.ts`, `test/weapons.test.ts`, `test/special.test.ts` |

## Ein neues Feld

1. In `SHELVES` eintragen, mit einem Text je Stufe. Zahlen aus `SHELTER` berechnen.
2. Die Wirkung dort einbauen, wo sie hingehört. `g.perk('id')` liefert die Stufe.
3. Ein Symbol `id` bei `FIELD` in `src/render/icons.ts` malen.
4. Einen Test in `test/shelter.test.ts` schreiben und `npm run sim` ansehen.

## Eine neue Waffe

In `WEAPONS` eintragen und in `src/game/newarms.ts` beschreiben, was sie tut. Mit `lock` gibt es sie erst ab dieser Stufe von „Neue Waffen“. Das Feld hat so viele Stufen, wie es Waffen mit `lock` gibt, braucht dann also auch mehr Preise. Superwaffen bestehen aus zwei vorhandenen Waffen und sind nur ein Eintrag in `EVOLUTIONS` und `WEAPONS`.

## Balancing

Die Felder machen stärker, aber jedes für sich nur ein bisschen. Dazu passt die Härtekurve in `src/config/waves.ts`: bis Welle 3 sanft, dann ein deutlicher Sprung, danach gleichmäßig schwerer. `npm run sim` zeigt vier typische Spieler, von der ersten Runde bis voll ausgebaut. Simulierte Spieler weichen schlechter aus als Menschen.
