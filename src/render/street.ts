// Die Straße: endlose Abschnitte, die nach unten wandern. Blut wird direkt
// auf den Asphalt gemalt und wandert deshalb mit.
import { ROAD_L, ROAD_R } from '../config/world.ts';
import { canvas, Pen } from './sprites.js';
const CH = 128;
const R = Math.random;
const pick = <T>(a: T[]): T => a[Math.floor(R() * a.length)]!;
export interface Lamp { x: number; y: number; kind: 'lamp' | 'fire'; seed: number }
export interface Chunk { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; y: number; lamps: Lamp[] }

export class Street {
    w: number;
    ox: number;
    chunks: Chunk[] = [];
    asphalt: HTMLCanvasElement[];
    side = 0;
    constructor(w: number, h: number, ox: number) {
        this.w = w;
        this.ox = ox;
        this.asphalt = [0, 1].map(() => this.texture());
        for (let i = 0, n = Math.ceil(h / CH) + 2; i < n; i++) {
            const [cv, g] = canvas(w, CH);
            const c: Chunk = { cv, g, y: h - (i + 1) * CH, lamps: [] };
            this.fill(c);
            this.chunks.push(c);
        }
    }
    scroll(dy: number, h: number) {
        for (const c of this.chunks)
            c.y += dy;
        for (const c of this.chunks)
            if (c.y >= h) {
                c.y = Math.min(...this.chunks.map(k => k.y)) - CH;
                this.fill(c);
            }
    }
    draw(g: CanvasRenderingContext2D) { for (const c of this.chunks)
        g.drawImage(c.cv, 0, Math.round(c.y)); }
    // Bleibende Spuren, in Bildschirmkoordinaten
    stain(y: number, draw: (p: Pen, d: number) => void) {
        for (const c of this.chunks)
            if (y > c.y - 30 && y < c.y + CH + 30)
                draw(new Pen(c.g), -Math.round(c.y));
    }
    texture() {
        const [c, g] = canvas(this.w, CH), img = g.createImageData(this.w, CH), d = img.data;
        const cell = 16, gw = Math.ceil(this.w / cell) + 2, gh = CH / cell;
        const grid = Array.from({ length: gw * gh }, R);
        for (let y = 0; y < CH; y++)
            for (let x = 0; x < this.w; x++) {
                const gx = Math.floor(x / cell), gy = Math.floor(y / cell), fx = x / cell - gx, fy = y / cell - gy;
                const at = (a: number, b: number) => grid[(b % gh) * gw + a]!;
                const big = (at(gx, gy) * (1 - fx) + at(gx + 1, gy) * fx) * (1 - fy) + (at(gx, gy + 1) * (1 - fx) + at(gx + 1, gy + 1) * fx) * fy;
                const v = Math.floor((big * 0.75 + R() * 0.42) * 4) / 4, i = (y * this.w + x) * 4;
                d[i] = 74 + v * 30;
                d[i + 1] = 79 + v * 31;
                d[i + 2] = 84 + v * 31;
                d[i + 3] = 255;
            }
        g.putImageData(img, 0, 0);
        return c;
    }
    fill(c: Chunk) {
        const { g } = c, p = new Pen(g), ox = this.ox, L = ox + ROAD_L - 6, Rr = ox + ROAD_R + 6;
        c.lamps = [];
        g.drawImage(pick(this.asphalt), 0, 0);
        // Mittelstreifen, abgefahren
        for (let y = 6; y < CH; y += 32)
            for (let k = 0; k < 17; k++)
                if (R() < 0.82)
                    p.r(ox + 93 + (R() < 0.15 ? 1 : 0), y + k, R() < 0.8 ? 3 : 2, 1, '#a9a594');
        p.r(L + 4, 0, 1, CH, '#8f8c7e').r(Rr - 5, 0, 1, CH, '#8f8c7e');
        for (let i = 0; i < 40; i++)
            p.r(pick([L + 4, Rr - 5]), R() * CH, 1, 2 + R() * 4, '#5a6064');
        // Risse
        for (let i = 0; i < 3; i++) {
            let x = L + R() * (Rr - L), y = R() * CH, dx = R() - 0.5;
            for (let k = 0; k < 34; k++) {
                p.r(x, y, 1, 1, '#34383d');
                if (R() < 0.3)
                    p.r(x + 1, y, 1, 1, '#8b9194');
                x += dx + (R() - 0.5) * 2;
                y += R();
            }
        }
        // Pfützen, Gully, Müll
        if (R() < 0.75) {
            const x = L + 14 + R() * (Rr - L - 28), y = 14 + R() * (CH - 28), w = 7 + R() * 11;
            p.e(x, y, w + 1, 5, '#3d454b').e(x, y, w, 4, '#66757c').e(x + w * 0.5, y + 2, w * 0.6, 3, '#66757c').r(x - w * 0.4, y - 2, w * 0.7, 1, '#b4c2c2');
        }
        if (R() < 0.4) {
            const x = L + 20 + R() * (Rr - L - 40), y = 20 + R() * 80;
            p.e(x, y, 6, 5, '#30353a').e(x, y, 5, 4, '#565e63');
            for (let k = -3; k <= 3; k += 2)
                p.r(x - 3, y + k, 7, 1, '#30353a');
        }
        for (let i = 0; i < 5; i++) {
            const x = L + R() * (Rr - L), y = R() * CH;
            p.r(x, y, 2 + R() * 2, 2, pick(['#aaa693', '#7e8587', '#6c5b4b', '#b8b3a0']));
        }
        if (R() < 0.35) {
            const x = L + 14 + R() * (Rr - L - 28), y = R() * CH;
            for (let i = 0; i < 26; i++)
                p.r(x + (R() - R()) * 12, y + (R() - R()) * 9, 1 + R() * 3, 1 + R() * 2, pick(['#5a1218', '#481014']));
        }
        // Gehwege und Häuserkanten
        for (const s of [-1, 1]) {
            const kerb = s < 0 ? L : Rr, out = (d: number, w: number) => s < 0 ? kerb - d - w : kerb + d;
            p.r(out(0, 14), 0, 14, CH, '#6d7274');
            for (let y = 0; y < CH; y += 12)
                p.r(out(0, 14), y, 14, 1, '#4c5154');
            p.r(out(7, 1), 0, 1, CH, '#5b6063').r(out(0, 2), 0, 2, CH, '#9a9d98').r(out(-1, 1), 0, 1, CH, '#2d3135');
            for (let i = 0; i < 16; i++)
                p.r(out(2 + R() * 10, 2), R() * CH, 1 + R() * 3, 1 + R() * 2, pick(['#4c5154', '#858a88', '#5b4b41']));
            // Fassade: Mauer mit zerbrochenen Fenstern
            const wall = pick(['#4b4240', '#3f4549', '#4a4a44']);
            p.r(out(14, 60), 0, 60, CH, wall).r(out(14, 1), 0, 1, CH, '#24282b').r(out(15, 2), 0, 2, CH, '#7b7a72');
            for (let y = 5; y < CH; y += 21)
                for (let k = 0; k < 3; k++) {
                    const x = out(21 + k * 15, 9);
                    p.r(x - 1, y - 1, 11, 14, '#77756b').r(x, y, 9, 12, '#14181b');
                    if (R() < 0.5)
                        p.line(x + 1, y + 8, x + 7, y + 2, '#59666b');
                    if (R() < 0.35)
                        p.r(x - 1, y + 2, 11, 2, '#6b5138').r(x - 1, y + 7, 11, 2, '#5b442f');
                }
        }
        // Laterne, abwechselnd links und rechts
        this.side ^= 1;
        const s = this.side ? -1 : 1, lx = s < 0 ? L - 5 : Rr + 4, ly = 34 + R() * 20;
        if (R() < 0.75) {
            p.r(lx - 1, ly, 3, 3, '#1e2225').r(s < 0 ? lx : lx - 13, ly, 14, 2, '#24292c').r(s < 0 ? lx + 12 : lx - 15, ly - 1, 5, 4, '#e6d9ae');
            c.lamps.push({ x: s < 0 ? lx + 14 : lx - 13, y: ly, kind: 'lamp', seed: R() * 99 });
        }
        // Wrack, Feuertonne oder Absperrung am Rand gegenüber
        const wx = s < 0 ? Rr - 3 : L + 4, wy = 56 + R() * 22, roll = R();
        if (roll < 0.55)
            this.wreck(p, wx - 10 - s * -4, wy, pick(['#7b3a34', '#54666f', '#8a8570', '#3f4b46']));
        else if (roll < 0.85) {
            p.e(wx, wy + 5, 5, 3, '#26201f').r(wx - 4, wy - 5, 9, 10, '#5c3a2c').r(wx - 4, wy - 2, 9, 1, '#3a241c').e(wx, wy - 5, 4, 2, '#ffb45a').r(wx - 1, wy - 9, 2, 4, '#ff8a3a');
            c.lamps.push({ x: wx, y: wy - 5, kind: 'fire', seed: R() * 99 });
        }
        else
            for (let k = 0; k < 3; k++)
                p.r(wx - 8, wy + k * 9, 17, 4, k % 2 ? '#a4312c' : '#c9c2ae').r(wx - 8, wy + 4 + k * 9, 17, 1, '#2a2d30');
    }
    wreck(p: Pen, x: number, y: number, col: string) {
        p.r(x - 1, y - 1, 22, 42, '#1d2023').r(x, y, 20, 40, col).r(x + 2, y - 2, 16, 2, col);
        p.r(x + 2, y + 9, 16, 7, '#1a2024').r(x + 3, y + 10, 6, 1, '#7b8b90').r(x + 2, y + 29, 16, 5, '#1a2024');
        p.r(x + 2, y + 17, 16, 11, '#00000033').r(x, y + 1, 3, 3, '#c9c2ae').r(x + 17, y + 1, 3, 3, '#3a3d3f');
        p.r(x - 2, y + 5, 2, 7, '#101214').r(x + 20, y + 5, 2, 7, '#101214').r(x - 2, y + 28, 2, 7, '#101214').r(x + 20, y + 28, 2, 7, '#101214');
        for (let i = 0; i < 26; i++)
            p.r(x + R() * 18, y + R() * 38, 1 + R() * 3, 1 + R() * 2, pick(['#6b4028', '#4a2c1e', '#00000040']));
        if (R() < 0.6)
            p.r(x + 6, y + 13, 5, 14, '#7a1019').r(x + 7, y + 24, 2, 9, '#5a0c13');
    }
}
