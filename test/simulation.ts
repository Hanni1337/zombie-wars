// npm run sim: Wie weit kommen simulierte Spieler? Hilft nach jeder Änderung am Balancing.
// Nach Welle 9 oder 400 Sekunden bricht eine Runde ab, sonst dauert es zu lange.
// Mehr Runden: npm run sim -- 30
import { CHARACTERS } from '../src/config/player.ts';
import { COINS } from '../src/config/coins.ts';
import { COIN_IDS } from '../src/game/purse.ts';
import { median, play } from './bot.ts';

const runs = Number(process.argv[2]) || 10;
const PROGRESS: Record<string, Record<string, number>> = {
  'Erste Runde': {},
  'Etwas ausgebaut': { damage: 3, rate: 2, heart: 1 },
  'Weit ausgebaut': { damage: 7, rate: 5, heart: 2, magnet: 2, haggle: 1 },
};

for (const [name, perks] of Object.entries(PROGRESS)) {
  console.log(`\n${name}`);
  console.table(Object.fromEntries(CHARACTERS.map(c => {
    const all = Array.from({ length: runs }, (_, i) => play(c.id, perks, i + 1, { reaction: i % 2 ? 8 : 14, crystals: i % 4 === 0 }));
    const share = (n: number) => `${Math.round(all.filter(r => r.bosses >= n).length / runs * 100)} %`;
    return [c.name, {
      '1. Boss geschafft': share(1), '2. Boss geschafft': share(2), 'Ende in Welle': median(all.map(r => r.wave)),
      Level: median(all.map(r => r.level)), Sekunden: median(all.map(r => r.seconds)), ...Object.fromEntries(COIN_IDS.map(id => [COINS[id].many, median(all.map(r => r.coins[id]))])),
    }];
  })));
}
