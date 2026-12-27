# Zombie Wars

Mobiler Pixel-Art-Shooter im Browser. Anforderungen: `docs/anforderungen.md`, Reihenfolge: `docs/fahrplan.md`.

- TypeScript, HTML, CSS und Canvas 2D. Keine Spiele-Engine, kein Server, Speicherung nur lokal.
- Zuerst fürs Handy: Hochformat 9:16, Bedienung mit einem Finger.
- Balancing-Werte gehören nach `src/config/`, in die Datei des Spielbereichs: `world`, `player`, `waves`, `zombies`, `bosses`, `weapons`, `loot`, `shelter`.
- Dieses Repo ist die Referenz für den Stand des Spiels. Änderungen am Artifact „Nebelstadt“ gehören auch hierher.
- Der Code in `src/` ist noch JavaScript und soll durch TypeScript ersetzt werden. Den alten TypeScript-Quellcode aus dem ersten MVP nicht übernehmen, er ist überholt. Neue Dateien in TypeScript schreiben.
- Spiellogik läuft im festen Zeitschritt in `Game.step`, Zeichnen verändert keinen Zustand.
- Vor jedem Commit `npm test` und `npm run build` ausführen.
- Erledigte Schritte in `docs/fahrplan.md` abhaken.
