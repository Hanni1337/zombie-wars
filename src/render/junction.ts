// Das Bild der Y-Kreuzung und die Kamerafahrt in den neuen Weg.
//
// Beide Wege sind fertig gemalte gerade Straßen, die nur schräg gezeichnet werden. In der Drehung
// verschwindet diese Schräge für den gewählten Weg. Am Ende steht er senkrecht und wird, ohne dass
// etwas springt, zur normalen Straße: finish() malt die Reste der Kreuzung in seine Stücke hinein.
import { CROSSING, ROAD_L, ROAD_R, WORLD_W } from '../config/world.ts';
import type { Crossing } from '../game/types.ts';
import { canvas } from './sprites.js';
import type { Chunk, Street } from './street.ts';
import { CH, PAD } from './tiles.ts';
import type { Renderer } from './render.ts';

type Side = Crossing['side'];
const A = CROSSING.angle * Math.PI / 180;
const ROAD = (ROAD_R - ROAD_L) / 2 + 6, KERB = ROAD + 14; // halbe Breite ohne und mit Gehweg
const TRACK = 50; // halbe Breite der schmalen Landstraße in der Ödnis, ohne ihren ausgefransten Rand
const STEM = 160; // so viel der alten Straße dreht sich mit
const smooth = (t: number) => t * t * (3 - 2 * t);

export class Junction {
  street: Street;
  y = 0;
  side: Side = 1; // zuletzt gewählte Seite
  turned = 0; // Winkel, um den sich die Welt schon gedreht hat, im Uhrzeigersinn
  branch: Record<Side, { chunks: Chunk[]; strip: HTMLCanvasElement; g: CanvasRenderingContext2D }>;
  stem: HTMLCanvasElement | null = null; // die alte Straße, eingefroren für die Drehung
  half: number;
  long: number; // Länge der gemalten Wege
  mid: number; // Straßenmitte auf dem Bildschirm
  constructor(street: Street, h: number) {
    this.street = street;
    this.half = street.w / 2 + PAD;
    this.mid = street.ox + WORLD_W / 2;
    this.long = (Math.ceil(h / CH) + 1) * CH;
    const way = () => {
      const [strip, g] = canvas(this.half * 2, this.long);
      return { chunks: [] as Chunk[], strip, g };
    };
    this.branch = { [-1]: way(), 1: way() } as Junction['branch'];
  }

  // Pro Bild entsteht höchstens ein Stück, damit das Spiel nicht stockt. Weiter als die Kreuzung
  // schon im Bild ist, muss es noch nichts geben.
  follow(c: Crossing, horizon: number, calm: boolean) {
    this.y = Math.round(c.y);
    this.side = c.side;
    const need = Math.ceil((this.y - horizon + 40) / CH / Math.cos(A)), full = this.long / CH;
    for (let made = 0; ;) {
      const way = this.branch[1].chunks.length < this.branch[-1].chunks.length ? this.branch[1] : this.branch[-1], n = way.chunks.length;
      if (n >= full || (made > 0 && n >= need))
        break;
      const k = this.street.fill(this.street.blank(-(n + 1) * CH));
      way.chunks.push(k);
      way.g.drawImage(k.cv, 0, this.long + k.y);
      made++;
    }
    if (c.turn < 0)
      return;
    this.stem ??= this.freeze();
    // Bei reduzierter Bewegung springt das Bild einmal um, statt sich zu drehen. render blendet darüber.
    this.turned = -c.side * A * (calm ? (c.turn < 0.5 ? 0 : 1) : smooth(c.turn));
  }

  freeze(): HTMLCanvasElement {
    const [cv, g] = canvas(this.half * 2, STEM);
    for (let y = 0; y < STEM; y += CH)
      g.drawImage(this.branch[1].chunks[0]!.cv, 0, y);
    for (const c of this.street.chunks)
      g.drawImage(c.cv, 0, this.street.top(c) - this.y);
    return cv;
  }

  // Von unten nach oben: Häuser, Gehwege, Fahrbahnen. So reißt keine Hauswand die Fahrbahn des Nachbarn auf.
  paint(g: CanvasRenderingContext2D, x: number, y: number, turned: number) {
    const { half, long, branch, stem, street } = this, order: Side[] = [-this.side as Side, this.side];
    const cx = PAD + this.mid, src = (w: number): [number, number] => [Math.max(0, cx - w), Math.min(half * 2, cx + w)];
    g.save();
    g.translate(x, y);
    g.rotate(turned);
    g.fillStyle = street.place === 'waste' ? g.createPattern(street.dirt, 'repeat')! : '#23272a';
    g.fillRect(-long * 1.5, -long * 1.5, long * 3, stem ? long * 3 : long * 1.5);
    // In der Ödnis liegt neben dem schmalen Asphalt nur Staub, deshalb kommt er dort als letzte Schicht.
    const waste = street.place === 'waste';
    for (const wide of waste ? [half + 20, TRACK] : [half + 20, KERB, ROAD - 1]) {
      const [a, b] = src(wide);
      if (stem)
        g.drawImage(stem, a, 0, b - a, STEM, a - cx, 0, b - a, STEM);
      else
        for (const c of street.chunks) {
          const from = Math.max(0, this.y - street.top(c));
          if (from < CH)
            g.drawImage(c.cv, a, from, b - a, CH - from, a - cx, street.top(c) + from - this.y, b - a, CH - from);
        }
      for (const s of order) {
        g.save();
        g.rotate(s * A);
        g.drawImage(branch[s].strip, a, 0, b - a, long, a - cx, -long, b - a, long);
        g.restore();
      }
    }
    // Wo sich die Fahrbahnen überlappen, wäre sonst ein Gewirr aus Seitenlinien.
    const r = waste ? TRACK : ROAD, u = r * Math.cos(A), v = r * Math.sin(A), elbow = r * (1 - Math.cos(A)) / Math.sin(A);
    g.fillStyle = g.createPattern(street.asphalt[0]!, 'repeat')!;
    g.beginPath();
    for (const [px, py] of [[0, -r / Math.sin(A)], [u, -v], [r, elbow], [u, v], [-u, v], [-r, elbow], [-u, -v]] as const)
      g.lineTo(px, py);
    g.fill();
    g.restore();
  }

  // Punkt auf einem der Wege, along: Schritte von der Kreuzung weg, across: quer dazu
  at(s: Side, along: number, across: number, turned = this.turned): [number, number] {
    const a = s * A + turned;
    return [this.mid + across * Math.cos(a) + along * Math.sin(a), this.y + across * Math.sin(a) - along * Math.cos(a)];
  }

  // Liegt der Punkt auf der Fahrbahn einer Straße, die im Winkel a von der Kreuzung wegführt?
  onRoad(x: number, y: number, a: number): boolean {
    const dx = x - this.mid, dy = y - this.y;
    return Math.abs(dx * Math.cos(a) + dy * Math.sin(a)) < ROAD + 5 && dx * Math.sin(a) - dy * Math.cos(a) > -ROAD * Math.sin(A);
  }

  // Alles, was auf den drei Straßen steht, an seinem Platz auf dem Bildschirm. Wo zwei Straßen
  // zusammenlaufen, gibt es keinen Gehweg mehr, dort fallen Laternen und Feuer weg.
  things<T extends { x: number; y: number }>(of: (c: Chunk) => T[], turned = this.turned): T[] {
    const out: T[] = [], arms = [-A + turned, A + turned, Math.PI + turned];
    const add = (l: T, x: number, y: number, own: number) => {
      if (!arms.some((a, i) => i !== own && this.onRoad(x, y, a)))
        out.push({ ...l, x, y });
    };
    for (const s of [-1, 1] as const)
      for (const c of this.branch[s].chunks)
        for (const l of of(c))
          add(l, ...this.at(s, -c.y - l.y, l.x - this.mid, turned), s < 0 ? 0 : 1);
    for (const c of this.street.chunks)
      for (const l of of(c)) {
        const dx = l.x - this.mid, dy = c.y + l.y - this.y;
        if (dy > 0)
          add(l, this.mid + dx * Math.cos(turned) - dy * Math.sin(turned), this.y + dx * Math.sin(turned) + dy * Math.cos(turned), 2);
      }
    return out;
  }

  // Der gewählte Weg wird zur Straße.
  finish() {
    const { street, side } = this, turned = -side * A;
    this.stem ??= this.freeze();
    const lamps = this.things(c => c.lamps, turned), hearths = this.things(c => c.hearths, turned);
    const chunks = [street.blank(CH), ...this.branch[side].chunks];
    // Nur in den ersten Stücken sieht man noch etwas von der Kreuzung.
    for (const c of chunks) {
      const top = c.y === CH ? 0 : c.y;
      if (top >= -2 * CH)
        this.paint(c.g, this.mid, -top, turned);
      c.y = this.y + top;
      // Was auf einer der drei Straßen stand, gehört jetzt zu dem Stück, in dem es liegt.
      const mine = <T extends { x: number; y: number }>(list: T[]): T[] =>
        list.filter(l => l.y >= c.y && l.y < c.y + CH && l.x > -60 && l.x < street.w + 60).map(l => ({ ...l, y: l.y - c.y }));
      c.lamps = mine(lamps);
      c.hearths = mine(hearths);
    }
    street.chunks = chunks;
  }
}

// ---- Wer auf den Wegen wartet und wohin man gerade abbiegt ----
const spread = (n: number) => (n * 0.618034) % 1;

// Auf dem schwereren Weg stehen viele Zombies im Nebel, auf dem anderen nur ein paar.
function lurkers(j: Junction, c: Crossing): { x: number; y: number; look: number }[] {
  const out = [];
  for (const s of [-1, 1] as const)
    for (let i = 0, n = s === c.hard ? 14 : 2; i < n; i++) {
      const [x, y] = j.at(s, 92 + (i / n) * 130 + spread(i * 7 + 3) * 14, (spread(i + (s > 0 ? 0.3 : 0)) - 0.5) * 118);
      out.push({ x, y, look: i % 4 });
    }
  return out.sort((a, b) => a.y - b.y);
}

export function lurk(scene: Renderer, c: Crossing) {
  const { g, spr } = scene, j = scene.junction!;
  g.globalAlpha = 1 - Math.max(0, c.turn);
  for (const z of lurkers(j, c)) {
    const s = spr.walker[z.look]!.frames[0]!;
    g.fillStyle = 'rgba(8,10,12,.42)';
    g.fillRect(Math.round(z.x) - 6, Math.round(z.y) - 1, 13, 3);
    g.drawImage(s, Math.round(z.x - s.width / 2), Math.round(z.y) - s.height + 2);
  }
  g.globalAlpha = 1;
}

export function lurkEyes(scene: Renderer, c: Crossing, hz: number) {
  const { g, spr } = scene;
  g.globalAlpha = 1 - Math.max(0, c.turn);
  for (const z of lurkers(scene.junction!, c)) {
    if (z.y < hz + 12)
      continue;
    // Ab und zu blinzelt einer.
    if (!scene.calm && (scene.t * 0.4 + spread(z.x)) % 1 < 0.05)
      continue;
    const L = spr.walker[z.look]!;
    g.fillStyle = '#ff5a48';
    for (const [dx, dy] of L.eyes)
      g.fillRect(Math.round(z.x + dx) - (dx > 0 ? 1 : 0), Math.round(z.y) - dy + 1, 2, 2);
  }
  g.globalAlpha = 1;
}

// Pfeile zeigen, wohin es geht: rot auf dem schwereren Weg.
export function arrows(scene: Renderer, c: Crossing) {
  const { g } = scene, j = scene.junction!;
  if (c.turn >= 0)
    return;
  for (let i = 0; i < 3; i++) {
    const [x, y] = j.at(c.side, 40 + i * 17, 0), p = scene.calm ? 1 : 1 - ((scene.t * 1.6 - i * 0.22) % 1 + 1) % 1;
    g.save();
    g.translate(Math.round(x), Math.round(y));
    g.rotate(c.side * A);
    g.globalAlpha = 0.35 + 0.6 * p;
    g.fillStyle = c.side === c.hard ? '#ff6a5c' : '#e8dcb0';
    for (let k = 0; k < 11; k++)
      g.fillRect(-k - 2, k, 3, 4), g.fillRect(k - 1, k, 3, 4);
    g.restore();
  }
}
