// Zeichnet den Spielstand in ein kleines Pixelbild, das ganzzahlig vergrößert wird.
import { FOOT, SKY, ROAD_L, ROAD_R, TUNE, WORLD_W } from './config.js';
import { canvas, Pen } from './sprites.js';
import { Street } from './street.js';
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const REDS = ['#a5131f', '#7d0f18', '#c2202b', '#5c0a12'];
// 3x5-Ziffern, jede Zeile als 3-Bit-Zahl
const FONT = { '0': [7, 5, 5, 5, 7], '1': [2, 6, 2, 2, 7], '2': [7, 1, 7, 4, 7], '3': [7, 1, 7, 1, 7], '4': [5, 5, 7, 1, 1], '5': [7, 4, 7, 1, 7], '6': [7, 4, 7, 5, 7], '7': [7, 1, 1, 2, 2], '8': [7, 5, 7, 5, 7], '9': [7, 5, 7, 1, 7], '+': [0, 2, 7, 2, 0] };
// Lichtkegel mit groben, gerasterten Stufen statt weichem Verlauf
function glow(w, h, rgb, f, steps = 7) {
    const [c, g] = canvas(w, h), img = g.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            const v = Math.max(0, Math.min(1, f(x, y))), q = Math.floor(v * steps + BAYER[(y % 4) * 4 + (x % 4)]) / steps, i = (y * w + x) * 4;
            d[i] = rgb[0] * q;
            d[i + 1] = rgb[1] * q;
            d[i + 2] = rgb[2] * q;
            d[i + 3] = 255;
        }
    g.putImageData(img, 0, 0);
    return c;
}
const round = (r, rgb, pow = 1.4) => glow(r * 2, r * 2, rgb, (x, y) => Math.pow(Math.max(0, 1 - Math.hypot(x - r, y - r) / r), pow));
export class Renderer {
    view;
    spr;
    W = 200;
    H = 345;
    ox = 5;
    shake = 0;
    flash = 0;
    calm;
    g;
    light;
    lg;
    shine;
    sg;
    street;
    sky;
    veil;
    mist;
    edge;
    cone;
    lamp = round(58, [255, 214, 150]);
    fire = round(64, [255, 140, 62]);
    spark = round(34, [255, 210, 140]);
    charge = round(30, [96, 255, 220]);
    sheen = round(20, [90, 255, 80]);
    aura = round(44, [80, 235, 80]);
    belly = round(46, [255, 110, 40]);
    bits = [];
    pops = [];
    rings = [];
    muzzle = 0;
    walk = 0;
    t = 0;
    constructor(view, spr) {
        this.view = view;
        this.spr = spr;
        this.g = view.getContext('2d', { alpha: false });
        this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.mist = this.makeMist();
    }
    resize(W, H) {
        this.W = W;
        this.H = H;
        this.ox = Math.floor((W - WORLD_W) / 2);
        this.view.width = W;
        this.view.height = H;
        this.g.imageSmoothingEnabled = false;
        [this.light, this.lg] = canvas(W, H);
        [this.shine, this.sg] = canvas(W, H);
        this.street = new Street(W, H, this.ox);
        const hz = Math.round(H * SKY), py = Math.round(H * FOOT), len = py - hz + 26;
        this.cone = glow(170, len + 30, [255, 232, 188], (x, y) => {
            const d = len - y, a = Math.abs(x - 85);
            if (d < 0)
                return Math.max(0, 0.75 - Math.hypot(a, d * 1.3) / 36);
            return Math.max(Math.max(0, 1.15 - a / (13 + d * 0.27)) * Math.max(0, 1.12 - d / (len * 1.02)), 0.75 - Math.hypot(a, d) / 36);
        });
        this.sky = this.makeSky(hz);
        this.veil = this.makeVeil(hz);
        this.edge = this.makeEdge();
    }
    // ---- Vorberechnete Bilder ----
    makeSky(hz) {
        const W = this.W, H = hz + 14, [c, g] = canvas(W, H), p = new Pen(g);
        const bands = ['#161c20', '#1b2327', '#222b2f', '#2b3639', '#364346', '#435254', '#526163', '#617071', '#6d7b7b'];
        for (let y = 0; y < H; y++)
            for (let x = 0; x < W; x++) {
                const v = Math.pow(y / H, 1.25) * (bands.length - 1);
                p.r(x, y, 1, 1, bands[Math.min(bands.length - 1, Math.floor(v + BAYER[(y % 4) * 4 + (x % 4)]))]);
            }
        // Mond hinter Dunst
        const mx = Math.round(W * 0.8), my = Math.round(hz * 0.26);
        for (let y = -26; y <= 26; y++)
            for (let x = -26; x <= 26; x++) {
                const v = 1 - Math.hypot(x, y) / 26;
                if (v > 0 && v * 0.62 > BAYER[((y + 32) % 4) * 4 + ((x + 32) % 4)])
                    p.r(mx + x, my + y, 1, 1, '#526163');
            }
        p.e(mx, my, 9, 9, '#a9b1a4').e(mx - 1, my - 1, 7, 7, '#c6cabb').r(mx - 4, my - 3, 3, 2, '#a9b1a4').r(mx + 1, my + 2, 4, 2, '#a9b1a4').r(mx + 2, my - 4, 2, 1, '#a9b1a4');
        // Drei Reihen Ruinen, hinten heller
        let seed = 7;
        const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        for (const [col, win, min, max] of [['#4b5a5c', '', 0.35, 0.75], ['#3a474a', '#4b5a5c', 0.25, 0.62], ['#262f33', '#38454a', 0.12, 0.48]]) {
            let x = -4;
            while (x < W) {
                const w = 11 + r() * 17, mid = Math.abs(x + w / 2 - W / 2) / (W / 2), h = hz * (min + (max - min) * (0.25 + 0.75 * mid) * (0.6 + r() * 0.5)), top = H - 10 - h;
                p.r(x, top, w, H, col);
                // abgebrochene Kante
                for (let k = 0; k < w; k += 2)
                    p.r(x + k, top - r() * 5 * (r() < 0.6 ? 1 : 0), 2, 6, col);
                if (r() < 0.35)
                    p.r(x + w / 2, top - 11, 1, 11, col).r(x + w / 2 - 2, top - 8, 5, 1, col);
                if (win)
                    for (let yy = top + 4; yy < H; yy += 5)
                        for (let xx = x + 2; xx < x + w - 2; xx += 4)
                            if (r() < 0.6)
                                p.r(xx, yy, 2, 2, win);
                x += w + r() * 5 - 1;
            }
        }
        // zwei Fenster, in denen noch Licht brennt
        p.r(W * 0.17, hz * 0.8, 2, 2, '#e2a45c').r(W * 0.87, hz * 0.7, 2, 2, '#e2a45c');
        return c;
    }
    makeVeil(hz) {
        const h = Math.round(this.H * 0.17), [c, g] = canvas(this.W, h), p = new Pen(g);
        for (let y = 0; y < h; y++) {
            const k = y < 16 ? y / 16 : Math.pow(1 - (y - 16) / (h - 16), 1.5);
            for (let x = 0; x < this.W; x++) {
                const q = Math.floor(k * 6 + BAYER[(y % 4) * 4 + (x % 4)]) / 6;
                if (q > 0)
                    p.r(x, y, 1, 1, `rgba(104,120,121,${q * 0.95})`);
            }
        }
        void hz;
        return c;
    }
    // Nebelschwaden, in x-Richtung nahtlos
    makeMist() {
        const w = 256, h = 96, [c, g] = canvas(w, h), img = g.createImageData(w, h), d = img.data;
        const layer = (cx, cy) => {
            const a = Array.from({ length: cx * (cy + 1) }, Math.random);
            return (x, y) => {
                const u = x / w * cx, v = y / h * cy, i = Math.floor(u), j = Math.floor(v), s = (t) => t * t * (3 - 2 * t), fx = s(u - i), fy = s(v - j), at = (m, n) => a[n * cx + (m % cx)];
                return (at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fy) + (at(i, Math.min(cy, j + 1)) * (1 - fx) + at(i + 1, Math.min(cy, j + 1)) * fx) * fy;
            };
        };
        const a = layer(5, 4), b = layer(11, 9);
        for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++) {
                const fall = Math.sin(Math.PI * (y + 0.5) / h), v = Math.max(0, (a(x, y) * 0.68 + b(x, y) * 0.32) * 1.7 - 0.62) * fall, q = Math.floor(v * 5 + BAYER[(y % 4) * 4 + (x % 4)]) / 5, i = (y * w + x) * 4;
                d[i] = 122;
                d[i + 1] = 138;
                d[i + 2] = 138;
                d[i + 3] = Math.min(1, q) * 120;
            }
        g.putImageData(img, 0, 0);
        return c;
    }
    makeEdge() {
        const [c, g] = canvas(this.W, this.H), p = new Pen(g);
        for (let y = 0; y < this.H; y++)
            for (let x = 0; x < this.W; x++) {
                const d = Math.min(x, this.W - 1 - x, this.H - 1 - y, y) / 34;
                if (d < 1 && (1 - d) * 0.8 > BAYER[(y % 4) * 4 + (x % 4)])
                    p.r(x, y, 1, 1, '#a3161f');
            }
        return c;
    }
    // ---- Ereignisse ----
    react(e) {
        const R = Math.random;
        if (e.t === 'shot')
            this.muzzle = 0.05;
        if (e.t === 'hit')
            this.splash(e.x, e.y, e.boss ? 3 : 4, 46);
        if (e.t === 'blast') {
            if (this.rings.length < 14)
                this.rings.push({ x: e.x, y: e.y, r: e.r, life: 0.22 });
            this.kick(1.2);
        }
        if (e.t === 'kill') {
            const big = e.kind === 'boss';
            this.splash(e.x, e.y - (big ? 22 : 9), big ? 130 : 17, big ? 130 : 74);
            this.pool(e.x, e.y, big ? 26 : e.kind === 'crystal' ? 15 : 8 + R() * 3, e.kind);
            // Punkte nur noch bei besonderen Gegnern, sonst verdecken sie die Horde
            if (e.kind !== 'walker' && e.kind !== 'crystal')
                this.pops.push({ x: e.x, y: e.y - (big ? 50 : 20), life: big ? 1.6 : 0.7, text: '+' + e.points, col: e.kind === 'walker' ? '#d9cfb4' : '#ff8a6a' });
            if (big) {
                this.kick(9);
                this.flash = 0.25;
            }
        }
        if (e.t === 'hurt') {
            this.kick(6);
            this.flash = 0.6;
            this.splash(e.x, e.y - 12, 16, 70);
        }
        if (e.t === 'drop' || e.t === 'pickup')
            this.rings.push({ x: e.x, y: e.y - 8, r: e.t === 'pickup' ? 30 : 20, life: 0.22, cold: true });
        if (e.t === 'gem' && e.kind === 'green')
            this.rings.push({ x: e.x, y: e.y, r: 18, life: 0.22, green: true });
        if (e.t === 'shard') {
            this.rings.push({ x: e.x, y: e.y - 16, r: e.last ? 44 : 28, life: 0.22, green: true });
            this.splash(e.x, e.y - 14, 14, 80);
            this.pops.push({ x: e.x, y: e.y - 44, life: 1.1, text: '+' + e.n, col: '#ccff9e' });
            this.kick(e.last ? 5 : 2);
        }
        if (e.t === 'boss')
            this.kick(6);
    }
    kick(n) { if (!this.calm)
        this.shake = Math.max(this.shake, n); }
    splash(x, y, n, v) {
        if (this.bits.length > 420)
            return;
        for (let i = 0; i < n; i++) {
            const a = Math.random() * 6.283, s = Math.random() * v;
            this.bits.push({ x, y: y + 12, z: 12, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.6, vz: 20 + Math.random() * 70, life: 1, col: REDS[Math.floor(Math.random() * 4)], size: Math.random() < 0.3 ? 2 : 1 });
        }
    }
    pool(x, y, r, kind) {
        const X = x + this.ox, R = Math.random, blobs = Array.from({ length: 7 }, () => [(R() - 0.5) * r * 1.9, (R() - 0.5) * r * 0.9, r * (0.2 + R() * 0.35)]);
        const bones = Array.from({ length: kind === 'boss' ? 14 : 4 }, () => [(R() - 0.5) * r * 1.6, (R() - 0.5) * r * 0.8, R() < 0.5]);
        this.street.stain(y, (p, d) => {
            p.e(X, y + d, r, r * 0.5, '#5a0d14');
            for (const [bx, by, br] of blobs)
                p.e(X + bx, y + d + by, br, br * 0.7, '#6d1018');
            p.e(X - r * 0.2, y + d - 1, r * 0.55, r * 0.25, '#8e1a22');
            for (const [bx, by, w] of bones)
                p.r(X + bx, y + d + by, w ? 3 : 1, w ? 1 : 2, kind === 'runner' ? '#c9b3a5' : '#a9a38c');
        });
    }
    // ---- Ein Bild ----
    draw(game, dt, mode) {
        const { g, W, H, ox, spr } = this, hz = game.horizon, py = game.py;
        this.t += dt;
        this.walk += dt * 7;
        this.muzzle -= dt;
        this.flash = Math.max(0, this.flash - dt * 1.3);
        this.shake = Math.max(0, this.shake - dt * 22);
        const move = game.over ? 0 : TUNE.scroll * dt;
        this.street.scroll(move, H);
        this.moveBits(dt, move);
        const sx = Math.round((Math.random() - 0.5) * this.shake), sy = Math.round((Math.random() - 0.5) * this.shake);
        g.setTransform(1, 0, 0, 1, sx, sy);
        this.street.draw(g);
        const gate = game.gate;
        if (gate)
            this.gatePosts(gate.y, gate.fade);
        // Schatten, Zombies, Figur nach Tiefe sortiert
        const list = [...game.enemies].sort((a, b) => a.y - b.y);
        g.fillStyle = 'rgba(8,10,12,.42)';
        for (const e of list)
            g.fillRect(Math.round(e.x + ox - e.half), Math.round(e.y) - 1, Math.round(e.half * 2), 3);
        g.fillRect(Math.round(game.x + ox - 6), py - 1, 12, 3);
        let done = false;
        const me = () => {
            done = true;
            if (game.over || (game.invuln > 0 && Math.floor(this.t * 14) % 2 === 0))
                return;
            const f = spr.player[Math.floor(this.walk) % 4];
            g.drawImage(f, Math.round(game.x + ox) - 10, py - 25 + (this.muzzle > 0 ? 1 : 0));
        };
        for (const e of list) {
            if (!done && e.y > py)
                me();
            this.enemy(e);
        }
        if (!done)
            me();
        for (const b of this.bits) {
            g.fillStyle = b.col;
            g.fillRect(Math.round(b.x + ox), Math.round(b.y - b.z), b.size, b.size);
        }
        this.lights(game, hz, py, sx, sy, mode);
        // Alles Leuchtende kommt nach der Dunkelheit
        if (gate)
            this.gateGlow(game, gate.y, gate.chosen, gate.fade);
        this.gems(game, list);
        for (const p of game.items) {
            const pop = Math.max(0, Math.sin(Math.min(1, p.age * 3) * Math.PI)) * 12, bob = this.calm ? 0 : Math.round(Math.sin(p.age * 5));
            g.drawImage(spr.crates[p.id][Math.floor(p.age * 4) % 2], Math.round(p.x + ox) - 12, Math.round(p.y - 20 - pop) + bob);
        }
        for (const e of list)
            if (e.kind === 'carrier' && Math.floor(e.phase * 2) % 2) {
                g.fillStyle = '#d6fff4';
                g.fillRect(Math.round(e.x + ox) - 2, Math.round(e.y) - 11 + Math.floor(e.phase) % 2, 4, 4);
            }
        if (game.crystal)
            this.crystalBars(game.crystal);
        for (const b of game.bullets) {
            const X = Math.round(b.x + ox), Y = Math.round(b.y), lean = b.vx / 110;
            g.fillStyle = '#c98a3c';
            g.fillRect(X - Math.round(lean), Y + 5, 1, 4);
            g.fillStyle = '#ffe9b0';
            g.fillRect(X, Y, 2, 5);
        }
        if (this.muzzle > 0 && !game.over) {
            const X = Math.round(game.x + ox) + 2, Y = py - 27;
            g.fillStyle = '#ffd58a';
            g.fillRect(X - 2, Y - 1, 6, 3);
            g.fillRect(X, Y - 5, 2, 6);
            g.fillStyle = '#fffbe8';
            g.fillRect(X, Y - 2, 2, 4);
        }
        for (const r of this.rings) {
            const k = 1 - r.life / 0.22, n = 18, rad = r.r * (0.4 + k * 0.6);
            g.fillStyle = r.green ? (k < 0.5 ? '#ccff9e' : '#4be03c') : r.cold ? (k < 0.5 ? '#d6fff4' : '#4fc4b0') : k < 0.35 ? '#fff0c4' : k < 0.7 ? '#ff9a4a' : '#b0401f';
            for (let i = 0; i < n; i++) {
                const a = i / n * 6.283 + k;
                g.fillRect(Math.round(r.x + ox + Math.cos(a) * rad) - 1, Math.round(r.y + Math.sin(a) * rad * 0.8) - 1, 3, 3);
            }
            r.life -= dt;
        }
        this.rings = this.rings.filter(r => r.life > 0);
        // Himmel und Nebel legen sich über die Ferne
        g.drawImage(this.sky, 0, 0);
        g.drawImage(this.veil, 0, hz - 14);
        this.fog(hz - 10, 5, 1, 44);
        this.fog(hz + 10, -8, 0.6, 48);
        this.fog(H * 0.44, 7, 0.4);
        this.fog(H * 0.7, -5, 0.34);
        for (const e of list)
            if (e.y > hz - 2)
                this.eyes(e);
        for (const p of this.pops) {
            this.number(p.text, p.x + ox, p.y, p.col);
            p.y -= dt * 16;
            p.life -= dt;
        }
        this.pops = this.pops.filter(p => p.life > 0);
        g.setTransform(1, 0, 0, 1, 0, 0);
        const danger = Math.max(this.flash, game.hearts === 1 && !game.over && mode === 'play' ? 0.22 + Math.sin(this.t * 5) * 0.08 : 0);
        if (danger > 0) {
            g.globalAlpha = Math.min(1, danger * 1.4);
            g.drawImage(this.edge, 0, 0);
            g.globalAlpha = 1;
        }
    }
    // Kristalle leuchten im Dunkeln, liegen aber am Boden: Zombies verdecken sie.
    gems(game, list) {
        if (!game.gems.length)
            return;
        const { sg, g, ox, spr, W, H } = this;
        const put = (to, c) => {
            const s = spr.gems[c.kind][c.n > 2 || c.kind === 'green' ? 1 : 0][!this.calm && (c.age * 1.3 + c.x * 0.13) % 1.6 < 0.16 ? 1 : 0];
            const hop = c.fly ? 0 : Math.max(0, Math.sin(Math.min(1, c.age * 2.4) * Math.PI)) * 7;
            to.drawImage(s, Math.round(c.x + ox - s.width / 2), Math.round(c.y - s.height + 1 - hop));
        };
        sg.globalCompositeOperation = 'source-over';
        sg.clearRect(0, 0, W, H);
        for (const c of game.gems)
            if (!c.fly)
                put(sg, c);
        sg.globalCompositeOperation = 'destination-out';
        for (const e of list) {
            const L = spr[e.kind][e.look], s = L.frames[Math.floor(e.phase) % 4];
            sg.drawImage(s, Math.round(e.x + ox - s.width / 2), Math.round(e.y) - s.height + 2);
        }
        g.drawImage(this.shine, 0, 0);
        for (const c of game.gems)
            if (c.fly)
                put(g, c);
    }
    moveBits(dt, scroll) {
        for (const b of this.bits) {
            b.x += b.vx * dt;
            b.y += b.vy * dt + scroll;
            b.z += b.vz * dt;
            b.vz -= 260 * dt;
            if (b.z <= 0) {
                b.life = 0;
                const X = b.x + this.ox, r = Math.random();
                this.street.stain(b.y, (p, d) => { p.r(X, b.y + d, b.size + (r < 0.4 ? 1 : 0), b.size, r < 0.5 ? '#6d1018' : '#5a0d14'); });
            }
        }
        this.bits = this.bits.filter(b => b.life > 0);
    }
    enemy(e) {
        // Der Kristallzombie wird dauernd getroffen und blitzt nur ab und zu auf, sonst sähe man ihn nie.
        const lit = e.flash > 0.04 && (e.kind !== 'crystal' || (!this.calm && this.t * 4 % 1 < 0.15));
        const L = this.spr[e.kind][e.look], set = lit ? L.white : L.frames, s = set[Math.floor(e.phase) % 4];
        this.g.drawImage(s, Math.round(e.x + this.ox - s.width / 2), Math.round(e.y) - s.height + 2);
    }
    // Über dem Kristallzombie: vier Lebensviertel, darunter die Zeit, bis er verschwindet
    crystalBars(e) {
        const { g } = this, w = 7, X = Math.round(e.x + this.ox) - 15, Y = Math.round(e.y) - 42, left = Math.max(0, e.stay / TUNE.crystalStay);
        g.fillStyle = '#0b0c10';
        g.fillRect(X - 1, Y - 1, 33, 8);
        for (let i = 0; i < 4; i++) {
            const part = Math.max(0, Math.min(1, e.hp / e.max * 4 - i));
            g.fillStyle = '#1b3a20';
            g.fillRect(X + i * 8, Y, w, 3);
            g.fillStyle = '#4be03c';
            g.fillRect(X + i * 8, Y, Math.ceil(part * w), 3);
        }
        g.fillStyle = left < 0.25 && Math.floor(this.t * 6) % 2 && !this.calm ? '#ff6a5c' : '#e8dcb0';
        g.fillRect(X, Y + 4, Math.ceil(31 * left), 2);
    }
    eyes(e) {
        const L = this.spr[e.kind][e.look], big = e.kind === 'boss', bob = Math.floor(e.phase) % 2;
        this.g.fillStyle = L.eye;
        for (const [dx, dy] of L.eyes)
            this.g.fillRect(Math.round(e.x + this.ox + dx) - (big ? 1 : dx > 0 ? 1 : 0), Math.round(e.y) - dy + bob + 1, big ? 3 : 1, big ? 2 : 1);
    }
    lights(game, hz, py, sx, sy, mode) {
        const { lg, W, H, ox } = this;
        const add = (s, x, y, a) => { lg.globalAlpha = Math.max(0, Math.min(1, a)); lg.drawImage(s, Math.round(x - s.width / 2), Math.round(y - s.height / 2)); };
        lg.globalCompositeOperation = 'source-over';
        lg.globalAlpha = 1;
        lg.fillStyle = game.boss ? '#574f5b' : '#56656e';
        lg.fillRect(0, 0, W, H);
        lg.globalCompositeOperation = 'lighter';
        if (!game.over) {
            lg.globalAlpha = 0.72 + (this.muzzle > 0 ? 0.12 : 0);
            lg.drawImage(this.cone, Math.round(game.x + ox) - 85, py - (this.cone.height - 30) - 6);
        }
        for (const c of this.street.chunks)
            for (const l of c.lamps) {
                const y = c.y + l.y;
                if (y < hz - 60 || y > H + 60)
                    continue;
                if (l.kind === 'lamp')
                    add(this.lamp, l.x, y + 6, Math.sin(this.t * 1.7 + l.seed) > 0.93 && !this.calm ? 0.15 : 0.66);
                else
                    add(this.fire, l.x, y, 0.62 + (this.calm ? 0 : Math.sin(this.t * 11 + l.seed) * 0.06 + Math.sin(this.t * 23 + l.seed) * 0.05));
            }
        if (this.muzzle > 0 && !game.over && !this.calm)
            add(this.spark, game.x + ox + 2, py - 28, 0.7);
        for (const r of this.rings)
            add(this.spark, r.x + ox, r.y, r.life * 4);
        for (const e of game.enemies)
            if (e.kind === 'carrier')
                add(this.charge, e.x + ox, e.y - 9, 0.85);
            else if (e.kind === 'crystal')
                add(this.aura, e.x + ox, e.y - 16, 0.95 - e.look * 0.12);
        for (const c of game.gems)
            if (c.kind === 'green')
                add(this.sheen, c.x + ox, c.y - 4, 0.8);
        for (const p of game.items)
            add(this.charge, p.x + ox, p.y - 8, 0.8);
        if (game.boss?.look === 2)
            add(this.belly, game.boss.x + ox, game.boss.y - 20, 0.8);
        if (game.gate)
            add(this.spark, W / 2, game.gate.y, 0.5 * game.gate.fade);
        lg.globalAlpha = 1;
        this.g.globalCompositeOperation = 'multiply';
        this.g.drawImage(this.light, -sx, -sy);
        this.g.globalCompositeOperation = 'source-over';
        void mode;
    }
    fog(y, speed, a, tall = 96) {
        const x = -(((this.t * speed) % 256) + 256) % 256;
        this.g.globalAlpha = a;
        for (let k = x; k < this.W; k += 256)
            this.g.drawImage(this.mist, Math.round(k), Math.round(y - 14), 256, tall);
        this.g.globalAlpha = 1;
    }
    // ---- Tore ----
    gatePosts(y, fade) {
        const p = new Pen(this.g), Y = Math.round(y), w = (ROAD_R - ROAD_L) / 3;
        this.g.globalAlpha = fade;
        p.r(this.ox + ROAD_L - 4, Y - 42, ROAD_R - ROAD_L + 8, 5, '#7e8587').r(this.ox + ROAD_L - 4, Y - 38, ROAD_R - ROAD_L + 8, 1, '#3a4044');
        for (let x = ROAD_L; x < ROAD_R; x += 12)
            p.r(this.ox + x, Y - 42, 6, 4, '#a4312c');
        for (let i = 0; i <= 3; i++) {
            const x = this.ox + ROAD_L + i * w - 2;
            p.r(x, Y - 44, 5, 46, '#5b6468').r(x, Y - 44, 1, 46, '#98a2a4').r(x + 4, Y - 44, 1, 46, '#2a3034').r(x - 2, Y, 9, 4, '#3a4044');
        }
        this.g.globalAlpha = 1;
    }
    gateGlow(game, y, chosen, fade) {
        const g = this.g, Y = Math.round(y), w = (ROAD_R - ROAD_L) / 3, aim = chosen >= 0 ? chosen : game.slotAt(game.x);
        for (let i = 0; i < 3; i++) {
            const x = Math.round(this.ox + ROAD_L + i * w) + 3, on = i === aim;
            g.globalAlpha = fade * (on ? 0.42 : 0.2);
            g.fillStyle = on ? '#e8dcb0' : '#8fa3a3';
            for (let k = 0; k < 36; k += 2)
                g.fillRect(x, Y - 37 + k + (Math.floor(this.t * 8) % 2), w - 5, 1);
            g.fillRect(x, Y - 37, w - 5, 37);
            g.globalAlpha = fade;
            if (on) {
                g.fillStyle = '#e8dcb0';
                g.fillRect(x, Y - 37, w - 5, 1);
                g.fillRect(x, Y - 1, w - 5, 2);
                g.fillRect(x, Y - 37, 1, 37);
                g.fillRect(x + w - 6, Y - 37, 1, 37);
            }
        }
        g.globalAlpha = 1;
    }
    number(text, x, y, col) {
        const X = Math.round(x - text.length * 2), Y = Math.round(y);
        for (const [c, ox, oy] of [['#0b0c10', 1, 1], [col, 0, 0]]) {
            this.g.fillStyle = c;
            [...text].forEach((ch, i) => FONT[ch]?.forEach((row, r) => { for (let b = 0; b < 3; b++)
                if (row & (4 >> b))
                    this.g.fillRect(X + i * 4 + b + ox, Y + r + oy, 1, 1); }));
        }
    }
}
