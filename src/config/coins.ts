// Die sechs Währungen, die man aus einer Runde mit nach Hause nimmt: wie sie heißen, woher sie kommen und wie viele es gibt.
// Jede hat genau eine Quelle, damit jede Spielsituation ihre eigene Belohnung hat.
export const COINS = {
  gear: { one: 'Zahnrad', many: 'Zahnräder', from: 'Zahnräder aus Wracks und Fässern', hint: 'Damit baust du Waffen aus.' },
  cross: { one: 'Kreuz', many: 'Kreuze', from: 'Kreuze vom schwereren Weg', hint: 'Damit hältst du länger durch.' },
  skull: { one: 'Totenschädel', many: 'Totenschädel', from: 'Ein Schädel von jedem Boss', hint: 'Damit schaltest du neue Figuren frei.' },
  blood: { one: 'Blutphiole', many: 'Blutphiolen', from: 'Blutphiolen von Elite-Zombies', hint: 'Damit richtest du mehr Schaden an.' },
  pearl: { one: 'Blaue Perle', many: 'Blaue Perlen', from: 'Perlen aus den Dornenranken', hint: 'Damit hast du mehr Glück.' },
  green: { one: 'Grüner Edelstein', many: 'Grüne Edelsteine', from: 'Edelsteine vom Kristallzombie', hint: 'Damit steigst du schneller auf.' },
};
export type Coin = keyof typeof COINS;

export const DROPS = {
  loss: 0.5, // so viel der ungesicherten geht beim Scheitern verloren, ein Boss sichert sie
  wreck: 2, // Zahnräder in einem Autowrack ...
  barrel: 1, // ... und in einem Fass
  cross: 8, // Kreuze am Anfang des ersten schwereren Wegs ...
  crossMore: 2, // ... und so viele mehr bei jeder weiteren Kreuzung
  skull: 1, // Totenschädel je Boss
  blood: 2, // Blutphiolen je Elite-Zombie
  pearl: 4, // Perlen je Ranke mit Perlen
};
