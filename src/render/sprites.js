// Alle Figuren werden beim Start aus Rechtecken und Ellipsen gezeichnet.
// Umriss, Schatten und Lichtkante kommen automatisch dazu.
/** @returns {[HTMLCanvasElement, CanvasRenderingContext2D]} */
export function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    const g = c.getContext('2d', { willReadFrequently: false });
    g.imageSmoothingEnabled = false;
    return [c, g];
}
export class Pen {
    g;
    constructor(g) {
        this.g = g;
    }
    r(x, y, w, h, col) { this.g.fillStyle = col; this.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); return this; }
    e(cx, cy, rx, ry, col) {
        this.g.fillStyle = col;
        for (let y = -Math.ceil(ry); y <= ry; y++) {
            const w = rx * Math.sqrt(Math.max(0, 1 - (y / (ry + 0.3)) ** 2));
            if (w > 0.3)
                this.g.fillRect(Math.round(cx - w), Math.round(cy + y), Math.max(1, Math.round(w * 2)), 1);
        }
        return this;
    }
    line(x0, y0, x1, y1, col, w = 1) {
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
        for (let i = 0; i <= n; i++)
            this.r(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w, w, col);
        return this;
    }
}
// Zeichnet mit einem Pixel Rand, schattiert rechts/unten und zieht einen dunklen Umriss.
export function sprite(w, h, draw, outline = '#0b0c10') {
    const [c, g] = canvas(w + 2, h + 2);
    g.translate(1, 1);
    draw(new Pen(g));
    g.setTransform(1, 0, 0, 1, 0, 0);
    const W = c.width, H = c.height, img = g.getImageData(0, 0, W, H), src = new Uint8ClampedArray(img.data), d = img.data;
    const solid = (x, y) => x >= 0 && y >= 0 && x < W && y < H && src[(y * W + x) * 4 + 3] > 0;
    const o = [parseInt(outline.slice(1, 3), 16), parseInt(outline.slice(3, 5), 16), parseInt(outline.slice(5, 7), 16)];
    for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
            const i = (y * W + x) * 4;
            if (solid(x, y)) {
                const k = !solid(x + 1, y) || !solid(x, y + 1) ? 0.68 : !solid(x - 1, y) || !solid(x, y - 1) ? 1.22 : 1;
                for (let n = 0; n < 3; n++)
                    d[i + n] = src[i + n] * k;
            }
            else if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
                d[i] = o[0];
                d[i + 1] = o[1];
                d[i + 2] = o[2];
                d[i + 3] = 255;
            }
        }
    g.putImageData(img, 0, 0);
    return c;
}
export function whiten(s) {
    const [c, g] = canvas(s.width, s.height);
    g.drawImage(s, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#fff2dc';
    g.fillRect(0, 0, c.width, c.height);
    return c;
}
export const look = (frames, eyes, eye) => ({ frames, white: frames.map(whiten), eyes, eye });
export const BLOOD = '#8e1019', BLOOD_D = '#5c0a12', BONE = '#d9cfb4';
// ---- Zombies, von vorn ----
function walker(i, back = false) {
    const skin = ['#97a58c', '#a89f90', '#8597a0', '#9fa57f'][i], dark = ['#66735f', '#776c62', '#596a74', '#6d7354'][i];
    const shirt = ['#6d4a3f', '#4a5a72', '#8a8478', '#5a4668'][i], pants = ['#343b4a', '#4a4237', '#2f3640', '#3b3a36'][i];
    const hair = ['#2c2522', '#6b5a44', '#1f2226', '#7d3b2a'][i];
    const frames = [0, 1, 2, 3].map(f => sprite(18, 21, p => {
        const a = [0, 1, 0, -1][f], up = f % 2, y = up;
        // Beine
        p.r(5, 14, 3, 6 - (a > 0 ? 2 : 0), pants).r(10, 14, 3, 6 - (a < 0 ? 2 : 0), pants);
        p.r(4, 19 - (a > 0 ? 2 : 0), 4, 1, '#1a1a1c').r(10, 19 - (a < 0 ? 2 : 0), 4, 1, '#1a1a1c');
        // Rumpf mit Rissen
        p.r(5, 8 + y, 8, 7, shirt).r(4, 8 + y, 10, 2, shirt);
        if (i === 0)
            p.r(7, 11 + y, 3, 3, BLOOD).r(8, 12 + y, 1, 2, BONE);
        if (i === 1)
            p.r(8, 8 + y, 2, 6, '#c9c2ae').r(9, 9 + y, 1, 4, BLOOD);
        if (i === 2)
            p.r(5, 12 + y, 8, 3, skin).r(7, 13 + y, 4, 1, BLOOD_D);
        if (i === 3)
            p.r(10, 9 + y, 3, 4, BLOOD).r(6, 13 + y, 2, 2, dark);
        // Arme greifen nach vorn
        const l = 6 + a, r = 6 - a;
        p.r(2, 9 + y, 2, l, i === 2 ? skin : shirt).r(1, 9 + y + l, 3, 2, skin);
        if (i !== 3)
            p.r(14, 9 + y, 2, r, i === 2 ? skin : shirt).r(14, 9 + y + r, 3, 2, skin);
        else
            p.r(14, 9 + y, 2, 3, shirt).r(14, 12 + y, 2, 1, BLOOD).r(14, 13 + y, 1, 1, BONE);
        // Kopf
        p.r(6, 1 + y, 6, 7, skin).r(5, 2 + y, 8, 4, skin);
        if (i === 0)
            p.r(5, 0 + y, 8, 2, hair).r(5, 2 + y, 1, 2, hair);
        if (i === 1)
            p.r(5, 0 + y, 7, 2, hair).r(12, 1 + y, 1, 5, hair).r(5, 1 + y, 1, 6, hair);
        if (i === 2)
            p.r(6, 0 + y, 3, 1, hair).r(10, 1 + y, 2, 2, BLOOD);
        if (i === 3)
            p.r(5, 0 + y, 8, 2, '#7a2f2a').r(5, 2 + y, 8, 1, '#561f1d');
        if (back) {
            // Hinterkopf
            p.r(5, 1 + y, 8, 5, i === 2 ? dark : i === 3 ? '#7a2f2a' : hair).r(6, 0 + y, 6, 1, i === 2 ? dark : hair).r(7, 6 + y, 4, 1, dark);
            return;
        }
        p.r(6, 3 + y, 2, 2, '#1c1d1a').r(10, 3 + y, 2, 2, '#1c1d1a');
        p.r(7, 6 + y, 4, 2, '#2a0b0d').r(8, 6 + y, 1, 1, BONE).r(10, 7 + y, 1, 2, BLOOD);
    }));
    return look(frames, [[-2, 17], [2, 17]], '#e9e2b8');
}
function runner(i) {
    const skin = ['#d3c3ae', '#c9b3a5', '#cfc9ba', '#d8b9a6'][i], dark = '#93796c';
    const cloth = ['#6b2026', '#2f3b45', '#6b2026', '#3d3a2e'][i];
    const frames = [0, 1, 2, 3].map(f => sprite(18, 17, p => {
        const a = [2, 0, -2, 0][f], y = f % 2;
        p.r(6, 11, 2, 5 - Math.max(0, a), skin).r(10, 11, 2, 5 - Math.max(0, -a), skin);
        p.r(5, 9 + y, 8, 3, cloth);
        // eingefallener Brustkorb
        p.r(6, 5 + y, 6, 5, skin).r(7, 6 + y, 1, 3, dark).r(10, 6 + y, 1, 3, dark).r(8, 8 + y, 2, 1, BLOOD);
        // lange Krallen
        p.line(5, 6 + y, 2, 9 + y + a, skin, 2).line(12, 6 + y, 15, 9 + y - a, skin, 2);
        p.r(1, 11 + y + a, 1, 3, BONE).r(3, 11 + y + a, 1, 3, BONE).r(15, 11 + y - a, 1, 3, BONE).r(17, 11 + y - a, 1, 3, BONE);
        // Kopf vorgereckt, Maul offen
        p.r(6, 0 + y, 6, 6, skin).r(6, 2 + y, 2, 2, '#1d0d0e').r(10, 2 + y, 2, 2, '#1d0d0e').r(7, 4 + y, 4, 3, '#3a0a0f').r(7, 4 + y, 1, 1, BONE).r(10, 4 + y, 1, 1, BONE);
        if (i % 2)
            p.r(6, 0 + y, 4, 1, '#3a2b26');
    }));
    return look(frames, [[-2, 14], [2, 14]], '#ff4a3a');
}
// Träger: Zombie im Schutzanzug, der leuchtende Behälter auf der Brust ist sein Power-up.
function carrier() {
    const suit = '#b08a3a', dark = '#7a5c26';
    const frames = [0, 1, 2, 3].map(f => sprite(20, 22, p => {
        const a = [0, 1, 0, -1][f], y = f % 2;
        p.r(5, 15, 4, 6 - (a > 0 ? 2 : 0), suit).r(11, 15, 4, 6 - (a < 0 ? 2 : 0), suit);
        p.r(4, 20 - (a > 0 ? 2 : 0), 5, 1, '#1a1a1c').r(11, 20 - (a < 0 ? 2 : 0), 5, 1, '#1a1a1c');
        p.r(4, 8 + y, 12, 8, suit).r(4, 14 + y, 12, 1, dark).r(3, 9 + y, 14, 3, suit);
        p.r(1, 9 + y, 3, 6 + a, suit).r(1, 15 + y + a, 3, 2, '#2b2d2c').r(16, 9 + y, 3, 6 - a, suit).r(16, 15 + y - a, 3, 2, '#2b2d2c');
        p.r(5, 0 + y, 10, 8, suit).r(4, 2 + y, 12, 5, suit).r(6, 2 + y, 8, 4, '#101a1c').r(12, 5 + y, 3, 4, BLOOD).r(5, 12 + y, 2, 4, BLOOD_D);
        p.r(7, 9 + y, 6, 6, '#16312f').r(8, 10 + y, 4, 4, '#7ff0d8');
    }));
    return look(frames, [[-2, 17], [2, 17]], '#7ff0d8');
}
// Kristallzombie: aufgequollen, aus Schultern, Kopf und Brust wachsen grüne Kristalle.
// gone: so viele Brocken sind schon herausgeschossen, an ihrer Stelle klafft eine Wunde.
function crystalZombie(gone) {
    const skin = '#7f8c74', dark = '#55604d', G = ['#4be03c', '#ccff9e', '#1f9a2c'];
    const spike = (p, x, y, r, h) => {
        for (let k = 0; k < h; k++) {
            const w = Math.min(r, k, h - 1 - k + r);
            p.r(x - w, y - h + k, w * 2 + 1, 1, G[0]).r(x, y - h + k, w + 1, 1, G[2]).r(x - w, y - h + k, Math.max(1, w), 1, G[1]);
        }
    };
    const wound = (p, x, y) => p.e(x, y, 3, 2, BLOOD).r(x - 1, y, 2, 1, BLOOD_D);
    const frames = [0, 1, 2, 3].map(f => sprite(30, 34, p => {
        const y = [0, 0, 1, 1][f];
        // Steht breitbeinig und schwankt nur
        p.r(8, 27, 5, 6, '#2d2f33').r(17, 27, 5, 6, '#2d2f33').r(7, 32, 7, 2, '#17171a').r(16, 32, 7, 2, '#17171a');
        if (gone < 2)
            spike(p, 6, 14 + y, 2, 11);
        if (gone < 1)
            spike(p, 24, 14 + y, 2, 10);
        p.e(15, 21 + y, 10, 8, skin).e(15, 15 + y, 11, 5, skin).r(7, 25 + y, 16, 3, '#4a4237');
        p.r(2, 15 + y, 4, 11, skin).r(2, 25 + y, 4, 3, dark).r(24, 15 + y, 4, 11, skin).r(24, 25 + y, 4, 3, dark);
        if (gone < 4)
            spike(p, 12, 25 + y, 2, 7), spike(p, 18, 26 + y, 2, 8), spike(p, 15, 24 + y, 2, 9);
        if (gone >= 1)
            wound(p, 23, 14 + y);
        if (gone >= 2)
            wound(p, 7, 14 + y);
        // Kopf
        if (gone < 3)
            spike(p, 13, 8 + y, 1, 7), spike(p, 17, 8 + y, 1, 8);
        p.r(11, 6 + y, 8, 8, skin).r(10, 7 + y, 10, 5, skin).r(11, 8 + y, 3, 2, '#141a12').r(16, 8 + y, 3, 2, '#141a12').r(12, 11 + y, 6, 3, '#2a0b0d').r(13, 11 + y, 1, 1, BONE).r(16, 13 + y, 1, 1, BONE);
        if (gone >= 3)
            wound(p, 15, 6 + y);
    }));
    return look(frames, [[-2, 25], [3, 25]], '#ccff9e');
}
function boss(i) {
    const skin = ['#9a8f86', '#7f8f86', '#7a6a63'][i], dark = ['#6b5d57', '#54655d', '#4d3f3b'][i];
    const frames = [0, 1, 2, 3].map(f => sprite(56, 50, p => {
        const a = [0, 2, 0, -2][f], y = f % 2;
        // Beine wie Säulen
        p.r(15, 36, 11, 12 - Math.max(0, a), '#2d2c30').r(31, 36, 11, 12 - Math.max(0, -a), '#2d2c30');
        p.r(13, 46 - Math.max(0, a), 14, 3, '#17171a').r(30, 46 - Math.max(0, -a), 14, 3, '#17171a');
        // Werkzeug hinter dem Körper
        if (i === 1)
            p.r(50, 4 + a, 2, 38, '#5d4a36').r(47, 0 + a, 8, 9, '#7d858a').r(48, 9 + a, 6, 2, '#59626a').r(49, 1 + a, 4, 3, BLOOD);
        // Leib und Schultern
        p.e(28, 25 + y, 18, 14, skin).e(28, 17 + y, 21, 9, skin);
        // Arme
        p.e(8, 21 + y, 7, 8, skin).r(2, 22 + y, 8, 14 + a, skin).e(6, 38 + y + a, 5, 4, dark);
        p.e(48, 21 + y, 7, 8, skin).r(46, 22 + y, 8, 14 - a, skin).e(50, 38 + y - a, 5, 4, dark);
        if (i === 0) {
            // Schlachter: blutige Schürze und Hackbeil
            p.r(17, 18 + y, 22, 23, '#b9ad98').r(20, 14 + y, 3, 5, '#7c7264').r(33, 14 + y, 3, 5, '#7c7264');
            p.e(26, 30 + y, 6, 6, BLOOD).e(34, 24 + y, 3, 4, BLOOD).r(24, 35 + y, 2, 6, BLOOD).r(31, 28 + y, 2, 10, BLOOD_D);
            p.r(1, 34 + y + a, 3, 10, '#5d4a36').r(-1, 39 + y + a, 11, 9, '#a3abad').r(-1, 46 + y + a, 11, 2, BLOOD);
        }
        else if (i === 1) {
            // Totengräber: Mantel und Rippen
            p.r(11, 15 + y, 9, 26, '#2f3331').r(37, 15 + y, 9, 26, '#2f3331').r(9, 12 + y, 38, 4, '#3b413e');
            for (let k = 0; k < 4; k++)
                p.r(22, 20 + k * 4 + y, 13, 1, BONE).r(28, 19 + k * 4 + y, 1, 4, BONE);
            p.r(23, 35 + y, 11, 4, BLOOD_D);
        }
        else {
            // Heizer: glühender Bauch
            p.e(28, 28 + y, 11, 10, '#26201f').e(28, 28 + y, 8, 7, '#8f2a12').e(28, 29 + y, 5, 4, '#e8742a').e(28, 30 + y, 3, 2, '#ffd58a');
            p.r(20, 24 + y, 17, 1, '#26201f').r(20, 29 + y, 17, 1, '#26201f').r(24, 20 + y, 1, 17, '#26201f').r(32, 20 + y, 1, 17, '#26201f');
            p.r(6, 12 + y, 3, 8, '#55585c').r(47, 12 + y, 3, 8, '#55585c');
        }
        // Kopf, tief zwischen den Schultern
        p.e(28, 10 + y, 8, 8, skin).r(22, 8 + y, 5, 4, '#160d0e').r(30, 8 + y, 5, 4, '#160d0e');
        p.r(23, 14 + y, 11, 4, '#2c090c');
        for (let k = 0; k < 5; k++)
            p.r(23 + k * 2 + (k > 2 ? 1 : 0), 14 + y + (k % 2) * 2, 1, 2, BONE);
        if (i === 0)
            p.r(21, 3 + y, 15, 2, '#5b4c46').r(33, 3 + y, 2, 6, BLOOD);
        if (i === 1)
            p.r(17, 3 + y, 23, 2, '#1d201f').r(21, -1 + y, 15, 5, '#262b29');
        if (i === 2)
            p.r(21, 3 + y, 15, 3, '#6a6d70').r(21, 5 + y, 15, 1, '#3c3e41');
    }));
    return look(frames, [[-4, 40], [4, 40]], '#ff3a2a');
}
// ---- Figuren, von hinten ----
// bare: ohne Waffe in der Hand, bei der Flucht zeichnet machete() das Buschmesser dazu
function guard(bare = false) {
    return [0, 1, 2, 3].map(f => sprite(18, 25, p => {
        const a = [1, 0, -1, 0][f], y = f % 2;
        p.r(5, 18, 3, 6 - Math.max(0, a) * 2, '#3a4048').r(10, 18, 3, 6 - Math.max(0, -a) * 2, '#3a4048');
        p.r(5, 23 - Math.max(0, a) * 2, 3, 1, '#17181b').r(10, 23 - Math.max(0, -a) * 2, 3, 1, '#17181b');
        // Gewehr
        if (!bare)
            p.r(11, 0 + y, 2, 9, '#8a9197').r(11, 6 + y, 2, 5, '#6b4a30').r(11, 0 + y, 1, 2, '#c9d0d2');
        // Mantel
        p.r(4, 10 + y, 10, 9, '#5f5a4c').r(3, 11 + y, 12, 5, '#5f5a4c').r(5, 18 + y, 8, 2, '#4b473c');
        // Arme am Gewehr
        p.r(13, 8 + y, 2, 5, '#6d6757').r(12, 7 + y, 2, 2, '#d0a88a').r(3, 9 + y, 2, 5, '#6d6757');
        // Rucksack mit Schlafrolle
        p.r(5, 12 + y, 7, 6, '#7d5236').r(5, 11 + y, 7, 2, '#a58a5c').r(7, 14 + y, 3, 2, '#59371f');
        // Kopf und roter Schal
        p.r(5, 3 + y, 6, 6, '#3a2a22').r(4, 4 + y, 8, 3, '#3a2a22').r(4, 8 + y, 8, 2, '#b3202b').r(3, 9 + y, 2, 4 + Math.abs(a), '#b3202b');
    }));
}
// Breiter nackter Rücken mit Narben, Fellkragen, wilder roter Schopf.
// swing: Der Hieb selbst wird als Lichtbogen gezeichnet, die Axt fehlt dann in der Hand.
function berserker(swing) {
    const skin = '#c08a68', dark = '#8f5f47', fur = '#6b5a44';
    return [0, 1, 2, 3].map(f => sprite(24, 26, p => {
        const a = [1, 0, -1, 0][f], y = f % 2;
        p.r(7, 19, 4, 6 - Math.max(0, a) * 2, '#3b3228').r(13, 19, 4, 6 - Math.max(0, -a) * 2, '#3b3228');
        p.r(6, 24 - Math.max(0, a) * 2, 5, 1, '#17181b').r(13, 24 - Math.max(0, -a) * 2, 5, 1, '#17181b');
        if (!swing)
            p.r(20, 1 + y, 2, 18, '#6b4a30').r(16, 0 + y, 5, 7, '#98a2a4').r(15, 1 + y, 1, 5, '#e2e8e6').r(16, 5 + y, 3, 2, BLOOD);
        // Rücken
        p.r(5, 10 + y, 14, 8, skin).r(6, 17 + y, 12, 2, dark).r(6, 18 + y, 12, 2, '#59371f').r(11, 11 + y, 1, 6, dark);
        p.line(7, 12 + y, 10, 15 + y, '#8e1019').line(14, 13 + y, 17, 12 + y, '#8e1019');
        // Arme
        if (swing)
            p.r(2, 8 + y, 4, 4, skin).r(3, 5 + y, 3, 4, skin).r(18, 8 + y, 4, 4, skin).r(18, 5 + y, 3, 4, skin);
        else
            p.r(2, 10 + y, 4, 7 + a, skin).r(2, 16 + y + a, 3, 2, dark).r(18, 10 + y, 4, 5, skin).r(19, 13 + y, 4, 2, dark);
        // Fell und Schopf
        p.r(3, 8 + y, 18, 3, fur).r(5, 11 + y, 3, 1, fur).r(10, 11 + y, 4, 1, fur).r(16, 11 + y, 3, 1, fur);
        p.r(8, 2 + y, 8, 7, '#a8452a').r(7, 3 + y, 10, 4, '#a8452a').r(9, 0 + y, 2, 3, '#c2602f').r(13, 1 + y, 2, 2, '#c2602f').r(11, 8 + y, 2, 5, '#a8452a');
    }));
}
// Langer Staubmantel, breiter Hut, kurze doppelläufige Flinte
function drifter(bare = false) {
    const coat = '#4a3d33', dark = '#33291f';
    return [0, 1, 2, 3].map(f => sprite(20, 25, p => {
        const a = [1, 0, -1, 0][f], y = f % 2;
        p.r(6, 20, 3, 4 - Math.max(0, a), '#23201d').r(11, 20, 3, 4 - Math.max(0, -a), '#23201d');
        // Flinte
        if (!bare)
            p.r(11, 2 + y, 4, 6, '#7e868b').r(12, 2 + y, 1, 6, '#3a4044').r(14, 2 + y, 1, 6, '#c9d0d2').r(11, 7 + y, 4, 4, '#6b4a30');
        // Mantel, unten offen und wehend
        p.r(5, 9 + y, 10, 9, coat).r(4, 10 + y, 12, 5, coat).r(4 - (a > 0 ? 1 : 0), 17 + y, 6, 5, coat).r(10 + (a < 0 ? 1 : 0), 17 + y, 6, 5, coat).r(9, 14 + y, 2, 8, dark);
        p.line(5, 9 + y, 14, 16 + y, '#8a6428', 2);
        for (const [x, yy] of [[6, 10], [8, 12], [11, 14]])
            p.r(x, yy + y, 1, 2, '#c21f2c');
        p.r(14, 9 + y, 2, 4, coat).r(14, 7 + y, 2, 2, '#c39a7c').r(3, 10 + y, 2, 5, coat);
        // Hut
        p.r(6, 6 + y, 8, 3, '#2a211c').r(2, 5 + y, 16, 2, '#7a5f3e').r(6, 1 + y, 8, 5, '#7a5f3e').r(6, 4 + y, 8, 1, '#2a211c').r(9, 1 + y, 2, 1, '#59452c');
    }));
}
// ---- Symbole ----
const HEART = (p, on) => {
    const c = on ? '#c21f2c' : '#2c3134', l = on ? '#ef6a63' : '#3b4246';
    p.r(1, 1, 4, 5, c).r(6, 1, 4, 5, c).r(0, 2, 11, 3, c).r(1, 5, 9, 1, c).r(2, 6, 7, 1, c).r(3, 7, 5, 1, c).r(4, 8, 3, 1, c).r(5, 9, 1, 1, c).r(2, 2, 2, 2, l);
};
const shell = (p, x, y, h = 8) => p.r(x, y + 2, 3, h - 2, '#c79a4a').r(x, y + 1, 3, 2, '#e8dcb0').r(x + 1, y, 1, 1, '#e8dcb0').r(x, y + h - 1, 3, 1, '#8a6428');
const ICONS = {
    rate: p => { shell(p, 2, 1); shell(p, 7, 3); shell(p, 12, 1); p.r(3, 11, 1, 4, '#c21f2c').r(8, 12, 1, 3, '#c21f2c').r(13, 11, 1, 4, '#c21f2c'); },
    damage: p => { p.r(5, 5, 7, 9, '#c79a4a').r(5, 3, 7, 3, '#e8dcb0').r(6, 1, 5, 2, '#e8dcb0').r(7, 0, 3, 1, '#e8dcb0').r(5, 13, 7, 2, '#8a6428').r(6, 6, 1, 7, '#e8c884'); },
    multi: p => { shell(p, 3, 3, 10); shell(p, 10, 3, 10); },
    spread: p => { shell(p, 7, 6, 9); p.line(7, 6, 2, 1, '#e8dcb0', 2).line(9, 6, 13, 1, '#e8dcb0', 2).r(8, 0, 1, 5, '#e8dcb0'); },
    pierce: p => { p.r(2, 6, 12, 4, '#7c8a78').r(6, 5, 4, 6, '#8e1019').r(7, 1, 2, 14, '#e8dcb0').r(5, 3, 6, 1, '#e8dcb0').r(6, 2, 4, 1, '#e8dcb0'); },
    blast: p => { p.e(8, 8, 5, 5, '#c2481f').e(8, 8, 3, 3, '#ffd58a'); for (const [x, y] of [[1, 1], [13, 1], [1, 13], [13, 13], [7, 0], [7, 14], [0, 7], [14, 7]])
        p.r(x, y, 2, 2, '#e8742a'); },
    heal: p => { p.r(1, 4, 14, 10, '#d9cfb4').r(5, 2, 6, 2, '#8d8571').r(7, 6, 2, 6, '#c21f2c').r(5, 8, 6, 2, '#c21f2c'); },
    bounty: p => { p.e(8, 6, 5, 5, '#d9cfb4').r(5, 11, 6, 3, '#d9cfb4').r(5, 5, 2, 3, '#17181b').r(9, 5, 2, 3, '#17181b').r(7, 11, 1, 3, '#17181b').r(9, 11, 1, 3, '#17181b'); },
};
// Kristalle: gleiche Form, Farbe klar getrennt vom Blut und vom Türkis der Power-ups
const GEMS = { red: ['#ff2f55', '#ff93a4', '#c0103a'], green: ['#4be03c', '#ccff9e', '#1f9a2c'] };
export function gem(kind, big, lit) {
    const [c, l, d] = GEMS[kind], w = big ? 7 : 5, h = big ? 10 : 7, m = (w - 1) / 2;
    return sprite(w, h, p => {
        for (let y = 0; y < h; y++) {
            const r = Math.min(m, y, h - 1 - y);
            p.r(m - r, y, r * 2 + 1, 1, c).r(m, y, r + 1, 1, d).r(m - r, y, Math.max(1, r), 1, y < h / 2 ? l : c);
        }
        if (lit)
            p.r(m - 1, 1, 2, big ? 4 : 3, '#fffbe8');
    });
}
Object.assign(ICONS, {
    magnet: p => { p.r(2, 2, 4, 9, '#c21f2c').r(10, 2, 4, 9, '#c21f2c').r(3, 9, 10, 4, '#c21f2c').r(5, 12, 6, 2, '#c21f2c').r(2, 1, 4, 3, '#d9cfb4').r(10, 1, 4, 3, '#d9cfb4'); },
    luck: p => { p.e(7, 7, 5, 5, '#8a6428').e(7, 7, 3, 3, '#9fc7bd').r(5, 5, 2, 1, '#e8fff6').line(11, 11, 14, 14, '#8a6428', 2); },
    haggle: p => { p.e(8, 11, 6, 3, '#8a6428').e(8, 9, 6, 3, '#e2b45c').e(8, 6, 6, 3, '#8a6428').e(8, 4, 6, 3, '#e8c884').r(6, 4, 4, 1, '#8a6428'); },
});
/** @type {Record<string, (p: Pen) => unknown>} */
export const WEAPON_ICONS = {
    smg: p => p.r(1, 5, 11, 3, '#8a9197').r(12, 6, 4, 1, '#c9d0d2').r(5, 8, 3, 6, '#59626a').r(1, 8, 3, 4, '#6b4a30').r(9, 8, 2, 3, '#6b4a30').r(2, 5, 8, 1, '#c9d0d2'),
    axe: p => p.line(4, 14, 11, 3, '#6b4a30', 2).r(8, 1, 7, 6, '#98a2a4').r(14, 1, 2, 7, '#e2e8e6').r(9, 6, 5, 2, '#98a2a4').r(12, 5, 3, 3, BLOOD),
    shotgun: p => p.r(4, 5, 12, 2, '#7e868b').r(4, 8, 12, 1, '#c9d0d2').r(4, 7, 12, 1, '#3a4044').r(0, 7, 5, 4, '#6b4a30').r(0, 10, 3, 2, '#59371f').r(8, 9, 4, 2, '#6b4a30'),
    flame: p => p.e(8, 10, 5, 5, '#c2481f').r(7, 1, 2, 6, '#c2481f').r(5, 4, 3, 4, '#e8742a').r(10, 5, 2, 4, '#c2481f').e(8, 11, 3, 3, '#ffb040').e(8, 12, 1.5, 2, '#fff0c4'),
    tesla: p => p.r(9, 0, 4, 2, '#d6fff4').line(10, 1, 5, 7, '#7fd8ff', 2).r(5, 7, 7, 2, '#d6fff4').line(10, 8, 5, 14, '#7fd8ff', 2).r(4, 14, 2, 2, '#d6fff4'),
    grenade: p => p.e(8, 10, 5, 5, '#5b6b4a').r(6, 3, 4, 3, '#98a2a4').r(10, 3, 3, 1, '#c9d0d2').r(12, 4, 1, 4, '#c9d0d2').r(3, 9, 10, 1, '#3d4a31').r(7, 6, 1, 9, '#3d4a31').r(5, 7, 2, 2, '#7d8f68'),
    saw: p => { for (let i = 0; i < 8; i++) {
        const a = i * 0.785;
        p.r(8 + Math.cos(a) * 6.5 - 1, 7.5 + Math.sin(a) * 6.5 - 1, 3, 3, '#e2e8e6');
    } p.e(8, 7.5, 5.5, 5.5, '#98a2a4').e(8, 7.5, 2, 2, '#2a3034').r(5, 4, 3, 1, '#e2e8e6').r(10, 10, 3, 2, BLOOD); },
    drone: p => p.r(4, 6, 9, 5, '#59626a').r(0, 3, 6, 1, '#c9d0d2').r(11, 3, 6, 1, '#c9d0d2').r(2, 4, 2, 3, '#7e868b').r(13, 4, 2, 3, '#7e868b').r(7, 8, 3, 2, '#ff4a3a').r(8, 11, 1, 3, '#7e868b'),
};
// Drehendes Sägeblatt und fliegende Granate für die Straße
const sawFrames = () => [0, 1].map(f => sprite(17, 17, p => {
    for (let i = 0; i < 8; i++) {
        const a = i * 0.785 + f * 0.39;
        p.r(8 + Math.cos(a) * 7 - 1, 8 + Math.sin(a) * 7 - 1, 3, 3, '#e2e8e6');
    }
    p.e(8, 8, 6, 6, '#a3abad').e(8, 8, 2, 2, '#2a3034').r(f ? 4 : 9, 4, 3, 2, BLOOD).r(f ? 10 : 5, 10, 3, 2, BLOOD);
}));
const droneFrames = () => [0, 1].map(f => sprite(15, 9, p => p.r(4, 3, 7, 4, '#59626a').r(f ? 0 : 2, 1, f ? 5 : 2, 1, '#c9d0d2').r(f ? 10 : 11, 1, f ? 5 : 2, 1, '#c9d0d2').r(2, 2, 2, 2, '#7e868b').r(11, 2, 2, 2, '#7e868b').r(6, 4, 3, 2, '#ff4a3a')));
export function buildSprites() {
    /** @type {Record<string, string>} */
    const icons = {};
    /** @type {Record<string, HTMLCanvasElement[]>} */
    const crates = {};
    for (const [id, draw] of Object.entries(ICONS)) {
        const icon = sprite(17, 16, draw);
        icons[id] = icon.toDataURL();
        // Liegendes Power-up, einmal normal und einmal aufleuchtend
        crates[id] = ['#4fc4b0', '#d6fff4'].map(rim => {
            const [c, g] = canvas(25, 24), p = new Pen(g);
            p.r(1, 0, 23, 24, '#0b0c10').r(0, 1, 25, 22, '#0b0c10').r(2, 1, 21, 22, rim).r(1, 2, 23, 20, rim).r(3, 3, 19, 18, '#17393a');
            g.drawImage(icon, 3, 3);
            return c;
        });
    }
    /** @type {Record<string, HTMLCanvasElement[][]>} */
    const gems = {};
    /** @type {Record<string, string>} */
    const gemIcon = {};
    for (const kind of ['red', 'green']) {
        gems[kind] = [false, true].map(big => [gem(kind, big, false), gem(kind, big, true)]);
        gemIcon[kind] = gem(kind, true, false).toDataURL();
    }
    icons.heart = icons.heal;
    for (const [id, draw] of Object.entries(WEAPON_ICONS))
        icons[id] = sprite(17, 16, draw).toDataURL();
    /** @type {Record<string, HTMLCanvasElement[]>} */
    const heroes = { guard: guard(), berserker: berserker(false), drifter: drifter() };
    return {
        gems, gemIcon,
        walker: [0, 1, 2, 3].map(i => walker(i)), behind: [0, 1, 2, 3].map(i => walker(i, true)), runner: [0, 1, 2, 3].map(runner), boss: [0, 1, 2].map(boss), carrier: [carrier()], crystal: [0, 1, 2, 3].map(crystalZombie), heroes, bare: { guard: guard(true), berserker: berserker(true), drifter: drifter(true) }, swing: berserker(true), saw: sawFrames(), drone: droneFrames(), shell: sprite(5, 6, p => p.r(0, 1, 5, 4, '#5b6b4a').r(1, 0, 3, 1, '#c9d0d2')), portraits: Object.fromEntries(Object.entries(heroes).map(([id, f]) => [id, f[1].toDataURL()])), icons, crates,
        heart: sprite(11, 10, p => HEART(p, true)).toDataURL(), heartOff: sprite(11, 10, p => HEART(p, false)).toDataURL(),
    };
}
