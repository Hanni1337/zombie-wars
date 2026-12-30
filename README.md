# Zombie Wars

Düsterer Pixel-Art-Shooter fürs Handy, der im Browser läuft. Du schiebst deine Figur mit dem Finger nach links und rechts, sie feuert von selbst, und die Zombies kommen auf dich zu.

**Stand:** fünf Figuren mit eigener Spezialfähigkeit, 16 Waffen mit Power-ups und Perks, fünf Superwaffen, Zombie-Horden mit Elite, Bosse, ein Schwarzmarkt mit fünf Seltenheiten nach jedem Boss (rote Kristalle), ein Unterschlupf mit 23 dauerhaften Verbesserungen für sechs Währungen, Kristallzombies in jeder zweiten Welle, eine Spielwelt vom Sonnenuntergang in der Ödnis bis zur brennenden Stadt, Kreuzungen mit Kamerafahrt, Kurven und Brücken, die Flucht durch die Dornenhecke, Synth-Musik und eine Bestenliste für alle Spieler. Der Titel im Spiel lautet vorerst „Nebelstadt“.

**Spielen:** https://hanni1337.github.io/zombie-wars/

### Auf den Startbildschirm

- **Android:** Seite in Chrome öffnen und im Titelbild „Als App installieren“ antippen. Fehlt der Knopf: Chrome-Menü, „Zum Startbildschirm hinzufügen“.
- **iPhone:** Seite in Safari öffnen, „Teilen“, „Zum Home-Bildschirm“. Die App hat dort einen eigenen Spielstand, getrennt von Safari.

Die App startet im Vollbild und läuft auch ohne Netz. Updates kommen von selbst, sobald das Handy beim Start online ist.

- [Anforderungen](docs/anforderungen.md)
- [Fahrplan](docs/fahrplan.md)
- [Kurven, Brücken und Flucht](docs/strasse-und-flucht.md)
- [Unterschlupf und sechs Währungen](docs/unterschlupf.md)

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
| `npm run server` | Bestenliste lokal, mit eigener Test-Datenbank. Vorher einmal `npm run build`, dann neben `npm run dev` laufen lassen |
| `npm run check` | TypeScript und JavaScript auf Tippfehler und falsche Aufrufe prüfen |
| `npm test` | Spielregeln und Balancing mit simulierten Spielern prüfen |
| `npm run sim` | Tabelle: Wie weit kommen simulierte Spieler? |
| `npm run build` | Prüfen und nach `dist/` bauen |
| `npm run preview` | Fertigen Build lokal ansehen |
| `npm run vorschau` | Das ganze Spiel als eine Datei nach `dist-vorschau/`, zum Ausprobieren ohne Server |
| `npm run icon` | App-Icon neu malen, nach Änderungen an `tools/icon.ts` |

### Eine bestimmte Welle ansehen

`?welle=15` an die Adresse hängen, zum Beispiel https://hanni1337.github.io/zombie-wars/?welle=15. Jede Runde beginnt dann bei dieser Welle, mit voll ausgebauter Figur, die nicht scheitern kann. Rekord und Münzen werden dabei nicht gespeichert.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `index.html` | Seite, Menüs und Anzeige |
| `src/main.ts` | Startet das Spiel und gibt den Takt vor |
| `src/config/` | Alle Balancing-Werte, eine Datei pro Spielbereich |
| `src/game/` | Spiellogik ohne Grafik und Ton. `game.ts` hält den Spielstand, `types.ts` beschreibt alle Daten und Ereignisse, der Rest ist nach Thema getrennt: Wellen, Zombies, Bosse, Kristallzombie, Kreuzungen, Kurven und Brücken, Flucht, Anblick je Welle, Kugeln, Waffen (`weapons.ts`, jüngere in `newarms.ts`, Superwaffen in `evolutions.ts`), Leben, Spezialfähigkeiten, Beute, Laden, Level, Unterschlupf |
| `src/render/` | Zeichnen. `render.ts` setzt die Schichten zusammen: Hintergrund, Straße (`tiles.ts` malt sie), Kreuzung (`junction.ts`), Kurven, Brücken und Hecke (`sections.ts`), Licht und Himmel je Welle (`air.ts`), Feuer (`inferno.ts`), Figuren, Effekte, Beute |
| `src/ui/` | Menüs, Anzeige, Bedienung und Speichern, eine Datei pro Bildschirm |
| `src/stats/` | Statistik: was gezählt wird (`run.ts`) und die Verbindung zu Google Analytics (`google.ts`) |
| `src/online/` | Was Spiel und Server teilen: Nachrichten, Regeln für Namen und die Prüfung der Ergebnisse |
| `server/` | Server der Bestenliste, läuft als Worker bei Cloudflare |
| `wrangler.jsonc` | Einstellungen für Cloudflare |
| `src/sw.ts` | Service Worker: hält das Spiel ohne Netz bereit |
| `public/` | App-Icons und `manifest.webmanifest` mit Name und Aussehen der App |
| `tools/icon.ts` | Malt das App-Icon |
| `src/audio.js` | Musik und Geräusche, im Browser erzeugt |
| `vorschau/` | Startet die Vorschau aus `npm run vorschau` |
| `test/` | Tests und simulierte Spieler |

Dieses Repo ist die Referenz für den Stand des Spiels. Figuren (`sprites.js`) und Ton (`audio.js`) sind noch JavaScript, TypeScript soll sie ersetzen.

## Zwei Features gleichzeitig

1. Pro Feature ein eigener Branch von `main`, zum Beispiel `feature/spielwelt`.
2. Neues kommt in eigene Dateien, Werte in die passende Datei in `src/config/`.
3. Fertig heißt: Pull Request nach `main`. Tests und Build laufen dort von selbst.
4. Das kleinere Feature zuerst mergen. Danach holt sich der andere Branch den neuen Stand (`git merge origin/main`) und wird noch einmal getestet.
5. Beim Mergen „Create a merge commit“ wählen, dann bleiben die einzelnen Schritte in der Historie.
6. Das Balancing (`hpSteps` und Co.) erst abstimmen, wenn beide Features drin sind.

Diese Dateien ändert fast jedes Feature, hier lohnt vorher eine kurze Absprache: `src/game/types.ts`, `src/game/waves.ts`, `src/ui/events.ts`, `src/render/sprites.js`, `src/audio.js` und `index.html`.

## Veröffentlichen

Jeder Push auf `main` wird getestet, gebaut und an zwei Orten veröffentlicht: bei Cloudflare mit der Bestenliste und wie bisher auf GitHub Pages. Der Fortschritt gehört zur Adresse, ein Wechsel fängt also von vorn an.

### Cloudflare einrichten (einmalig)

1. Datenbank anlegen: „Storage & Databases“, „D1 SQL Database“, Name `zombie-wars`. Ihre Kennung steht in `wrangler.jsonc`. Die Tabelle legt der Server selbst an.
2. Worker anlegen: „Workers & Pages“, Repo `zombie-wars` importieren. Name `zombie-wars`, Build-Befehl `npm run build`, Deploy-Befehl `npx wrangler deploy`.
3. Builds für andere Branches als `main` ausgeschaltet lassen, sie würden in dieselbe Datenbank schreiben.
4. Damit auch GitHub Pages die Bestenliste zeigt: im Repo unter „Settings“, „Secrets and variables“, „Actions“, „Variables“ die Variable `SCORES_URL` anlegen, mit der Adresse des Workers. Danach den Workflow „Build und Deploy“ neu starten.

Ob der Server läuft, zeigt `/api/scores` hinter der Adresse.

### Einträge löschen

Bei Cloudflare in der Datenbank unter „Console“, zum Beispiel: `DELETE FROM players WHERE name = 'Max';`

## Statistik

Google Analytics zählt Besuche und Runden, aber nur bei Spielern, die auf dem Startbildschirm zugestimmt haben. Vorher lädt die Seite nichts von Google. Beim Entwickeln, auf `localhost` und mit `?welle=` wird nie gezählt.

### Einrichten (einmalig)

1. Auf [analytics.google.com](https://analytics.google.com) ein Konto und eine Property anlegen. Datenfreigaben an Google abwählen, dem Auftragsverarbeitungsvertrag zustimmen.
2. Einen Datenstream vom Typ „Web“ anlegen, Adresse `https://hanni1337.github.io/zombie-wars/`. Er zeigt die Mess-ID (`G-…`).
3. In `src/config/analytics.ts` die Mess-ID als `id` und bei `contact` Name, Anschrift und E-Mail eintragen. Beides ist danach öffentlich sichtbar. Fehlt eins davon, bleibt die Statistik aus.
4. In Google Analytics unter „Verwaltung“ die Datenaufbewahrung prüfen. Sie muss zu `keepMonths` passen, denn die Zahl steht im Datenschutzhinweis.
5. Dort unter „Benutzerdefinierte Definitionen“ die Angaben aus der Tabelle anlegen, Umfang „Ereignis“. Texte als Dimension, Zahlen als Messwert, `wave` am besten als Dimension. Erst ab dann tauchen sie in Berichten auf.

Ob es läuft, zeigt der Echtzeit-Bericht, sobald du selbst zugestimmt und eine Runde gespielt hast.

### Was gezählt wird

| Ereignis | Wann | Angaben |
| --- | --- | --- |
| `run_start` | Runde beginnt | `character` |
| `run_end` | Gefressen (`died`) oder neu gestartet (`quit`) | `character`, `ending`, `wave`, `rank` (Level), `bosses`, `kills`, `score`, `seconds`, `weapons` |
| `shelter_buy` | Verbesserung im Unterschlupf gekauft | `perk`, `step` |
| `app_install` | Als App installiert | |

Besuche, Geräte und Länder zählt Google Analytics von selbst. Kommt etwas dazu, das Daten von Spielern verarbeitet, gehört es auch in den Datenschutzhinweis (`#privacy` in `index.html`).

## Schriften

Eingebettet sind Jersey 15 und Jacquard 24, beide unter der [SIL Open Font License 1.1](https://openfontlicense.org).
