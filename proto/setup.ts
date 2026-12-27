// Der Straßen-Prototyp: schaltet die neue Straße ein und stellt das Balancing so, dass man sie in Ruhe testen kann.
// Nur hier stehen Werte, die nicht für das Hauptspiel gedacht sind. Muss vor main.ts geladen werden.
import { BOSSES } from '../src/config/bosses.ts';
import { FEATURES } from '../src/config/features.ts';
import { FLIGHT } from '../src/config/flight.ts';
import { PLAYER } from '../src/config/player.ts';
import * as scenery from '../src/config/scenery.ts';
import { WAVES } from '../src/config/waves.ts';
import { ZOMBIES } from '../src/config/zombies.ts';

Object.assign(FEATURES, { course: true, online: false, shelter: false, saveKey: 'nebelstadt.strasse.v1' });
FLIGHT.first = 1; // die Flucht gleich am Anfang
PLAYER.hearts = 4;
Object.assign(ZOMBIES, { walkerSpeed: 30, runnerSpeed: 56, crystalEvery: 1e9 });
Object.assign(WAVES, { waveSize: 75, waveSizeGrow: 25, pack: 14, flow: 9.5, flowGrow: 1.5, hpSteps: [1, 1.2, 1.5, 2.2, 3.2, 4.6], hpGrow: 1.42 });
Object.assign(BOSSES, { bossHpWall: 4, bossHpGrow: 2.6 });
// Die neue Straße kennt nur die Stadt, deshalb ohne die Ödnis davor. Etwas heller, damit man die Steine gut erkennt.
const light: Record<number, [number, number, number]> = { 4: [150, 146, 170], 5: [128, 142, 150], 6: [104, 122, 142], 7: [84, 100, 130] };
const city = scenery.LOOKS.filter(l => l.from >= 4).map(l => ({ ...l, from: l.from - 3, light: light[l.from] ?? l.light }));
scenery.LOOKS.splice(0, scenery.LOOKS.length, ...city);
