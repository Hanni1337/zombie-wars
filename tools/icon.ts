// Malt das App-Icon und schreibt es in allen Größen nach public/icons/.
// Aufruf: npm run icon
// Gemalt wird auf 64 x 64 Pixeln, jede Größe ist ein ganzes Vielfaches davon, sonst würden die Pixel matschig.
// Android schneidet Icons rund oder oval zu. Alles Wichtige liegt deshalb im Kreis mit Radius 25 um die Mitte.
import { mkdirSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

const N = 64;
type Color = readonly [number, number, number];
const hex = (s: string): Color => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const pixels: Color[] = Array.from({ length: N * N }, () => hex('#000000'));
const inside = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < N && y < N;

function dot(x: number, y: number, color: string): void {
  if (inside(x, y))
    pixels[y * N + x] = hex(color);
}
function rect(x: number, y: number, w: number, h: number, color: string): void {
  for (let j = y; j < y + h; j++)
    for (let i = x; i < x + w; i++)
      dot(i, j, color);
}
// Mischt eine Farbe über das, was schon da ist, für Glut und Nebel.
function tint(x: number, y: number, color: string, amount: number): void {
  if (!inside(x, y) || amount <= 0)
    return;
  const under = pixels[y * N + x]!, over = hex(color), a = Math.min(1, amount);
  pixels[y * N + x] = [0, 1, 2].map(k => Math.round(under[k]! + (over[k]! - under[k]!) * a)) as unknown as Color;
}
// Bild aus Buchstaben: jeder Buchstabe ist eine Farbe, ein Punkt bleibt durchsichtig.
function stamp(x: number, y: number, rows: string[], colors: Record<string, string>): void {
  rows.forEach((row, j) => [...row].forEach((c, i) => {
    if (c !== '.')
      dot(x + i, y + j, colors[c]!);
  }));
}
const dist = (x: number, y: number, cx: number, cy: number): number => Math.hypot(x - cx, y - cy);

// ---- Himmel: blutrot wie ab Welle 15, dahinter ein großer Mond ----
const SKY = ['#2a0a12', '#3d0d16', '#56111a', '#74161f', '#962026', '#b5322c'];
for (let y = 0; y < N; y++)
  for (let x = 0; x < N; x++) {
    // Raster statt Verlauf: zwei Farben im Schachbrett ergeben die Zwischenstufe.
    const t = y / 50 * (SKY.length - 1), step = Math.floor(t), odd = (x + y) % 2 === 0;
    dot(x, y, SKY[Math.min(SKY.length - 1, step + (t - step > 0.6 && odd ? 1 : 0))]!);
  }
const MOON = { x: 31.5, y: 27.5, r: 23.5 };
for (let y = 0; y < N; y++)
  for (let x = 0; x < N; x++) {
    const d = dist(x, y, MOON.x, MOON.y);
    if (d < MOON.r)
      dot(x, y, d > MOON.r - 1.6 ? '#e9a45c' : dist(x, y, MOON.x - 2, MOON.y - 3) > MOON.r - 2.5 ? '#f0bd72' : '#f8dc9a');
    else if (d < MOON.r + 4)
      tint(x, y, '#ff7a4a', 0.34);
    else if (d < MOON.r + 8 && (x + y) % 2 === 0)
      tint(x, y, '#ff7a4a', 0.2);
  }

// ---- Häuser als Umriss ----
const ROOFS: [number, number, number][] = [[0, 34, 5], [5, 39, 4], [9, 31, 6], [49, 33, 5], [54, 38, 4], [58, 30, 6]];
for (const [x, y, w] of ROOFS)
  rect(x, y, w, N - y, '#1a0a10');
for (const [x, y] of [[2, 38], [11, 35], [11, 41], [51, 37], [60, 34], [60, 40]] as const)
  rect(x, y, 2, 2, '#ffb040');
rect(12, 27, 1, 4, '#1a0a10');
rect(61, 25, 1, 5, '#1a0a10');

// ---- Zombie: Schultern, Hals, Kopf ----
const SKIN = ['#2f3d30', '#4a5e45', '#6c8560', '#91ab7c', '#b7cd98'];
const LINE = '#12100f';
type Shape = (x: number, y: number) => boolean;
const oval = (cx: number, cy: number, rx: number, ry: number): Shape => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
const skull = oval(31.5, 26, 16.6, 15.5), cheeks = oval(31.5, 32, 15.6, 10);
const jaw: Shape = (x, y) => y >= 34 && y <= 51 && Math.abs(x - 31.5) <= 13 - Math.max(0, y - 46) * 0.9;
const ears: Shape = (x, y) => y >= 27 && y <= 34 && Math.abs(x - 31.5) <= 18.5 - Math.abs(y - 30) * 0.4;
const head: Shape = (x, y) => skull(x, y) || cheeks(x, y) || jaw(x, y) || ears(x, y);
const body: Shape = (x, y) => y >= 50 && Math.abs(x - 31.5) <= 13 + (y - 50) * 2.4;

function paint(shape: Shape, color: (x: number, y: number) => string): void {
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      if (shape(x, y))
        dot(x, y, color(x, y));
      else if (shape(x - 1, y) || shape(x + 1, y) || shape(x, y - 1) || shape(x, y + 1))
        dot(x, y, LINE);
}
paint(body, (x, y) => y < 51 + Math.abs(x - 31.5) / 3 ? '#3b2329' : '#27151b');
paint(head, (x, y) => {
  // Licht von links oben, in fünf festen Stufen
  const light = -((x - 31.5) / 17) * 0.55 - ((y - 31) / 20) * 0.6;
  return SKIN[Math.max(0, Math.min(4, Math.round(2.3 + light * 2.3)))]!;
});

// Zottelige Haare, am Scheitel ausgerissen
const HAIR = '#241a1c', HAIR_L = '#46302e';
[7, 8, 6, 5, 3, 4, 5, 3, 0, 0, 0, 0, 2, 3, 3, 4, 3, 5, 4, 6, 5, 8, 6, 9, 7, 10].forEach((len, i) => {
  const x = 19 + i;
  let top = 0;
  while (!head(x, top)) top++;
  if (len)
    rect(x, top - 1, 1, len + 1, HAIR), rect(x, top, 1, Math.min(2, len), i < 12 ? HAIR_L : HAIR);
});
// Offene Stelle am Scheitel
stamp(26, 11, ['.rrrrr.', 'rppppRr', '.rpPpr.', '..rrr..'], { r: '#7a0f1a', R: '#a01724', p: '#d9596a', P: '#f08a94' });

// ---- Augen ----
const socket = (cx: number, cy: number, rx: number, ry: number): void => {
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      if (oval(cx, cy, rx, ry)(x, y))
        dot(x, y, '#170d0f');
      else if (oval(cx, cy, rx + 1.3, ry + 1.3)(x, y))
        dot(x, y, SKIN[0]!);
};
socket(23.5, 28.5, 5.4, 5);
stamp(21, 26, ['.yyyy.', 'yywwyy', 'ywwwwy', 'yywwyy', '.yyyy.'], { y: '#ffc94a', w: '#fffbe0' });
socket(39.5, 28, 6, 6.2);
// Statt des rechten Auges steckt ein roter Kristall im Schädel, die Beute aus dem Spiel.
stamp(34, 18, [
  '.....hh.....',
  '....hhLl....',
  '....hhLl....',
  '...hhhLll...',
  '...hhLLll...',
  '..hhhLLlll..',
  '..hhWLLlll..',
  '.hhWWLLllll.',
  '.hhWLLLlldd.',
  '.hhhLLLlldd.',
  '.lhhLLLlddd.',
  '..lhLLLldd..',
  '..llLLlldd..',
  '...lLLldd...',
  '...llLldd...',
  '....lldd....',
  '....lldd....',
  '.....ld.....',
], { h: '#ff93a4', W: '#ffffff', L: '#ff2f55', l: '#d3143c', d: '#8c0a2a' });
for (let y = 0; y < N; y++)
  for (let x = 0; x < N; x++) {
    const d = dist(x, y, 39.5, 27);
    if (head(x, y) && d > 7 && d < 12)
      tint(x, y, '#ff2f55', 0.3 * (12 - d) / 5);
  }
// Zornige Braue über dem gelben Auge
for (let i = 0; i < 11; i++)
  rect(18 + i, 21 + Math.floor(i / 3), 1, 3, i < 5 ? '#3a4a36' : '#2a3528');

// ---- Nase und Maul ----
stamp(29, 33, ['..kk..', '.kkkk.', '.k..k.'], { k: '#170d0f' });
const mouth: Shape = (x, y) => y >= 38 && y <= 48 && Math.abs(x - 31.5) <= 10.6 - Math.max(0, y - 45) * 1.6 - Math.max(0, 39 - y) * 1.2;
paint(mouth, (_x, y) => y > 44 ? '#6b0d18' : '#2a060b');
const TOOTH = { b: '#f3e7c2', s: '#c2ad80' };
stamp(22, 38, [
  '.bbs.bbbs.bbs.bbs...',
  '.bbs.bbbs.bbs.bbs.b.',
  '.bbs.bbbs.bs..bbs.b.',
  '..b..bbs...s...bs.b.',
  '.....bs.........s...',
], TOOTH);
stamp(24, 44, [
  '..b.....bb......',
  '.bbs....bbs..bb.',
  '.bbs.bb.bbs..bbs',
  '.bbs.bbsbbs.bbs.',
], TOOTH);
// Blut, das vom Maul tropft
for (const [x, y, h] of [[24, 48, 6], [25, 49, 3], [30, 49, 8], [31, 49, 5], [36, 49, 4], [39, 47, 9], [40, 47, 5]] as const)
  rect(x, y, 1, h, '#c01628');
for (const [x, y] of [[24, 53], [30, 56], [39, 55]] as const)
  dot(x, y, '#ff5a5a');
// Genähter Riss auf der Wange
for (const [x, y] of [[17, 36], [18, 37], [19, 38], [20, 39]] as const)
  dot(x, y, '#5c0a12');
for (const [x, y] of [[18, 35], [16, 37], [20, 37], [18, 39]] as const)
  dot(x, y, '#1c1512');

// ---- Nebel am Boden ----
for (let y = 52; y < N; y++)
  for (let x = 0; x < N; x++) {
    const wave = 57 + Math.round(1.6 * Math.sin(x / 5) + Math.sin(x / 2.3 + 1));
    if (y >= wave)
      tint(x, y, '#c8504a', y > wave + 2 ? 0.5 : 0.25);
  }

// ---- PNG schreiben, ohne Zusatzpaket ----
function png(size: number): Buffer {
  const k = size / N;
  if (!Number.isInteger(k))
    throw new Error(`${size} ist kein Vielfaches von ${N}`);
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      raw.set(pixels[Math.floor(y / k) * N + Math.floor(x / k)]!, y * (size * 3 + 1) + 1 + x * 3);
  const chunk = (type: string, data: Buffer): Buffer => {
    const out = Buffer.alloc(data.length + 12);
    out.writeUInt32BE(data.length, 0);
    out.write(type, 4, 'latin1');
    data.copy(out, 8);
    out.writeUInt32BE(crc32(out.subarray(4, data.length + 8)), data.length + 8);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2, 0, 0, 0], 8); // 8 Bit je Farbe, RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
const folder = new URL('../public/icons/', import.meta.url);
mkdirSync(folder, { recursive: true });
for (const size of [64, 192, 512])
  writeFileSync(new URL(`icon-${size}.png`, folder), png(size));
