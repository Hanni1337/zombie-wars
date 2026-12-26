# Zombie Wars

Mobiler Pixel-Art-Shooter im Browser. Anforderungen: `docs/anforderungen.md`, Reihenfolge: `docs/fahrplan.md`.

- TypeScript, HTML, CSS und Canvas 2D. Keine Spiele-Engine, kein Server, Speicherung nur lokal.
- Zuerst fürs Handy: Hochformat 9:16, Bedienung mit einem Finger.
- Gezeichnet wird in der internen Auflösung aus `src/config.ts`; Balancing-Werte gehören ebenfalls dorthin.
- Spiellogik läuft im festen Zeitschritt in `update`, Zeichnen verändert keinen Zustand.
- Vor jedem Commit `npm run build` ausführen.
- Erledigte Schritte in `docs/fahrplan.md` abhaken.
