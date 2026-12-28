// Die zufällige Straße (FEATURES.course): malt jedes Stück der Straße einmal, passend zu Breite und Art, und verschiebt es dann nur noch.
import { WORLD_W } from '../config/world.ts';
import type { Kind } from '../config/course.ts';
import { PART, edges } from '../game/course.ts';
import type { Segment } from '../game/course.ts';
import { Pen, canvas } from './sprites.js';
import { CH, PAD, ground } from './tiles.ts';
import type { Chunk } from './street.ts';
const R = Math.random;
const pick = <T>(a: T[]): T => a[Math.floor(R() * a.length)]!;
const EDGE = 120; // so breit ist der gemalte Rand neben der Straße
type Out = (d: number, w: number) => number; // Abstand vom Bordstein nach außen
type Rim = 'houses' | 'alley' | 'water' | 'square' | 'ruin' | 'grown';
const RIM: Record<Kind, Rim> = { street: 'houses', jam: 'houses', slalom: 'houses', bend: 'houses', alley: 'alley', bridge: 'water', plaza: 'square', collapse: 'ruin', escape: 'grown' };

export class Road {
    w: number;
    h: number;
    ox: number;
    made = new Map<number, Chunk>();
    spare: Chunk[] = [];
    chunks: Chunk[] = [];
    asphalt: HTMLCanvasElement;
    paving: HTMLCanvasElement;
    deck: HTMLCanvasElement;
    constructor(w: number, h: number, ox: number) {
        this.w = w;
        this.h = h;
        this.ox = ox;
        this.asphalt = ground(w + 2 * PAD, [74, 79, 84], 31);
        this.paving = ground(w + 2 * PAD, [104, 98, 90], 30);
        this.deck = ground(w + 2 * PAD, [92, 90, 86], 24);
    }
    blank(): Chunk {
        const [cv, g] = canvas(this.w + 2 * PAD, CH);
        g.translate(PAD, 0);
        return { cv, g, y: 0, lamps: [], hearths: [] };
    }
    // Hält die gemalten Stücke auf dem Stand der Spiellogik.
    follow(segments: Segment[]) {
        const alive = new Set(segments.map(s => s.id));
        for (const [id, c] of this.made)
            if (!alive.has(id)) {
                this.made.delete(id);
                this.spare.push(c);
            }
        this.chunks = [];
        for (const s of segments) {
            // Erst malen, wenn es gleich ins Bild kommt. Die Mauer der Flucht ist viele Stücke lang.
            if (s.y > this.h + 4 || s.y < -PART * 2)
                continue;
            let c = this.made.get(s.id);
            if (!c) {
                c = this.spare.pop() ?? this.blank();
                this.paint(c, s);
                this.made.set(s.id, c);
            }
            c.y = s.y;
            this.chunks.push(c);
        }
    }
    top(c: Chunk): number {
        const first = this.chunks[0]!.y;
        return Math.round(first) + Math.round(c.y - first);
    }
    draw(g: CanvasRenderingContext2D) {
        for (const c of this.chunks)
            g.drawImage(c.cv, -PAD, this.top(c));
    }
    stain(y: number, draw: (p: Pen, d: number) => void) {
        for (const c of this.chunks)
            if (y > c.y - 30 && y < c.y + CH + 30)
                draw(new Pen(c.g), -this.top(c));
    }
    paint(c: Chunk, s: Segment) {
        const { g } = c, { ox } = this, p = new Pen(g), kind = s.kind, rim = RIM[kind];
        c.lamps = [];
        c.hearths = [];
        const at = (y: number) => { const [l, r] = edges(s, y); return [Math.round(l) + ox - 6, Math.round(r) + ox + 6] as const; };
        g.drawImage(kind === 'plaza' ? this.paving : kind === 'bridge' ? this.deck : this.asphalt, -PAD, 0);
        const L = s.l + ox, W = s.r - s.l, any = () => L + R() * W;
        if (kind === 'plaza') {
            // Steinplatten im Versatz
            for (let y = 0; y < CH; y += 16) {
                p.r(-PAD, y, WORLD_W + 2 * PAD, 1, '#5d584f');
                for (let x = -PAD + (y / 16 % 2) * 12; x < WORLD_W + PAD; x += 24)
                    p.r(x, y, 1, 16, '#5d584f').r(x + 1, y + 1, 22, 1, '#928a7c');
            }
        }
        else if (kind === 'bridge') {
            // Dehnungsfugen und Rost
            for (let y = 10; y < CH; y += 32)
                p.r(L - 8, y, W + 16, 3, '#2c3033').r(L - 8, y + 3, W + 16, 1, '#a8a69c');
            for (let i = 0; i < 14; i++)
                p.r(any(), R() * CH, 2 + R() * 6, 1 + R() * 3, pick(['#6b4a34', '#5a4030']));
        }
        if (kind !== 'plaza' && kind !== 'alley')
            for (let y = 6; y < CH; y += 32)
                for (let k = 0; k < 17; k++)
                    if (R() < 0.8) {
                        const [a, b] = at(y + k);
                        p.r((a + b) / 2 - 1, y + k, 3, 1, '#a9a594');
                    }
        for (let i = 0; i < 4; i++) {
            let x = any(), y = R() * CH;
            const dx = R() - 0.5;
            for (let k = 0; k < 34; k++) {
                p.r(x, y, 1, 1, '#34383d');
                x += dx + (R() - 0.5) * 2;
                y += R();
            }
        }
        for (let i = 0; i < 7; i++)
            p.r(any(), R() * CH, 2 + R() * 2, 2, pick(['#aaa693', '#7e8587', '#6c5b4b', '#b8b3a0']));
        if (kind === 'alley' || R() < 0.5) {
            const x = L + 14 + R() * (W - 28), y = 14 + R() * (CH - 28), w = 7 + R() * 11;
            p.e(x, y, w + 1, 5, '#3d454b').e(x, y, w, 4, '#66757c').r(x - w * 0.4, y - 2, w * 0.7, 1, '#b4c2c2');
        }
        if (R() < 0.5) {
            const x = any(), y = R() * CH;
            for (let i = 0; i < 26; i++)
                p.r(x + (R() - R()) * 12, y + (R() - R()) * 9, 1 + R() * 3, 1 + R() * 2, pick(['#5a1218', '#481014']));
        }
        if (kind === 'escape')
            // Wurzeln und Laub auf dem Asphalt
            for (let i = 0; i < 150; i++) {
                const x = any(), y = R() * CH;
                if (i < 16) p.line(x, y, x + (R() - 0.5) * 40, y + (R() - 0.5) * 26, pick(['#2f2419', '#3b2d1f']), 2);
                else p.r(x, y, 1 + R() * 3, 1 + R() * 2, pick(['#4b5a2a', '#3a4622', '#5e6b34', '#4a3524', '#2c3420']));
            }
        if (kind === 'collapse')
            for (let i = 0; i < 170; i++)
                p.r(any(), R() * CH, 1 + R() * 4, 1 + R() * 3, pick(['#8b8176', '#5d564e', '#a2988a', '#6e4a3c', '#46423d']));
        // Ränder: gerade gemalt, dann Zeile für Zeile an die Kante geschoben. So folgen sie jeder Kurve.
        for (const side of [-1, 1] as const) {
            const [cv, cg] = canvas(EDGE, CH), out: Out = (d, w) => side < 0 ? EDGE - d - w : d;
            this.rim(new Pen(cg), out, rim);
            for (let y = 0; y < CH; y++) {
                const [a, b] = at(y), x = side < 0 ? a - EDGE : b;
                g.drawImage(cv, 0, y, EDGE, 1, x, y, EDGE, 1);
                p.r(side < 0 ? a : b - 1, y, 1, 1, 'rgba(10,12,14,.55)');
            }
        }
        if (s.first && rim === 'water') {
            // Widerlager: Hier beginnt die Brücke.
            const [a, b] = at(CH - 5);
            p.r(a - 14, CH - 12, b - a + 28, 12, '#7f7c74').r(a - 14, CH - 12, b - a + 28, 2, '#b4b0a4').r(a - 14, CH - 2, b - a + 28, 2, '#34383b');
        }
        // Laternen am Rand, auf dem Rahmen der jeweiligen Kante
        const side = s.id % 2 ? -1 : 1;
        for (const [k, y] of kind === 'plaza' ? [[-1, 30], [1, 78]] as const : [[side, 26 + R() * 26]] as const) {
            const [a, b] = at(y), x = k < 0 ? a - 4 : b + 3;
            if (kind === 'alley') {
                p.r(x - 2, y - 2, 5, 5, '#e6b26a');
                c.lamps.push({ x: k < 0 ? a + 6 : b - 6, y, kind: 'lamp', seed: R() * 99 });
                continue;
            }
            p.r(x - 1, y, 3, 3, '#1e2225').r(k < 0 ? x : x - 13, y, 14, 2, '#24292c').r(k < 0 ? x + 12 : x - 15, y - 1, 5, 4, '#e6d9ae');
            c.lamps.push({ x: k < 0 ? x + 14 : x - 13, y, kind: 'lamp', seed: R() * 99 });
        }
        if (rim === 'houses' || rim === 'alley' || rim === 'ruin' || rim === 'grown')
            for (const k of [-1, 1])
                for (let i = 0; i < 4; i++) {
                    const y = 20 + i * 32 + R() * 12, [a, b] = at(Math.min(CH - 1, y));
                    c.hearths.push({ x: k < 0 ? a - 11 - R() * 3 : b + 11 + R() * 3, y, when: R(), seed: R() * 99 });
                }
    }
    rim(p: Pen, out: Out, rim: Rim) {
        if (rim === 'water') {
            p.r(0, 0, EDGE, CH, '#1c2b36');
            for (let i = 0; i < 170; i++)
                p.r(R() * EDGE, R() * CH, 4 + R() * 12, 1, pick(['#24394a', '#2d4759', '#16232d', '#3a5a6c']));
            p.r(out(7, 9), 0, 9, CH, '#0f181f').r(out(0, 7), 0, 7, CH, '#77746c').r(out(5, 2), 0, 2, CH, '#b0aca0').r(out(0, 1), 0, 1, CH, '#3b3e40');
            for (let y = 4; y < CH; y += 16)
                p.r(out(1, 5), y, 5, 6, '#4a4f52').r(out(1, 5), y, 5, 1, '#c4c0b2');
            return;
        }
        const walk = rim === 'alley' ? 3 : rim === 'square' ? 9 : 14;
        p.r(out(0, walk), 0, walk, CH, rim === 'alley' ? '#3e4346' : '#6d7274');
        if (rim !== 'alley') {
            for (let y = 0; y < CH; y += 12)
                p.r(out(0, walk), y, walk, 1, '#4c5154');
            p.r(out(0, 2), 0, 2, CH, '#9a9d98');
        }
        const wall = rim === 'alley' ? pick(['#5a3a32', '#4f3a36']) : pick(['#4b4240', '#3f4549', '#4a4a44']);
        p.r(out(walk, EDGE - walk), 0, EDGE - walk, CH, wall);
        if (rim === 'alley')
            // Ziegel
            for (let y = 0; y < CH; y += 5)
                for (let d = walk + (y / 5 % 2) * 4; d < EDGE; d += 9)
                    p.r(out(d, 8), y, 8, 4, pick(['#6a453b', '#5e3d35', '#734c40', '#533630']));
        p.r(out(walk, 1), 0, 1, CH, '#1c2023').r(out(walk + 1, 2), 0, 2, CH, rim === 'alley' ? '#8a6052' : '#7b7a72');
        for (let y = 5; y < CH; y += rim === 'alley' ? 42 : 21)
            for (let k = 0; k < 6; k++) {
                const x = out(walk + 8 + k * 15, 9);
                p.r(x - 1, y - 1, 11, 14, '#77756b').r(x, y, 9, 12, '#14181b');
                if (R() < 0.5)
                    p.line(x + 1, y + 8, x + 7, y + 2, '#59666b');
                if (R() < 0.35)
                    p.r(x - 1, y + 2, 11, 2, '#6b5138').r(x - 1, y + 7, 11, 2, '#5b442f');
            }
        if (rim === 'alley')
            // Regenrohr
            p.r(out(walk, 3), 0, 3, CH, '#2a2f32').r(out(walk + 1, 1), 0, 1, CH, '#6d7678');
        if (rim === 'grown')
            // Überwucherte Fassade: Ranken bis auf den Gehweg
            for (let i = 0; i < 46; i++) {
                let d = R() * R() * 62, y = R() * CH;
                const dark = R() < 0.5, dy = R() < 0.5 ? 1 : -1;
                for (let k = 0; k < 14; k++) {
                    p.r(out(d, 2), y, 2, 2, dark ? '#3a1d28' : '#4d6326');
                    if (k % 3 === 0) p.r(out(d + (R() - 0.5) * 6, 3), y, 3, 2, dark ? '#5a2c3a' : pick(['#6f8c2e', '#566f2a', '#84a236']));
                    d = Math.max(0, d + (R() - 0.45) * 4);
                    y += dy * R() * 3;
                }
            }
        if (rim === 'ruin')
            // Aufgerissene Fassade: Schutt bis auf den Gehweg
            for (let i = 0; i < 230; i++) {
                const d = R() * R() * 60;
                p.r(out(d, 2 + R() * 6), R() * CH, 2 + R() * 6, 2 + R() * 4, pick(['#8b8176', '#5d564e', '#a2988a', '#7a5145', '#3a3733', '#6b655c']));
            }
    }
}
