// Die Straße: endlose Stücke, die nach unten wandern. Blut wird direkt
// auf den Asphalt gemalt und wandert deshalb mit.
import { Pen, canvas } from './sprites.js';
import { CH, PAD, city, ground } from './tiles.ts';
import type { Lamp } from './tiles.ts';

// y: obere Kante auf dem Bildschirm. Lampen zählen von dort aus.
export interface Chunk { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; y: number; lamps: Lamp[] }

export class Street {
    w: number;
    ox: number;
    chunks: Chunk[] = [];
    asphalt: HTMLCanvasElement[];
    side: -1 | 1 = 1;
    constructor(w: number, h: number, ox: number) {
        this.w = w;
        this.ox = ox;
        this.asphalt = [0, 1].map(() => ground(w + 2 * PAD, [74, 79, 84], 31));
        for (let i = 0, n = Math.ceil(h / CH) + 2; i < n; i++)
            this.chunks.push(this.fill(this.blank(h - (i + 1) * CH)));
    }
    // Ein leeres Stück. Sein Nullpunkt ist der linke Bildschirmrand, nicht der Rand der Leinwand.
    blank(y: number): Chunk {
        const [cv, g] = canvas(this.w + 2 * PAD, CH);
        g.translate(PAD, 0);
        return { cv, g, y, lamps: [] };
    }
    fill(c: Chunk): Chunk {
        this.side = this.side < 0 ? 1 : -1;
        c.lamps = city({ g: c.g, ox: this.ox, side: this.side, asphalt: this.asphalt[Math.random() < 0.5 ? 0 : 1]! });
        return c;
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
    draw(g: CanvasRenderingContext2D) {
        for (const c of this.chunks)
            g.drawImage(c.cv, -PAD, Math.round(c.y));
    }
    // Bleibende Spuren, in Bildschirmkoordinaten
    stain(y: number, draw: (p: Pen, d: number) => void) {
        for (const c of this.chunks)
            if (y > c.y - 30 && y < c.y + CH + 30)
                draw(new Pen(c.g), -Math.round(c.y));
    }
}
