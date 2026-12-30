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

// Schatzzombie: schleppt eine Truhe voller Kristalle auf dem Bauch.
export const treasure = () => look(FRAMES.map(f => sprite(22, 24, (p: Pen) => {
  const a = [0, 1, 0, -1][f]!, y = f % 2, skin = '#9fa57f';
  p.r(6, 17, 4, 6 - Math.max(0, a) * 2, '#3b3a36').r(12, 17, 4, 6 - Math.max(0, -a) * 2, '#3b3a36').r(5, 22 - Math.max(0, a) * 2, 5, 1, '#1a1a1c').r(12, 22 - Math.max(0, -a) * 2, 5, 1, '#1a1a1c');
  p.r(5, 9 + y, 12, 9, '#5a4668').r(7, 1 + y, 8, 8, skin).r(6, 3 + y, 10, 4, skin).r(6, 0 + y, 10, 2, '#e2b45c').r(7, -1 + y, 2, 1, '#e2b45c').r(13, -1 + y, 2, 1, '#e2b45c');
  p.r(8, 4 + y, 2, 2, '#1c1d1a').r(12, 4 + y, 2, 2, '#1c1d1a').r(8, 7 + y, 6, 1, '#2a0b0d');
  p.r(3, 11 + y, 16, 7, '#8a5a2c').r(3, 11 + y, 16, 2, '#b97a3a').r(9, 12 + y, 4, 4, '#ffd58a').r(3, 14 + y, 16, 1, '#5b3a1c');
  for (const [x, c] of [[4, '#ff2f55'], [7, '#ff93a4'], [11, '#ff2f55'], [15, '#ff93a4']] as const) p.r(x, 9 + y, 3, 2, c);
  p.r(1, 11 + y, 3, 5, skin).r(18, 11 + y, 3, 5, skin);
})), [[-2, 19], [3, 19]], '#ffd58a');

// ---- Figuren, von hinten. bare: ohne Waffe in der Hand, für die Flucht ----
// Mechanikerin: rotes Kopftuch, Zopf, Latzhose, Schraubenschlüssel am Gürtel
export function mechanic(bare = false): HTMLCanvasElement[] {
  const skin = '#d0a080', overall = '#4a6a86', shirt = '#c98a3a', hair = '#5a3420';
  return FRAMES.map(f => sprite(18, 25, (p: Pen) => {
    const a = [1, 0, -1, 0][f]!, y = f % 2;
    p.r(5, 18, 3, 6 - Math.max(0, a) * 2, '#3d5970').r(10, 18, 3, 6 - Math.max(0, -a) * 2, '#3d5970');
    p.r(5, 23 - Math.max(0, a) * 2, 3, 1, '#17181b').r(10, 23 - Math.max(0, -a) * 2, 3, 1, '#17181b');
    if (!bare) p.r(12, 1 + y, 3, 6, '#e2a23a').r(12, 1 + y, 1, 6, '#ffd58a').r(13, 0 + y, 1, 2, '#c9d0d2').r(12, 6 + y, 2, 4, '#59626a');
    p.r(5, 10 + y, 8, 6, shirt).r(5, 12 + y, 8, 7, overall).r(6, 9 + y, 1, 4, overall).r(11, 9 + y, 1, 4, overall).r(5, 15 + y, 8, 2, '#6b4a30').r(8, 15 + y, 2, 2, '#e2b45c');
    p.r(3, 10 + y, 2, 5, shirt).r(3, 15 + y, 2, 2, skin).r(13, 8 + y, 2, 4, shirt).r(12, 7 + y, 2, 2, skin);
    p.r(2, 14 + y, 1, 5, '#98a2a4').r(1, 13 + y, 3, 1, '#98a2a4').r(1, 12 + y, 1, 1, '#98a2a4').r(3, 12 + y, 1, 1, '#98a2a4');
    p.r(6, 3 + y, 6, 6, hair).r(5, 4 + y, 8, 3, hair).r(5, 3 + y, 8, 2, '#c21f2c').r(6, 2 + y, 6, 1, '#c21f2c').r(4 - Math.abs(a), 4 + y, 2, 2, '#c21f2c');
    p.r(8 + a, 9 + y, 3, 5, '#7a4a2c').r(9 + a, 14 + y, 1, 1, '#7a4a2c').r(8, 8 + y, 3, 1, '#e2b45c');
  }));
}
// Nonne: Schleier mit weißem Rand, goldenes Kreuz auf dem Rücken, Weihwasser in der Hand
export function nun(bare = false): HTMLCanvasElement[] {
  const habit = '#3d4356', dark = '#2c3142', veil = '#4a5168', skin = '#e0b89a';
  return FRAMES.map(f => sprite(18, 25, (p: Pen) => {
    const a = [1, 0, -1, 0][f]!, y = f % 2;
    p.r(5, 23 - Math.max(0, a), 3, 1, '#17181b').r(10, 23 - Math.max(0, -a), 3, 1, '#17181b');
    p.r(4, 17, 10, 5, habit).r(3 + Math.min(0, a), 19, 12, 4, habit).r(6 + a, 18, 1, 5, dark).r(11 + a, 18, 1, 5, dark);
    p.r(5, 10 + y, 8, 8, habit).r(3, 10 + y, 2, 6, habit).r(3, 16 + y, 2, 2, skin).r(3, 15 + y, 2, 1, BONE).r(13, 8 + y, 2, 5, habit).r(13, 7 + y, 2, 1, BONE).r(13, 5 + y, 2, 2, skin);
    if (!bare) p.r(13, 1 + y, 3, 4, '#5aa9e6').r(14, 0 + y, 1, 1, '#6b4a30').r(13, 2 + y, 1, 2, '#e4f6ff');
    p.r(5, 3 + y, 8, 7, veil).r(6, 2 + y, 6, 1, veil).r(4, 6 + y, 10, 7, veil).r(5 - a, 13 + y, 8, 2, veil).r(4, 3 + y, 1, 4, '#f3ead0').r(13, 3 + y, 1, 2, '#f3ead0').r(5, 2 + y, 1, 1, '#f3ead0').r(12, 2 + y, 1, 1, '#f3ead0');
    p.r(8, 7 + y, 2, 7, '#ffc24a').r(6, 9 + y, 6, 2, '#ffc24a').r(5, 16 + y, 8, 1, BONE);
  }));
}

// ---- Geräte ----
export const turret = (): HTMLCanvasElement => sprite(13, 13, (p: Pen) => p.line(6, 7, 1, 12, '#7e868b').line(6, 7, 11, 12, '#7e868b').r(6, 7, 1, 5, '#7e868b').r(3, 3, 7, 5, '#59626a').r(3, 3, 7, 1, '#98a2a4').r(5, 0, 1, 4, '#c9d0d2').r(7, 0, 1, 4, '#c9d0d2').r(5, 5, 3, 1, '#ff4a3a'));
// Krähe von oben, Flügel auf und ab
export const crow = (): HTMLCanvasElement[] => [0, 1].map(f => sprite(13, 8, (p: Pen) => {
  p.r(5, 2, 3, 5, '#2e3444').r(6, 1, 1, 1, '#4f5970').r(6, 7, 1, 1, '#e2b45c');
  if (f) p.line(5, 3, 0, 0, '#3c4456', 2).line(7, 3, 11, 0, '#3c4456', 2);
  else p.line(5, 3, 0, 5, '#3c4456', 2).line(7, 3, 11, 5, '#3c4456', 2);
}));
export const flask = (): HTMLCanvasElement => sprite(5, 7, (p: Pen) => p.r(2, 0, 1, 2, '#6b4a30').r(0, 2, 5, 5, '#5aa9e6').r(1, 3, 1, 2, '#e4f6ff'));
