# Zombie Wars

Mobiler Pixel-Art-Shooter im Browser. Anforderungen: `docs/anforderungen.md`, Reihenfolge: `docs/fahrplan.md`.

- TypeScript, HTML, CSS und Canvas 2D. Keine Spiele-Engine, kein Server, Speicherung nur lokal.
- Zuerst fürs Handy: Hochformat 9:16, Bedienung mit einem Finger.
- Balancing-Werte gehören nach `src/config.js`.
- Der Code in `src/` ist kompiliertes JavaScript aus dem MVP und soll durch den TypeScript-Quellcode ersetzt werden. Neue Dateien in TypeScript schreiben.
- Spiellogik läuft im festen Zeitschritt in `Game.step`, Zeichnen verändert keinen Zustand.
- Vor jedem Commit `npm run build` ausführen.
- Erledigte Schritte in `docs/fahrplan.md` abhaken.
