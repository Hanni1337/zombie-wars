// Hindernisse der zufälligen Straße. Jedes Bild gibt es in vier Zuständen, von heil bis kurz vor dem Zerbrechen.
import type { BlockKind } from '../config/course.ts';
import type { Block } from '../game/course.ts';
import type { GameEvent } from '../game/types.ts';
import { Pen, canvas, sprite, whiten } from './sprites.js';
import type { Renderer } from './render.ts';

const DUST: Record<BlockKind, string[]> = {
  rubble: ['#cbb084', '#a98a5e', '#e2cda0', '#80663f'], hard: ['#4a5663', '#2c343d', '#7c8b99', '#1d2329'], green: ['#8b8176', '#4be03c', '#ccff9e', '#5d564e'], red: ['#8b8176', '#ff2f55', '#ff93a4', '#5d564e'],
  crate: ['#a8794a', '#7c5732', '#c79a62'], planks: ['#8f6a42', '#6b4c2e', '#b48a58'], concrete: ['#a9aba2', '#7c807a', '#c8c9be'],
  barrel: ['#c2402c', '#ff9a4a', '#ffd58a'], wreck: ['#6b7276', '#3a3f42', '#8b5a3c', '#a3adb0'], across: ['#6b7276', '#3a3f42', '#8b5a3c', '#a3adb0'], alarm: ['#d9a13a', '#3a3f42', '#a3adb0'],
};
// Fester Zufall, damit alle Zustände eines Bildes zusammenpassen
const dice = (seed: number) => () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };

function car(p: Pen, w: number, h: number, col: string, roof: string, r: () => number, alarm: boolean) {
  p.r(1, 0, w - 2, h, col).r(0, 3, w, h - 6, col);
  p.r(2, 9, w - 4, 7, '#1a2024').r(3, 10, 6, 1, '#7b8b90').r(2, h - 11, w - 4, 5, '#1a2024');
  p.r(2, 17, w - 4, h - 29, roof).r(3, 18, w - 6, 1, '#ffffff33');
  p.r(1, 1, 4, 2, alarm ? '#ffd07a' : '#c9c2ae').r(w - 5, 1, 4, 2, alarm ? '#ffd07a' : '#4a4d4f').r(1, h - 2, 4, 2, '#8e1a22').r(w - 5, h - 2, 4, 2, '#8e1a22');
  if (alarm) return;
  for (let i = 0; i < 24; i++)
    p.r(r() * (w - 3), r() * (h - 2), 1 + r() * 3, 1 + r() * 2, r() < 0.5 ? '#6b4028' : '#4a2c1e');
}

function draw(kind: BlockKind, look: number): HTMLCanvasElement {
  const r = dice(look * 977 + kind.length * 131 + 7), pick = (a: string[]) => a[Math.floor(r() * a.length)]!;
  // Hart: dunkle Stahlplatte mit Kreuz und Nieten
  if (kind === 'hard')
    return sprite(15, 19, (p: Pen) => {
      p.r(0, 0, 15, 13, '#465260').r(0, 13, 15, 6, '#232a32').r(0, 0, 15, 1, '#8294a4').r(0, 0, 1, 13, '#6c7c8b').r(0, 12, 15, 1, '#161b20');
      p.line(2, 2, 12, 10, '#2b343d', 2).line(12, 2, 2, 10, '#2b343d', 2).line(2, 1, 12, 9, '#5f6f7e');
      for (const [x, y] of [[1, 1], [12, 1], [1, 10], [12, 10]] as const)
        p.r(x, y, 2, 2, '#b9c7d2').r(x + 1, y + 1, 1, 1, '#1b2127');
      p.r(1, 15, 13, 1, '#3b4753');
      if (look === 1) p.r(9, 6, 3, 2, '#7a4a32').r(10, 8, 1, 3, '#5c3826'); // Rost
    });
  // Weich: helle, bröckelige Ziegel mit offenen Rissen. In manchen stecken Kristalle.
  if (kind === 'rubble' || kind === 'green' || kind === 'red')
    return sprite(15, 19, (p: Pen) => {
      const base = ['#c4a679', '#bda075', '#cbb084', '#b89a70'][look]!;
      p.r(1, 1, 13, 18, base).r(0, 2, 15, 15, base).r(0, 13, 15, 5, '#8a6c45').r(1, 1, 13, 1, '#ecdab0');
      for (const [x, y, w] of [[0, 5, 15], [0, 9, 15]] as const) p.r(x, y, w, 1, '#8f7048');
      p.r(5, 2, 1, 3, '#8f7048').r(10, 6, 1, 3, '#8f7048').r(4, 10, 1, 3, '#8f7048').r(9, 14, 1, 4, '#6b5233');
      for (let i = 0; i < 4; i++) p.r(1 + r() * 11, 2 + r() * 9, 2, 1, pick(['#e8d3a4', '#dcc593', '#a98a5e']));
      const x = 4 + r() * 6; // Riss
      p.line(x, 1, x + 2, 5, '#4a3820').line(x + 2, 5, x - 1, 9, '#4a3820').line(x - 1, 9, x + 1, 12, '#4a3820').line(x + 2, 5, x + 5, 7, '#4a3820');
      if (kind !== 'rubble')
        for (const [x, y, h] of [[3, 4, 7], [8, 2, 9], [6, 9, 6], [11, 8, 5]] as const)
          p.r(x, y, 3, h, kind === 'green' ? '#35b32a' : '#c4183c').r(x, y, 1, h, kind === 'green' ? '#b6ff8c' : '#ff8fa4').r(x + 1, y - 1, 1, 1, kind === 'green' ? '#e9ffd8' : '#ffd6de');
    });
  if (kind === 'crate')
    return sprite(14, 17, (p: Pen) => {
      const c = look % 2 ? '#a8794a' : '#97703f';
      p.r(0, 0, 14, 10, c).r(0, 10, 14, 7, '#6b4a2a').r(0, 0, 14, 2, '#c79a62').r(0, 8, 14, 2, '#7c5732').r(0, 0, 2, 17, '#7c5732').r(12, 0, 2, 17, '#7c5732').line(2, 2, 11, 8, '#7c5732').r(4, 12, 6, 2, '#d8c9a2');
    });
  if (kind === 'planks')
    return sprite(30, 17, (p: Pen) => {
      p.r(3, 0, 3, 17, '#5b4028').r(24, 0, 3, 17, '#5b4028');
      for (let i = 0; i < 3; i++)
        p.line(0, 2 + i * 5 + (r() < 0.5 ? 1 : 0), 29, 2 + i * 5, i % 2 ? '#9a7348' : '#85603a', 3).r(4, 3 + i * 5, 1, 1, '#2a2018').r(25, 3 + i * 5, 1, 1, '#2a2018');
    });
  if (kind === 'concrete')
    return sprite(26, 16, (p: Pen) => {
      p.r(1, 0, 24, 6, '#b1b2a8').r(0, 6, 26, 10, '#84877f').r(1, 0, 24, 1, '#d2d3c8').r(0, 14, 26, 2, '#5c605c');
      for (let i = 0; i < 4; i++) p.line(3 + i * 6, 12, 6 + i * 6, 8, i % 2 ? '#c9c2ae' : '#a4312c', 3);
    });
  if (kind === 'barrel')
    return sprite(11, 15, (p: Pen) => {
      p.r(0, 2, 11, 12, '#b8331f').e(5, 13, 5, 1, '#7d1f14').e(5, 2, 5, 2, '#e0593c').e(5, 2, 3, 1, '#7d1f14').r(0, 6, 11, 1, '#7d1f14').r(0, 10, 11, 1, '#7d1f14').r(1, 3, 1, 10, '#ef7a58').r(4, 7, 3, 3, '#ffd23a').r(5, 7, 1, 2, '#1b1b1b');
    });
  const col = kind === 'alarm' ? ['#d9a13a', '#4f8fb0', '#c9c4b4', '#d9a13a'][look]! : ['#7b3a34', '#54666f', '#8a8570', '#3f5b4b'][look]!;
  const roof = kind === 'alarm' ? ['#e8b954', '#69a8c8', '#dedacb', '#e8b954'][look]! : ['#8f4a42', '#647881', '#9b967f', '#4d6c5a'][look]!;
  const long = sprite(20, 40, (p: Pen) => car(p, 20, 40, col, roof, r, kind === 'alarm'));
  if (kind !== 'across')
    return long;
  const [c, g] = canvas(42, 26);
  g.translate(42, 2);
  g.rotate(Math.PI / 2);
  g.drawImage(long, 0, 0);
  return c;
}

const made = new Map<string, { img: HTMLCanvasElement; lit: HTMLCanvasElement }>();
function picture(kind: BlockKind, look: number, stage: number) {
  const key = kind + look + stage;
  let m = made.get(key);
  if (!m) {
    const heil = draw(kind, look), [img, g] = canvas(heil.width, heil.height), p = new Pen(g), r = dice(look * 31 + 5);
    g.drawImage(heil, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    // Risse und Löcher, von Zustand zu Zustand mehr
    for (let i = 0; i < stage * Math.max(2, heil.width * heil.height / 170); i++) {
      let x = r() * heil.width, y = r() * heil.height;
      for (let k = 0; k < 5 + stage * 2; k++) {
        p.r(x, y, 1 + (r() < 0.3 ? 1 : 0), 1, '#15171a');
        x += (r() - 0.5) * 3;
        y += r() * 1.6;
      }
    }
    m = { img, lit: whiten(img) };
    made.set(key, m);
  }
  return m;
}

export function block(scene: Renderer, b: Block) {
  const { g, ox } = scene, stage = Math.min(3, Math.floor((1 - Math.max(0, b.hp) / b.max) * 4)), m = picture(b.kind, b.look, stage);
  const jolt = b.flash > 0 && !scene.calm ? Math.round((Math.random() - 0.5) * 2) : 0;
  const x = Math.round(b.x + ox - m.img.width / 2) + jolt, y = Math.round(b.y) - m.img.height + 1;
  g.fillStyle = 'rgba(8,10,12,.45)';
  g.fillRect(Math.round(b.x + ox - b.half) - 1, Math.round(b.y) - 1, b.half * 2 + 3, 3);
  g.drawImage(b.fuse >= 0 ? m.lit : m.img, x, y);
  if (b.flash > 0.03 && b.fuse < 0) {
    g.globalAlpha = 0.3;
    g.drawImage(m.lit, x, y);
    g.globalAlpha = 1;
  }
}

// Kristalle, Fässer und Warnblinker sieht man auch im Dunkeln.
export function glints(scene: Renderer, list: Block[]) {
  const { g, ox, t } = scene;
  for (const b of list) {
    const X = Math.round(b.x + ox), Y = Math.round(b.y - b.deep / 2);
    if (b.kind === 'green' || b.kind === 'red') {
      const n = Math.floor(t * 3 + b.x) % 4, [dx, dy] = [[-4, -8], [1, -10], [4, -4], [-1, -3]][n]!;
      g.fillStyle = b.kind === 'green' ? '#ccff9e' : '#ffb3c0';
      g.fillRect(X + dx!, Y + dy! - 1, 1, 3);
      g.fillRect(X + dx! - 1, Y + dy!, 3, 1);
    }
    if (b.ring > 0 && Math.floor(t * 6) % 2) {
      g.fillStyle = '#ffb040';
      for (const [dx, dy] of [[-10, -21], [7, -21], [-10, 14], [7, 14]] as const)
        g.fillRect(X + dx, Y + dy, 4, 3);
    }
  }
}

export function blockLights(scene: Renderer, list: Block[], add: (s: HTMLCanvasElement, x: number, y: number, a: number) => void) {
  for (const b of list) {
    const x = b.x + scene.ox, y = b.y - b.deep / 2;
    if (b.kind === 'green') add(scene.vein, x, y, 0.95);
    if (b.kind === 'red') add(scene.ember, x, y, 0.75);
    if (b.kind === 'barrel') add(scene.sparkRed, x, y, 0.5);
    if (b.ring > 0 && Math.floor(scene.t * 6) % 2) add(scene.fire, x, y, 0.9);
  }
}

// Splitter und Staub
export function shatter(scene: Renderer, e: GameEvent) {
  if (e.t !== 'chip' && e.t !== 'smash') return;
  const cols = DUST[e.kind], full = e.t === 'smash', n = full ? Math.min(46, 14 + e.half * e.deep / 9) : 2;
  if (scene.bits.length > 600) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, s = Math.random() * (full ? 85 : 45);
    const x = full ? e.x + (Math.random() - 0.5) * e.half * 2 : e.x, y = full ? e.y + (Math.random() - 0.5) * e.deep : e.y;
    scene.bits.push({ x, y: y + 4, z: 4 + Math.random() * 6, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.6, vz: 30 + Math.random() * (full ? 95 : 40), life: 1, col: cols[Math.floor(Math.random() * cols.length)]!, size: full ? 1 + Math.floor(Math.random() * 3) : 1, dry: true });
  }
  if (full) {
    // Am Boden bleiben Trümmer liegen.
    const X = e.x + scene.ox, dots = Array.from({ length: 16 }, () => [(Math.random() - 0.5) * e.half * 2.3, (Math.random() - 0.5) * e.deep * 1.2, 1 + Math.random() * 3, cols[Math.floor(Math.random() * cols.length)]!] as const);
    scene.stain(e.y, (p, d) => { for (const [dx, dy, w, c] of dots) p.r(X + dx, e.y + d + dy + 1, w, 1, '#24272a').r(X + dx, e.y + d + dy, w, 1, c); });
    if (e.kind !== 'barrel') scene.kick(e.half > 10 ? 2.5 : 1);
  }
}
