# Zombie Wars

Düsterer Pixel-Art-Shooter fürs Handy, der im Browser läuft. Du schiebst deine Figur mit dem Finger nach links und rechts, sie feuert von selbst, und die Zombies kommen auf dich zu.

**Stand:** Grundgerüst mit Canvas im Hochformat und Fingersteuerung, noch mit Platzhalter-Grafik. Zombies, Schüsse, Tore, Bosse und Sound fehlen noch.

- [Anforderungen](docs/anforderungen.md)
- [Fahrplan](docs/fahrplan.md)

## Entwickeln

Benötigt Node.js ab Version 22.

```sh
npm install
npm run dev
```

`npm run dev` zeigt auch eine Netzwerk-Adresse an. Damit lässt sich das Spiel auf dem Handy im selben WLAN testen.

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Entwicklungsserver |
| `npm run check` | TypeScript prüfen |
| `npm run build` | Prüfen und nach `dist/` bauen |
| `npm run preview` | Fertigen Build lokal ansehen |

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `src/main.ts` | Start und Spielschleife mit festem Zeitschritt |
| `src/game.ts` | Spiellogik und Zeichnen |
| `src/input.ts` | Fingersteuerung |
| `src/config.ts` | Auflösung und Balancing-Werte |

## Veröffentlichen

Jeder Push auf `main` wird gebaut. Sobald unter **Settings > Pages** als Quelle **GitHub Actions** gewählt ist, wird er auch auf GitHub Pages veröffentlicht.
