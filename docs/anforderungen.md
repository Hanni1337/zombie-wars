# Anforderungen

## Spielprinzip

- Die Figur steht unten am Bildschirm und bewegt sich nur horizontal, gesteuert mit dem Finger.
- Sie schießt dauernd von selbst nach oben.
- Die Zombies kommen von oben auf die Figur zu.
- Eine Runde ist endlos und wird immer schwerer, bis du scheiterst.

## Gegner

- **Normale Zombies** bilden die Masse.
- **Schnelle Zombies** sind schwerer zu treffen und geben dafür mehr Punkte.
- **Kristallzombies** kommen in jeder zweiten Welle (2, 4, 6 …). Sie stehen still am Straßenrand, halten sehr viel aus und schlucken jede Kugel. Nach 12 Sekunden verschwinden sie im Nebel.
- **Bosse** kommen immer wieder, jeder härter als der vorige.

## Upgrades

- Nach einer bestimmten Zahl abgeschossener Zombies kommt ein Zombie im gelben Schutzanzug. Er lässt ein Power-up liegen, das du einsammelst.
- Die meisten Zombies lassen rote Kristalle fallen. Damit kaufst du nach jedem Boss ein: vier Angebote, kaufen kannst du mehrere oder keins. Der Rest bleibt bis zum Ende der Runde.
- Manche Zombies und jeder Boss lassen grüne Kristalle fallen. Die behältst du und kaufst damit im Unterschlupf dauerhafte Verbesserungen.
- Ein Kristallzombie gibt für jedes verlorene Viertel seines Lebens grüne Kristalle, für das letzte am meisten. Wer auf ihn hält, verpasst rote Kristalle: Die Wahl zwischen dieser Runde und dem langfristigen Fortschritt soll schwerfallen.
- Grüne Kristalle sind erst sicher, wenn der nächste Boss besiegt ist. Scheiterst du vorher oder brichst ab, verlierst du die Hälfte der ungesicherten.
- Power-ups und Käufe im Laden gelten nur für die laufende Runde.

## Progression

- In der allerersten Runde schaffst du den ersten Boss und danach noch ein, zwei Wellen, dann ist Schluss.
- Weiter kommst du erst mit dauerhaften Verbesserungen für grüne Kristalle.
- Umgesetzt über `hpSteps`, `hpGrow` und `bossHpWall` in `src/config.js`: sanft bis zum ersten Boss (Welle 3), danach eine Wand in den Wellen 4 bis 6.

## Look und Sound

- Pixel Art, richtig düster.
- Schauplatz ist eine verlassene Stadt im Nebel mit Zombie-Apokalypse-Stimmung.
- Es darf blutig sein, zum Beispiel mit Blutspritzern, die kurz auf der Straße liegen bleiben.
- Soundeffekte und Musik sind schon im MVP dabei: dunkler, pulsierender Synth, der bei Bossen anzieht.

## Technik

- Läuft im Browser und ist zuerst fürs Handy gebaut.
- HTML, CSS und TypeScript, gezeichnet auf einem Canvas, ohne Spiele-Engine.
- Gespeichert wird nur lokal auf dem Gerät. Python wird erst interessant, falls ein Server dazukommt.

## Offene Fragen

- [ ] Wann ist die Runde vorbei: beim ersten Zombie, der dich erreicht, oder gibt es Lebenspunkte?
- [ ] Einzelne Figur oder ein wachsender Trupp?
- [ ] Pausiert das Spiel bei der Upgrade-Wahl, oder wählst du im Laufen, indem du durch eines von drei Toren steuerst?
- [ ] Endgültiger Name (Arbeitstitel: Zombie Wars)
