// Die Ziegelwand mit Regal über Unterschlupf und Schwarzmarkt.
import { Pen, canvas } from './sprites.js';

export function wall(): string {
  const W = 195, H = 82, [c, g] = canvas(W, H), p = new Pen(g);
  // Fester Zufall, damit die Wand bei jedem Start gleich aussieht
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  p.r(0, 0, W, H, '#15191b');
  for (let y = 0, row = 0; y < H; y += 7, row++)
    for (let x = -(row % 2) * 8; x < W; x += 16) {
      const v = rnd();
      p.r(x + 1, y + 1, 15, 6, v < 0.15 ? '#1c2224' : v < 0.6 ? '#22292b' : '#272f31').r(x + 1, y + 1, 15, 1, '#2d3638');
      if (v > 0.93) p.r(x + 4, y + 3, 6, 3, '#171c1e');
    }
  for (const [x, h] of [[20, 16], [23, 9], [164, 20], [168, 8], [161, 6]] as const)
    p.r(x, 20, 2, h, '#4a0d14').r(x, 20 + h, 2, 1, '#6a1119');
  // Lampenschein von oben
  g.globalCompositeOperation = 'lighter';
  for (let i = 7; i > 0; i--) p.e(97, 20, i * 15, i * 8, 'rgba(60,36,12,.17)');
  g.globalCompositeOperation = 'source-over';
  p.r(0, 57, W, 5, '#5d432c').r(0, 57, W, 1, '#87643f').r(0, 61, W, 1, '#2f2115').r(0, 62, W, 3, '#0c0f10');
  for (let i = 0; i < 26; i++) p.r(rnd() * W, 59, 6 + rnd() * 12, 1, '#4a3422');
  for (const x of [4, 188]) p.r(x, 62, 3, 8, '#4c5a5c').r(x, 62, 1, 8, '#7e8b8c').r(x, 68, 3, 1, '#0b0c10');
  // Unten läuft sie ins Dunkle aus.
  for (let y = 58; y < H; y++) {
    g.globalAlpha = (y - 58) / 24;
    p.r(0, y, W, 1, '#0e1113');
  }
  return c.toDataURL();
}
