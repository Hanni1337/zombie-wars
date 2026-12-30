// Spezialfähigkeiten: eine je Figur. Freigekauft werden sie im Unterschlupf mit Totenschädeln, alle auf einmal.
export const SPECIAL = {
  kills: 70, // so viele Kills laden sie auf ...
  killsGrow: 14, // ... plus so viele je Welle, denn später sterben mehr
  longer: 0.2, // jede Stufe nach der ersten: so viel länger ...
  stronger: 0.2, // ... und so viel mehr Schaden oder Heilung
  crowd: 12, // von selbst löst sie erst bei so vielen Zombies in der Nähe aus
  barrage: 3, // Sperrfeuer: mal so schnell
  frenzy: 1.6, // Raserei: mal so schnell ...
  furious: 2, // ... und mal so viel Schaden
  roll: 14, // Rolle: Schaden je Sekunde an allen, die im Weg stehen
  turret: 0.9, // Geschütz der Mechanikerin: Schaden je Kugel ...
  turretEvery: 0.08, // ... und Sekunden dazwischen
  blessing: 0.25, // Segen: Anteil des Lebens, der zurückkommt
  holy: 4, // ... und der Schaden an allen im Bild
  push: 330, // ... so kräftig stößt er sie zurück
};
export const ABILITIES: Record<string, { name: string; text: string; seconds: number }> = {
  guard: { name: 'Sperrfeuer', text: 'Feuert ein paar Sekunden extrem schnell', seconds: 4 },
  mechanic: { name: 'Geschütz', text: 'Stellt für ein paar Sekunden ein schweres Geschütz auf', seconds: 7 },
  drifter: { name: 'Ausweichrolle', text: 'Rollt durch die Horde und ist dabei unverwundbar', seconds: 1.8 },
  nun: { name: 'Segen', text: 'Heilt sie und stößt alle Zombies zurück', seconds: 0.6 },
  berserker: { name: 'Raserei', text: 'Wirbelt mit der Axt und macht doppelten Schaden', seconds: 4 },
};
