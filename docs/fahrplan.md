# Fahrplan

## MVP

Fertig, wenn auf dem Handy eine komplette Runde mit Zombies, Toren, Bossen und Sound spielbar ist.

- [x] **Grundgerüst:** TypeScript und Canvas im Hochformat, flüssig auf dem Handy
- [x] **Figur:** Steuerung per Finger und Dauerfeuer mit Platzhalter-Grafik
- [x] **Zombies:** normale und schnelle Zombies in Wellen, Treffer, Punkte, Game Over
- [x] **Tore:** Auslöser über Abschüsse, Auswahl aus drei Upgrades
- [x] **Bosse:** alle paar Wellen einer, mit steigender Härte
- [x] **Look:** Pixel-Art-Figuren, verlassene Stadt, Nebel und Blut
- [x] **Sound:** Schüsse, Treffer und Synth-Musik, die bei Bossen anzieht
- [x] **Vollbild:** Knopf auf dem Startbildschirm und in der Pause, am Computer auch Taste F
- [x] **App:** Installation auf dem Startbildschirm mit eigenem Icon, auch offline spielbar
- [ ] **Feinschliff:** Startbildschirm und lokaler Highscore stehen; offen sind Balancing und Test auf echten Handys

### Feedback zum ersten MVP

- [x] Steuerung langsamer und weniger empfindlich
- [x] Zombies treffen nicht mehr von der Seite, unten am Bildschirm kann man ihnen ausweichen
- [x] Viel mehr Zombies, damit es sich nach Horden anfühlt
- [ ] Mehr Abwechslung, das Spiel wirkt noch eintönig

## Version 2: Roguelite

- [x] Währung, die du nach dem Scheitern behältst
- [x] Menü zwischen den Runden für dauerhafte Skills und Waffen-Upgrades
- [x] Kristallzombies und ungesicherte grüne Kristalle: Entscheidung zwischen Runde und Langzeit-Fortschritt
- [x] Speicherstand lokal auf dem Gerät
- [x] Schwierigkeit neu abstimmen (mit simulierten Spielern, Test auf echten Handys steht aus)

## Technik

- [x] Aufgeräumt für parallele Features: Tests, Typprüfung, Config und große Dateien nach Themen getrennt
- [x] `street.js` nach TypeScript überführt
- [ ] `sprites.js` und `audio.js` nach TypeScript überführen

## Version 3: Mehr Abwechslung (Vorschlag)

- [x] Elite- und Schatzzombies
- [ ] Weitere Zombie-Typen, etwa gepanzerte oder explodierende
- [ ] Bosse mit eigenen Angriffsmustern
- [x] Drei Figuren mit eigener Startwaffe
- [x] Erfahrung, Level und Power-ups mit Perks
- [x] Fünf weitere Waffen auf Level 6, 9 und 18
- [x] Waffen und Upgrades, die sich gegenseitig verstärken: Superwaffen aus zwei Waffen mit Perk
- [x] Spielwelt: Ödnis in der Dämmerung bis Welle 6, danach die Stadt bei Nacht
- [x] Kreuzungen mit Kamerafahrt, ein Weg ist schwerer
- [x] Roter Himmel und brennende Häuser ab Welle 13
- [x] Belohnung für den schwereren Weg: Kreuze
- [x] Kurven und Brücken in der Stadt, Flucht mit dem Buschmesser alle 4 bis 6 Wellen, siehe `strasse-und-flucht.md`
- [x] Buschmesser im Unterschlupf verbessern, jetzt mit Zahnrädern. Vorher angedacht: mit grünen Kristallen verbessern, zum Beispiel schneller zuschlagen oder zwei Ranken auf einmal treffen. Die grünen Kristalle hängen in der Hecke abseits des Wegs: Wer sie riskiert, kommt beim nächsten Mal besser durch.
- [ ] Weitere Schauplätze, etwa Friedhof oder Wald

## Roguelite-Progression, siehe `unterschlupf.md`

- [x] Lebensbalken statt Herzen
- [x] Sechs Währungen mit je einer eigenen Quelle
- [x] Unterschlupf mit 23 Feldern in sechs Kategorien
- [x] Mechanikerin und Nonne, Figuren werden mit Totenschädeln freigekauft
- [x] Geschützturm und fünf freikaufbare Waffen
- [x] Spezialfähigkeiten, von selbst oder per Knopf
- [x] Schwarzmarkt mit Seltenheiten von Common bis Legendary
- [x] Härtekurve neu abgestimmt (mit simulierten Spielern)
- [ ] Balancing auf echten Handys prüfen: Bosse, Mengen der Währungen, Spezialfähigkeiten
- [ ] Gefahrenstufen: schwerere Runden mit mehr Beute, freigeschaltet durch die Stufe davor

## Version 4: Online

- [x] Name vor der ersten Runde
- [x] Gemeinsame Bestenliste auf einem kleinen Server (Cloudflare Worker mit D1-Datenbank)
- [ ] Datenschutzhinweis und, falls nötig, Impressum
- [ ] Spielstand über mehrere Geräte hinweg
- [x] Google Analytics mit Einwilligung eingebaut
- [ ] Vor dem Einschalten der Statistik: Datenschutzhinweis um Bestenliste (Name, Punkte, geheime Kennung) und Cloudflare ergänzen
- [ ] Mess-ID und Kontakt in `src/config/analytics.ts` eintragen, erst dann wird gezählt
