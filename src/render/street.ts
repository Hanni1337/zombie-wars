// Die Straße: endlose Stücke, die nach unten wandern. Blut wird direkt
// auf den Asphalt gemalt und wandert deshalb mit.
import { Pen, canvas } from './sprites.js';
import type { Place } from '../game/scenery.ts';
import { CH, PAD, checkpoint, city, ground, hearths, waste } from './tiles.ts';
import type { Hearth, Lamp } from './tiles.ts';

// y: obere Kante auf dem Bildschirm. Lampen zählen von dort aus.
export interface Chunk { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; y: number; lamps: Lamp[]; hearths: Hearth[] }

export class Street {
    w: number;
    ox: number;
    chunks: Chunk[] = [];
    asphalt: HTMLCanvasElement[];
    dirt: HTMLCanvasElement;
    place: Place = 'city'; // was als Nächstes aus dem Nebel kommt
    border = false; // davor noch der Kontrollpunkt
    side: -1 | 1 = 1;
    constructor(w: number, h: number, ox: number) {
        this.w = w;
        this.ox = ox;
        this.asphalt = [0, 1].map(() => ground(w + 2 * PAD, [74, 79, 84], 31));
        this.dirt = ground(w + 2 * PAD, [116, 94, 70], 46);
        for (let i = 0, n = Math.ceil(h / CH) + 2; i < n; i++)
            this.chunks.push(this.fill(this.blank(h - (i + 1) * CH)));
    }
    // Ein leeres Stück. Sein Nullpunkt ist der linke Bildschirmrand, nicht der Rand der Leinwand.
    blank(y: number): Chunk {
        const [cv, g] = canvas(this.w + 2 * PAD, CH);
        g.translate(PAD, 0);
        return { cv, g, y, lamps: [], hearths: [] };
    }
    fill(c: Chunk): Chunk {
        this.side = this.side < 0 ? 1 : -1;
        c.hearths = this.border || this.place === 'waste' ? [] : hearths(this.ox);
        const paint = this.border ? checkpoint : this.place === 'waste' ? waste : city;
        this.border = false;
        c.lamps = paint({ g: c.g, ox: this.ox, side: this.side, asphalt: this.asphalt[Math.random() < 0.5 ? 0 : 1]!, dirt: this.dirt });
        return c;
    }
    // Ohne Übergang: Die ganze Straße gehört sofort zum neuen Ort.
    settle(place: Place) {
        this.place = place;
        this.border = false;
        for (const c of this.chunks)
            this.fill(c);
    }
    // Mit Übergang: Der neue Ort kommt hinter dem Horizont hervor, zuerst der Kontrollpunkt.
    approach(place: Place, horizon: number) {
        if (place === this.place)
            return;
        this.border = place === 'city';
        this.place = place;
        for (const c of this.chunks.filter(k => k.y + CH < horizon).sort((a, b) => b.y - a.y))
            this.fill(c);
    }
    // Stücke unter dem Bild bleiben noch eine Weile liegen: Bei der Flucht fährt die Kamera zurück und zeigt sie wieder.
    scroll(dy: number, h: number) {
        for (const c of this.chunks)
            c.y += dy;
        for (;;) {
            const top = Math.min(...this.chunks.map(k => k.y));
            if (top <= -CH)
                break;
            const old = this.chunks.findIndex(k => k.y >= h * 1.45), c = old < 0 ? this.blank(0) : this.chunks[old]!;
            if (old < 0)
                this.chunks.push(c);
            c.y = top - CH;
            this.fill(c);
        }
    }
    // Ganze Pixel für alle Stücke gemeinsam. Einzeln gerundet klafft zwischen zweien manchmal eine Zeile.
    top(c: Chunk): number {
        const first = this.chunks[0]!.y;
        return Math.round(first) + Math.round(c.y - first);
    }
    draw(g: CanvasRenderingContext2D) {
        for (const c of this.chunks)
            g.drawImage(c.cv, -PAD, this.top(c));
    }
    // Bleibende Spuren, in Bildschirmkoordinaten
    stain(y: number, draw: (p: Pen, d: number) => void) {
        for (const c of this.chunks)
            if (y > c.y - 30 && y < c.y + CH + 30)
                draw(new Pen(c.g), -this.top(c));
    }
}
