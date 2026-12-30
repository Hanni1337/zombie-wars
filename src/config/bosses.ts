// Die Bosse: wann sie kommen, was sie aushalten und was sie fallen lassen.
export const BOSSES = {
  bossEvery: 3, // jede wievielte Welle endet mit einem Boss
  bossHp: 800,
  bossHpWall: 55, // so viel mal mehr hält der zweite Boss aus
  bossHpGrow: 4.5, // danach Faktor von Boss zu Boss
  bossSpeed: 13,
  bossRush: 4, // wird bei jedem Durchlauf schneller, aber höchstens so viel mal wie zu Beginn
  bossFlow: 0.3, // Zustrom während eines Bosskampfs
  bossRed: 24, // so viele rote lässt ein Boss fallen, plus ...
  bossRedGrow: 8, // ... so viele mehr pro weiterem Boss
};

export const BOSS_NAMES = ['Der Schlachter', 'Der Totengräber', 'Der Heizer'];
