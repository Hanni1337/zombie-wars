// Zombies und Figuren, die nach den ersten dazugekommen sind. Die älteren stehen in sprites.js.
import { BLOOD, BLOOD_D, BONE, look, sprite } from './sprites.js';
import type { Pen } from './sprites.js';

const FRAMES = [0, 1, 2, 3];

// Elite: zwei Köpfe größer als die Horde. Einer in Ketten, einer in kaputter Schutzausrüstung.
export function elite(i: number) {
  const skin = i ? '#8a7d86' : '#a08468', dark = i ? '#5c525c' : '#6e5844';
  return look(FRAMES.map(f => sprite(30, 32, (p: Pen) => {
    const a = [0, 1, 0, -1][f]!, y = f % 2;
    p.r(8, 22, 6, 9 - Math.max(0, a) * 2, '#2d2c30').r(16, 22, 6, 9 - Math.max(0, -a) * 2, '#2d2c30');
    p.r(7, 30 - Math.max(0, a) * 2, 7, 2, '#17171a').r(16, 30 - Math.max(0, -a) * 2, 7, 2, '#17171a');
    // Rumpf und Schultern
    p.r(7, 12 + y, 16, 12, skin).e(15, 12 + y, 12, 5, skin).r(8, 21 + y, 14, 3, '#4a4237');
    // Arme bis zu den Knien
    p.r(1, 12 + y, 5, 11 + a, skin).r(0, 21 + y + a, 6, 4, dark).r(24, 12 + y, 5, 11 - a, skin).r(24, 21 + y - a, 6, 4, dark);
    if (i) {
      p.r(8, 11 + y, 14, 11, '#343d46').r(8, 11 + y, 14, 2, '#56626c').r(11, 14 + y, 8, 4, '#20262c').r(17, 17 + y, 4, 5, BLOOD);
      p.e(3, 12 + y, 4, 3, '#56626c').e(27, 12 + y, 4, 3, '#56626c');
    } else {
      p.r(10, 14 + y, 4, 1, dark).r(16, 14 + y, 4, 1, dark).r(12, 17 + y, 6, 3, BLOOD).r(13, 18 + y, 1, 2, BONE).r(15, 18 + y, 1, 2, BONE);
      for (let k = 0; k < 7; k++) p.r(7 + k * 2.4, 10 + y + k * 1.5, 2, 2, k % 2 ? '#98a2a4' : '#59626a');
    }
    // Kopf, das Glas der Blutphiole leuchtet am Hals
    p.r(11, 2 + y, 8, 9, skin).r(10, 4 + y, 10, 5, skin);
    if (i) p.r(10, 1 + y, 10, 4, '#343d46').r(9, 4 + y, 12, 1, '#56626c');
    else p.r(11, 1 + y, 8, 1, dark).r(10, 2 + y, 2, 2, BLOOD_D);
    p.r(11, 5 + y, 3, 2, '#160d0e').r(16, 5 + y, 3, 2, '#160d0e').r(12, 8 + y, 6, 3, '#2c090c').r(13, 8 + y, 1, 1, BONE).r(16, 9 + y, 1, 1, BONE);
    p.r(13, 11 + y, 4, 3, '#e8283a').r(13, 11 + y, 1, 2, '#ffd0d0');
  })), [[-2, 26], [3, 26]], '#ff9a3a');
}
