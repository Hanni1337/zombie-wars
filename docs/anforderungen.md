# Anforderungen

## Spielprinzip

- Die Figur steht unten am Bildschirm und bewegt sich nur horizontal, gesteuert mit dem Finger.
- Sie schießt dauernd von selbst nach oben.
- Die Zombies kommen von oben auf die Figur zu.
- Eine Runde ist endlos und wird immer schwerer, bis du scheiterst.

## Figuren

Vor jeder Runde wählst du eine von dreien. Die Startwaffe gehört fest zur Figur.

- **Der Wachmann:** Maschinenpistole, trifft auf jede Entfernung.
- **Der Berserker:** Axt mit breitem Hieb, trifft alles direkt vor ihm. Er hat ein Herz mehr, und jeder Hieb stößt Bosse ein Stück zurück.
- **Der Streuner:** Schrotflinte, kurze Reichweite, mehrere Ziele, aus der Nähe sehr stark.

## Level und Waffen

- Jeder rote Kristall gibt auch einen Punkt Erfahrung. Ausgeben im Laden kostet keine Erfahrung. Jede Runde beginnt bei Level 1.
- Bei jedem Aufstieg hält das Spiel an, und du wählst eines von drei Power-ups für deine Waffen.
- Auf Level 6, 9 und 18 wählst du stattdessen eine von drei neuen Waffen. So trägst du am Ende vier.
- Zu finden sind Flammenwerfer, Teslaspule, Granatwerfer, Sägeblatt und Drohne. Alle feuern von selbst.
- Vier Power-ups auf einer Waffe schalten ihren Perk frei, du wählst einen von zweien. Mehr als acht Power-ups passen auf keine Waffe.
- Schnellfeuer und Kaliber aus Laden und Kisten gelten für alle Waffen, die übrigen Upgrades für die Startwaffe. Für den Perk zählen sie nicht.

## Gegner

- **Normale Zombies** bilden die Masse.
- **Schnelle Zombies** sind schwerer zu treffen und geben dafür mehr Punkte.
- **Kristallzombies** kommen in jeder zweiten Welle (2, 4, 6 …). Sie stehen still am Straßenrand, tief genug für die Axt, halten sehr viel aus und schlucken jede Kugel. Waffen, die selbst zielen, lassen sie in Ruhe. Nach 12 Sekunden verschwinden sie im Nebel.
- **Bosse** kommen immer wieder, jeder härter als der vorige.

## Spielwelt

- Jede Runde beginnt in der Dämmerung in einer kargen Ödnis vor der Stadt, mit etwas Sonne am Horizont.
- Die Ödnis dauert die Wellen 1 bis 6, die Stadt die Wellen 7 bis 12. Ab Welle 13 brennt die Stadt.
- Mit jeder Welle wird es dunkler. In der Stadt ist tiefe Nacht.
- In der brennenden Stadt wird der Himmel rot, und die Häuser fangen Feuer. Bis Welle 16 brennt fast alles. Das Feuer schadet niemandem.
- In der Stadt und in der brennenden Stadt gibt es zur Abwechslung Kurven und Brücken. Darauf stehen Hindernisse, die sich wegschießen lassen.

## Flucht

- Eine Dornenhecke versperrt die Straße, von hinten kommt die Horde. Die Figur schießt nicht, sondern schneidet sich mit dem Buschmesser durch, nach vorn oder zur Seite.
- Die erste Flucht kommt in Welle 8, 9 oder 10, danach alle 4 bis 6 Wellen. Wann genau, ist jedes Mal anders.
- Wer entkommt, lässt alle Verfolger explodieren. Dafür gibt es keine Punkte und keine Kristalle.
- Waffen, Level und Figur spielen dabei keine Rolle. Jede weitere Flucht ist etwas länger und die Horde etwas schneller.

## Kreuzungen

- In jedem Abschnitt kann sich die Straße in ein Y teilen, das erste Mal vor Welle 5, danach alle 3 bis 5 Wellen. Nie zwischen einer Welle und ihrem Boss.
- Du wählst, indem du auf einer Seite des Bildschirms bleibst. Die Kamera dreht sich in diese Richtung, dann ist der neue Weg wieder die normale Straße.
- Ein Weg ist schwerer, zufällig links oder rechts: 20 % an der ersten Kreuzung, 30 % an der zweiten und so weiter. Um so viel mehr Zombies kommen dort, und um so viel mehr halten sie aus. Das gilt bis zur nächsten Kreuzung.
- Welcher Weg schwerer ist, sieht man vorher: mehr Zombies mit glühenden Augen im Nebel, rote statt helle Pfeile und eine Meldung.
- Eine Belohnung für den schwereren Weg gibt es noch nicht.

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
- Umgesetzt über `hpSteps` und `hpGrow` in `src/config/waves.ts` und `bossHpWall` in `src/config/bosses.ts`: sanft bis zum ersten Boss (Welle 3), danach eine Wand in den Wellen 4 bis 6.

## Bestenliste

- Vor der ersten Runde gibt man einen Namen ein, 2 bis 14 Zeichen. Er lässt sich in der Bestenliste ändern.
- Die Bestenliste gilt für alle Spieler und zeigt die 100 besten, jeden mit seinem besten Ergebnis. Den eigenen Platz sieht man immer.
- Zwei Spieler dürfen gleich heißen. Auseinandergehalten werden sie über eine geheime Kennung auf dem Gerät.
- Ohne Netz bleibt alles spielbar. Das beste Ergebnis wird später nachgereicht.
- Der Server lehnt Ergebnisse ab, die nicht möglich sind, und Namen mit Schimpfwörtern.
- Der Fortschritt aus dem Unterschlupf bleibt auf dem Gerät.

## Look und Sound

- Pixel Art, richtig düster.
- Hauptschauplatz ist eine verlassene Stadt im Nebel mit Zombie-Apokalypse-Stimmung.
- Es darf blutig sein, zum Beispiel mit Blutspritzern, die kurz auf der Straße liegen bleiben.
- Soundeffekte und Musik sind schon im MVP dabei: dunkler, pulsierender Synth, der bei Bossen anzieht.

## Technik

- Läuft im Browser und ist zuerst fürs Handy gebaut.
- HTML, CSS und TypeScript, gezeichnet auf einem Canvas, ohne Spiele-Engine.
- Google Analytics zählt Besuche und Runden, aber nur mit Zustimmung. Wer ablehnt, spielt genauso.
- Der Fortschritt wird nur auf dem Gerät gespeichert, die Bestenliste auf einem Server bei Cloudflare. Der ist auch in TypeScript geschrieben, damit Spiel und Server dieselben Regeln benutzen.

## Offene Fragen

- [ ] Wann ist die Runde vorbei: beim ersten Zombie, der dich erreicht, oder gibt es Lebenspunkte?
- [ ] Einzelne Figur oder ein wachsender Trupp?
- [ ] Pausiert das Spiel bei der Upgrade-Wahl, oder wählst du im Laufen, indem du durch eines von drei Toren steuerst?
- [ ] Endgültiger Name (Arbeitstitel: Zombie Wars)
