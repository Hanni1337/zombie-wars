// Ein Stück Straße mit seinen Rändern, einmal gemalt und dann nur noch verschoben.
// x zählt in Bildschirmpixeln, links und rechts ragt jedes Stück um PAD über den Bildschirm hinaus.
import { ROAD_L, ROAD_R } from '../config/world.ts';
import { canvas, Pen } from './sprites.js';

export const CH = 128; // Höhe eines Stücks
export const PAD = 64; // sieht man nur an Kreuzungen, wenn sich die Straße dreht
const R = Math.random;
const pick = <T>(a: T[]): T => a[Math.floor(R() * a.length)]!;

export interface Lamp { x: number; y: number; kind: 'lamp' | 'fire'; seed: number }

// Stelle an einer Hauswand, an der es brennen kann. Sie brennt, sobald mehr als dieser Anteil der Häuser brennt.
export interface Hearth { x: number; y: number; when: number; seed: number }

export interface Plot {
    g: CanvasRenderingContext2D;
    ox: number;
    side: -1 | 1; // auf dieser Seite steht die Laterne
    asphalt: HTMLCanvasElement;
    dirt: HTMLCanvasElement;
}

// Fleckiger Boden aus grobem Rauschen, von oben nach unten nahtlos. base ist die dunkelste Farbe.
export function ground(w: number, base: [number, number, number], spread: number): HTMLCanvasElement {
    const [c, g] = canvas(w, CH), img = g.createImageData(w, CH), d = img.data;
    const cell = 16, gw = Math.ceil(w / cell) + 2, gh = CH / cell;
    const grid = Array.from({ length: gw * gh }, R);
    for (let y = 0; y < CH; y++)
        for (let x = 0; x < w; x++) {
            const gx = Math.floor(x / cell), gy = Math.floor(y / cell), fx = x / cell - gx, fy = y / cell - gy;
            const at = (a: number, b: number) => grid[(b % gh) * gw + a]!;
            const big = (at(gx, gy) * (1 - fx) + at(gx + 1, gy) * fx) * (1 - fy) + (at(gx, gy + 1) * (1 - fx) + at(gx + 1, gy + 1) * fx) * fy;
            const v = Math.floor((big * 0.75 + R() * 0.42) * 4) / 4, i = (y * w + x) * 4;
            for (let n = 0; n < 3; n++)
                d[i + n] = base[n]! + v * spread;
            d[i + 3] = 255;
        }
    g.putImageData(img, 0, 0);
    return c;
}

// Verlassene Stadt: Asphalt, Gehwege, Hausfassaden, dazu Laternen, Wracks und Feuertonnen
export function city({ g, ox, side, asphalt }: Plot): Lamp[] {
    const p = new Pen(g), L = ox + ROAD_L - 6, Rr = ox + ROAD_R + 6, lamps: Lamp[] = [];
    g.drawImage(asphalt, -PAD, 0);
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
        p.r(out(14, 90), 0, 90, CH, wall).r(out(14, 1), 0, 1, CH, '#24282b').r(out(15, 2), 0, 2, CH, '#7b7a72');
        for (let y = 5; y < CH; y += 21)
            for (let k = 0; k < 5; k++) {
                const x = out(21 + k * 15, 9);
                p.r(x - 1, y - 1, 11, 14, '#77756b').r(x, y, 9, 12, '#14181b');
                if (R() < 0.5)
                    p.line(x + 1, y + 8, x + 7, y + 2, '#59666b');
                if (R() < 0.35)
                    p.r(x - 1, y + 2, 11, 2, '#6b5138').r(x - 1, y + 7, 11, 2, '#5b442f');
            }
    }
    // Laterne, abwechselnd links und rechts
    const s = side, lx = s < 0 ? L - 5 : Rr + 4, ly = 34 + R() * 20;
    if (R() < 0.75) {
        p.r(lx - 1, ly, 3, 3, '#1e2225').r(s < 0 ? lx : lx - 13, ly, 14, 2, '#24292c').r(s < 0 ? lx + 12 : lx - 15, ly - 1, 5, 4, '#e6d9ae');
        lamps.push({ x: s < 0 ? lx + 14 : lx - 13, y: ly, kind: 'lamp', seed: R() * 99 });
    }
    // Wrack, Feuertonne oder Absperrung am Rand gegenüber
    const wx = s < 0 ? Rr - 3 : L + 4, wy = 56 + R() * 22, roll = R();
    if (roll < 0.55)
        wreck(p, wx - 10 - s * -4, wy, pick(['#7b3a34', '#54666f', '#8a8570', '#3f4b46']));
    else if (roll < 0.85) {
        p.e(wx, wy + 5, 5, 3, '#26201f').r(wx - 4, wy - 5, 9, 10, '#5c3a2c').r(wx - 4, wy - 2, 9, 1, '#3a241c').e(wx, wy - 5, 4, 2, '#ffb45a').r(wx - 1, wy - 9, 2, 4, '#ff8a3a');
        lamps.push({ x: wx, y: wy - 5, kind: 'fire', seed: R() * 99 });
    }
    else
        for (let k = 0; k < 3; k++)
            p.r(wx - 8, wy + k * 9, 17, 4, k % 2 ? '#a4312c' : '#c9c2ae').r(wx - 8, wy + 4 + k * 9, 17, 1, '#2a2d30');
    return lamps;
}

// Vier Brandstellen pro Seite, versetzt und in zufälliger Reihenfolge. Auf dem Handy sieht man von den
// Häusern nur einen schmalen Streifen, deshalb schlagen die Flammen bis über den Gehweg.
export function hearths(ox: number): Hearth[] {
    return [-1, 1].flatMap(s => Array.from({ length: 4 }, (_, i) => ({
        x: s < 0 ? ox + ROAD_L - 17 - R() * 3 : ox + ROAD_R + 17 + R() * 3, y: 20 + i * 32 + R() * 12, when: R(), seed: R() * 99,
    })));
}

// Karge Ödnis: eine schmale, aufgeplatzte Landstraße mitten im Staub. Laufen kann man überall.
export function waste({ g, ox, side, asphalt, dirt }: Plot): Lamp[] {
    const p = new Pen(g), L = ox + ROAD_L - 6, Rr = ox + ROAD_R + 6, a = L + 22, b = Rr - 22;
    g.drawImage(dirt, -PAD, 0);
    // Ausgefranster Asphalt, die Wellen passen von Stück zu Stück aneinander.
    const wave = (y: number, k: number) => Math.round(4 * Math.sin(y / CH * 6.283 * 2 + k) + 2 * Math.sin(y / CH * 6.283 * 5 + k * 3) + R() * 2);
    for (let y = 0; y < CH; y++) {
        const x0 = a + wave(y, 0.5), x1 = b + wave(y, 2);
        g.drawImage(asphalt, x0 + PAD, y, x1 - x0, 1, x0, y, x1 - x0, 1);
        p.r(x0 - 1, y, 2, 1, '#5d4e42').r(x1 - 1, y, 2, 1, '#5d4e42');
        if (R() < 0.35)
            p.r(x0 + R() * 5, y, 1 + R() * 3, 1, '#8c7459').r(x1 - R() * 5 - 3, y, 1 + R() * 3, 1, '#8c7459');
    }
    // Mittelstreifen, fast verschwunden
    for (let y = 6; y < CH; y += 32)
        for (let k = 0; k < 15; k++)
            if (R() < 0.5)
                p.r(ox + 93, y + k, 2, 1, '#a39a80');
    // Sandverwehungen quer über die Straße
    for (let i = 0; i < 3; i++) {
        const x = a + R() * (b - a), y = 12 + R() * (CH - 24), w = 14 + R() * 26;
        for (let k = 0; k < 60; k++) {
            const u = R() * 2 - 1, v = R() * 2 - 1;
            if (u * u + v * v < 1)
                p.r(x + u * w, y + v * 5 + u * 3, 2 + R() * 7, 1, pick(['#9c8365', '#8d7558', '#a78d6c']));
        }
    }
    // Risse, tiefer als in der Stadt
    for (let i = 0; i < 3; i++) {
        let x = a + R() * (b - a), y = R() * CH * 0.7;
        const dx = (R() - 0.5) * 2;
        for (let k = 0; k < 40; k++) {
            p.r(x, y, 1 + (R() < 0.3 ? 1 : 0), 1, '#2f2c2c');
            x += dx + (R() - 0.5) * 2;
            y += R() * 1.2;
        }
    }
    // Steine, dürres Gras, ausgetrocknete Erde
    for (let i = 0; i < 46; i++) {
        const x = -PAD + R() * (Rr + PAD * 2), y = R() * CH;
        if (x > a - 4 && x < b + 4)
            continue;
        const roll = R();
        if (roll < 0.45)
            p.r(x, y, 2 + R() * 3, 2, '#6f6254').r(x, y, 2, 1, '#b8a68a').r(x, y + 2, 4, 1, '#5a4a3a');
        else if (roll < 0.75)
            p.r(x, y - 3, 1, 4, '#7d6c42').r(x + 2, y - 5, 1, 6, '#8f7b4a').r(x + 4, y - 2, 1, 3, '#6b5c39');
        else
            p.line(x, y, x + (R() - 0.5) * 16, y + 4 + R() * 6, '#5f4c3a');
    }
    // Strommast: immer links an derselben Stelle, so laufen die Drähte durch.
    const mx = L + 1;
    p.r(mx - 6, 0, 1, CH, '#3b322c').r(mx + 7, 0, 1, CH, '#3b322c');
    if (side < 0)
        p.r(mx - 1, 30, 4, 40, '#4a382a').r(mx - 1, 30, 1, 40, '#7a6048').r(mx - 9, 34, 20, 3, '#54402f').r(mx - 9, 34, 20, 1, '#84684c')
            .r(mx - 7, 31, 2, 3, '#a9b0a8').r(mx + 7, 31, 2, 3, '#a9b0a8').e(mx + 1, 70, 5, 2, '#5a4a3a');
    // Etwas am rechten Rand: toter Baum, Autowrack, Wegweiser oder Knochen
    const roll = R(), x = Rr - 6, y = 46 + R() * 40;
    if (roll < 0.4)
        tree(p, x + 2, y + 20);
    else if (roll < 0.6)
        wreck(p, x - 14, y - 10, pick(['#8a5a3c', '#7b6a58', '#6d4a3a']));
    else if (roll < 0.8)
        p.r(x, y, 2, 22, '#5c4632').r(x - 11, y - 2, 20, 8, '#a08a5e').r(x - 11, y + 5, 20, 1, '#5c4632').r(x - 8, y, 9, 1, '#4a3a28').r(x - 8, y + 2, 13, 1, '#4a3a28').r(x + 9, y, 2, 4, '#a08a5e');
    else
        p.e(x, y, 5, 4, '#cdbf9f').r(x - 3, y + 3, 6, 4, '#cdbf9f').r(x - 3, y, 2, 2, '#3a2e26').r(x + 1, y, 2, 2, '#3a2e26').line(x - 5, y - 2, x - 10, y - 6, '#cdbf9f').line(x + 5, y - 2, x + 10, y - 6, '#cdbf9f')
            .r(x - 8, y + 12, 16, 1, '#b8aa8a').r(x - 6, y + 9, 1, 7, '#b8aa8a').r(x - 2, y + 9, 1, 7, '#b8aa8a').r(x + 2, y + 9, 1, 7, '#b8aa8a');
    return [];
}

function tree(p: Pen, x: number, y: number) {
    const col = '#3c2e26';
    p.e(x + 1, y, 6, 2, '#5a4a3a').r(x - 1, y - 26, 4, 26, col).r(x - 1, y - 26, 1, 26, '#6b5444');
    p.line(x, y - 16, x - 11, y - 27, col, 2).line(x - 7, y - 23, x - 14, y - 22, col).line(x - 9, y - 25, x - 9, y - 34, col);
    p.line(x + 2, y - 20, x + 11, y - 33, col, 2).line(x + 7, y - 27, x + 15, y - 28, col).line(x + 1, y - 26, x - 3, y - 38, col).line(x + 2, y - 26, x + 5, y - 39, col);
}

// Kontrollpunkt am Ortseingang: Hier hört die Ödnis auf. Danach kommt nur noch Stadt.
export function checkpoint(plot: Plot): Lamp[] {
    const { g, ox, asphalt } = plot, p = new Pen(g), L = ox + ROAD_L - 6, Rr = ox + ROAD_R + 6;
    waste({ ...plot, side: 1 });
    // Ab hier ist die Straße wieder breit.
    for (let y = 0; y < 70; y++) {
        const fray = y > 56 ? (y - 56) * 1.6 + R() * 3 : 0;
        g.drawImage(asphalt, L + PAD, y, Rr - L - fray * 2, 1, L + fray, y, Rr - L - fray * 2, 1);
    }
    // Betonsperren links und rechts, dazwischen kommt man durch.
    for (const [x, y] of [[L - 12, 60], [L + 6, 66], [L + 24, 60], [Rr - 10, 60], [Rr - 28, 66], [Rr - 46, 60]] as const)
        p.r(x, y + 9, 17, 3, '#00000055').r(x, y, 16, 10, '#8d9089').r(x, y, 16, 2, '#c0c1b6').r(x, y + 8, 16, 2, '#5c605c').r(x + 3, y + 3, 4, 3, '#a4312c').r(x + 10, y + 3, 4, 3, '#a4312c');
    // Umgeknickte Schranke und Blut
    p.line(L + 42, 62, L + 74, 50, '#d8d2bf', 3);
    for (let k = 0; k < 4; k++)
        p.r(L + 46 + k * 8, 60 - k * 3, 4, 3, '#a4312c');
    p.e(ox + 104, 40, 14, 6, '#5a1218').e(ox + 112, 44, 7, 4, '#6d1018').line(ox + 104, 38, ox + 96, 8, '#5a1218', 3);
    // Ortsschild
    const x = Rr - 52, y = 14;
    p.r(x + 4, y + 10, 2, 22, '#6b6f6c').r(x + 44, y + 10, 2, 22, '#6b6f6c').r(x - 1, y - 1, 53, 15, '#1d2023').r(x, y, 51, 13, '#d9b13a').r(x + 1, y + 1, 49, 11, '#e8c552');
    write(p, 'NEBELSTADT', x + 6, y + 4, '#1d2023');
    p.e(x + 44, y + 9, 5, 3, '#7a1019').r(x + 41, y + 11, 1, 7, '#7a1019').r(x + 45, y + 11, 1, 11, '#7a1019').r(x + 35, y + 3, 2, 1, '#7a1019');
    return [];
}

// Winzige Schrift für Schilder: 3 mal 5 Pixel, jede Zeile als 3-Bit-Zahl
const LETTERS: Record<string, number[]> = { N: [6, 5, 5, 5, 5], E: [7, 4, 6, 4, 7], B: [6, 5, 6, 5, 6], L: [4, 4, 4, 4, 7], S: [7, 4, 7, 1, 7], T: [7, 2, 2, 2, 2], A: [2, 5, 7, 5, 5], D: [6, 5, 5, 5, 6] };
function write(p: Pen, text: string, x: number, y: number, col: string) {
    [...text].forEach((ch, i) => LETTERS[ch]?.forEach((row, r) => { for (let b = 0; b < 3; b++)
        if (row & (4 >> b))
            p.r(x + i * 4 + b, y + r, 1, 1, col); }));
}

function wreck(p: Pen, x: number, y: number, col: string) {
    p.r(x - 1, y - 1, 22, 42, '#1d2023').r(x, y, 20, 40, col).r(x + 2, y - 2, 16, 2, col);
    p.r(x + 2, y + 9, 16, 7, '#1a2024').r(x + 3, y + 10, 6, 1, '#7b8b90').r(x + 2, y + 29, 16, 5, '#1a2024');
    p.r(x + 2, y + 17, 16, 11, '#00000033').r(x, y + 1, 3, 3, '#c9c2ae').r(x + 17, y + 1, 3, 3, '#3a3d3f');
    p.r(x - 2, y + 5, 2, 7, '#101214').r(x + 20, y + 5, 2, 7, '#101214').r(x - 2, y + 28, 2, 7, '#101214').r(x + 20, y + 28, 2, 7, '#101214');
    for (let i = 0; i < 26; i++)
        p.r(x + R() * 18, y + R() * 38, 1 + R() * 3, 1 + R() * 2, pick(['#6b4028', '#4a2c1e', '#00000040']));
    if (R() < 0.6)
        p.r(x + 6, y + 13, 5, 14, '#7a1019').r(x + 7, y + 24, 2, 9, '#5a0c13');
}
