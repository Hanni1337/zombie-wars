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
| `src/main.js` | Verbindet Logik, Bild, Ton und Bedienung |
| `src/config/` | Alle Balancing-Werte, eine Datei pro Spielbereich |
| `src/game.js` | Spiellogik ohne Grafik und Ton |
| `src/weapons.ts` | Alle Waffen: feuern, treffen, Brände, Granaten, Sägeblätter |
| `src/levels.ts` | Erfahrung, Level und die Auswahl von Waffen, Power-ups und Perks |
| `src/render.js`, `src/street.js`, `src/sprites.js` | Zeichnen |
| `src/fullscreen.ts` | Vollbild ein- und ausschalten |
| `src/audio.js` | Musik und Geräusche, im Browser erzeugt |
| `test/` | Tests und simulierte Spieler |

Dieses Repo ist die Referenz für den Stand des Spiels. Der Spielcode liegt hier noch als JavaScript, TypeScript soll ihn ersetzen.

## Veröffentlichen

Jeder Push auf `main` wird getestet, gebaut und auf GitHub Pages veröffentlicht.

## Schriften

Eingebettet sind Jersey 15 und Jacquard 24, beide unter der [SIL Open Font License 1.1](https://openfontlicense.org).
