# Zombie Wars

Düsterer Pixel-Art-Shooter fürs Handy, der im Browser läuft. Du schiebst deine Figur mit dem Finger nach links und rechts, sie feuert von selbst, und die Zombies kommen auf dich zu.

**Stand:** drei Figuren, acht Waffen mit Power-ups und Perks, Zombie-Horden, Power-ups zum Einsammeln, Bosse, Laden nach jedem Boss (rote Kristalle), dauerhafte Verbesserungen im Unterschlupf (grüne Kristalle), Kristallzombies in jeder zweiten Welle, Pixel-Art-Stadt, Synth-Musik und lokaler Rekord. Der Titel im Spiel lautet vorerst „Nebelstadt“.

**Spielen:** https://hanni1337.github.io/zombie-wars/

- [Anforderungen](docs/anforderungen.md)
- [Fahrplan](docs/fahrplan.md)

## Entwickeln

Benötigt Node.js ab Version 22.18.

```sh
npm install
npm run dev
```

`npm run dev` zeigt auch eine Netzwerk-Adresse an. Damit lässt sich das Spiel auf dem Handy im selben WLAN testen.

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Entwicklungsserver |
| `npm run check` | TypeScript und JavaScript auf Tippfehler und falsche Aufrufe prüfen |
| `npm test` | Spielregeln und Balancing mit simulierten Spielern prüfen |
| `npm run sim` | Tabelle: Wie weit kommen simulierte Spieler? |
| `npm run build` | Prüfen und nach `dist/` bauen |
| `npm run preview` | Fertigen Build lokal ansehen |

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `index.html` | Seite, Menüs und Anzeige |
| `src/main.ts` | Startet das Spiel und gibt den Takt vor |
| `src/config/` | Alle Balancing-Werte, eine Datei pro Spielbereich |
| `src/game/` | Spiellogik ohne Grafik und Ton. `game.ts` hält den Spielstand, `types.ts` beschreibt alle Daten und Ereignisse, der Rest ist nach Thema getrennt: Wellen, Zombies, Bosse, Kristallzombie, Kugeln, Waffen, Beute, Laden, Level |
| `src/render/` | Zeichnen. `render.ts` setzt die Schichten zusammen: Hintergrund, Figuren, Effekte, Beute, Licht |
| `src/ui/` | Menüs, Anzeige, Bedienung und Speichern, eine Datei pro Bildschirm |
| `src/audio.js` | Musik und Geräusche, im Browser erzeugt |
| `test/` | Tests und simulierte Spieler |

Dieses Repo ist die Referenz für den Stand des Spiels. Figuren (`sprites.js`), Straße (`street.js`) und Ton (`audio.js`) sind noch JavaScript, TypeScript soll sie ersetzen.

## Veröffentlichen

Jeder Push auf `main` wird getestet, gebaut und auf GitHub Pages veröffentlicht.

## Schriften

Eingebettet sind Jersey 15 und Jacquard 24, beide unter der [SIL Open Font License 1.1](https://openfontlicense.org).
