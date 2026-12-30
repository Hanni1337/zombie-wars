# Zombie Wars

Mobiler Pixel-Art-Shooter im Browser. Anforderungen: `docs/anforderungen.md`, Reihenfolge: `docs/fahrplan.md`.

- TypeScript, HTML, CSS und Canvas 2D. Keine Spiele-Engine. Der Fortschritt liegt nur auf dem Gerät, auf dem Server (`server/`, Cloudflare) nur die Bestenliste.
- Zuerst fürs Handy: Hochformat 9:16, Bedienung mit einem Finger.
- Balancing-Werte gehören nach `src/config/`, in die Datei des Spielbereichs: `world`, `player`, `waves`, `zombies`, `bosses`, `weapons`, `loot`, `shelter`, `scenery`, `online`, `course`, `flight`, `coins`, `evolutions`, `abilities`.
- Dieses Repo ist die Referenz für den Stand des Spiels. Änderungen am Artifact „Nebelstadt“ gehören auch hierher.
- Neue Dateien in TypeScript schreiben. `sprites.js` und `audio.js` sind noch JavaScript und sollen folgen.
- Neue Daten und Ereignisse zuerst in `src/game/types.ts` beschreiben. Themen in eigene Dateien legen, `game.ts`, `render.ts` und `main.ts` klein halten.
- Zahlen in Beschreibungen aus der Config berechnen, nicht von Hand schreiben.
- Features auf eigenen Branches bauen und per Pull Request nach `main` bringen. Kleine Commits: ein Gedanke pro Commit, Verschieben und Ändern getrennt, das Warum in die Beschreibung. Die Historie soll zum Lernen taugen.
- Spiellogik läuft im festen Zeitschritt in `Game.step`, Zeichnen verändert keinen Zustand.
- Statistik nur über `count()` in `src/ui/stats.ts`, nie ohne Zustimmung. Ereignisse in `src/stats/run.ts` beschreiben, dazu README und Datenschutzhinweis (`#privacy` in `index.html`) anpassen.
- Das Spiel muss ohne Server und ohne Netz spielbar bleiben. Neue Figuren, Punktequellen oder ein anderes Wellentempo auch in `src/online/fair.ts` bedenken, sonst lehnt der Server ehrliche Runden ab.
- Unfertiges kommt hinter einen Schalter in `src/config/features.ts`. Ausgeschaltet muss sich das Spiel genau wie vorher verhalten. Ist es fertig, fliegt der Schalter wieder raus.
- `npm run vorschau` baut das ganze Spiel als eine Datei zum Ausprobieren vor dem Mergen.
- Jede Währung hat genau eine Quelle (`docs/unterschlupf.md`). Neue Felder im Unterschlupf sollen eher etwas freischalten als Prozente bringen.
- Neue Regeln bekommen einen Test in `test/`. Nach Änderungen am Balancing `npm run sim` ansehen.
- Vor jedem Commit `npm test` und `npm run build` ausführen.
- Erledigte Schritte in `docs/fahrplan.md` abhaken.
