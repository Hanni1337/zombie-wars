// npm run sim: Wie weit kommen simulierte Spieler? Hilft nach jeder Änderung am Balancing.
// Nach Welle 15 oder 700 Sekunden bricht eine Runde ab, sonst dauert es zu lange.
// Mehr Runden: npm run sim -- 30
import { CHARACTERS } from '../src/config/player.ts';
import { COINS } from '../src/config/coins.ts';
import { COIN_IDS } from '../src/game/purse.ts';
import { PROFILES, median, play } from './bot.ts';

const runs = Number(process.argv[2]) || 6;

for (const [name, perks] of Object.entries(PROFILES)) {
  console.log(`\n${name}`);
  console.table(Object.fromEntries(CHARACTERS.map(c => {
    const all = Array.from({ length: runs }, (_, i) => play(c.id, perks, i + 1, { reaction: i % 2 ? 8 : 14, crystals: i % 4 === 0, maxWave: 15, maxSeconds: 700 }));
    const share = (n: number) => `${Math.round(all.filter(r => r.bosses >= n).length / runs * 100)} %`;
    return [c.name, {
      '1. Boss geschafft': share(1), '2. Boss geschafft': share(2), 'Ende in Welle': median(all.map(r => r.wave)),
      Level: median(all.map(r => r.level)), Sekunden: median(all.map(r => r.seconds)), ...Object.fromEntries(COIN_IDS.map(id => [COINS[id].many, median(all.map(r => r.coins[id]))])),
    }];
  })));
}
