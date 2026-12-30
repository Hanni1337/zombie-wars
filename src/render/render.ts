// Setzt das Bild aus seinen Schichten zusammen: ein kleines Pixelbild, das ganzzahlig vergrößert wird.
import { WORLD_W, SKY, FOOT, SCROLL } from '../config/world.ts';
import { makeEdge, fog, glow, round } from './backdrop.ts';
import { Air } from './air.ts';
import { blaze, burning, embers, horizonFire } from './inferno.ts';
import { enemy, eyes, afflicted, crystalBars, blink } from './figures.ts';
import { splash, splashDown, pool, moveBits, bits, flames, arsenal, bullets, muzzleFlash, rings, number, SLASH } from './effects.ts';
import { gems, crates, gatePosts, gateGlow } from './loot.ts';
import { active } from '../game/special.ts';
import { DIVE, auras, blessing, gear, puddle, tumble } from './gear.ts';
import { lights } from './lights.ts';
import type { Art } from './art.ts';
import type { Coin } from '../config/coins.ts';
import { COIN_GLOW } from './icons.ts';
import { canvas } from './sprites.js';
import { placeOf } from '../game/scenery.ts';
import { Street } from './street.ts';
import { Junction, arrows, lurk, lurkEyes } from './junction.ts';
import type { Chunk } from './street.ts';
import { cutting } from '../game/flight.ts';
import { CHOP, machete } from './machete.ts';
import { block, glints, shatter } from './blocks.ts';
import { Sections } from './sections.ts';
import type { Pen } from './sprites.js';
import type { Game } from '../game/game.ts';
import type { GameEvent } from '../game/types.ts';

// Kurzlebige Teilchen. life: Sekunden, die sie noch zu sehen sind
interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; col: string; size: number; dry?: boolean }
interface Pop { x: number; y: number; life: number; text: string; col: string }
interface Ring { x: number; y: number; r: number; life: number; tint?: [string, string] }
interface Slash { side: number; reach: number; half: number; spin: boolean; life: number }
interface Dive { x: number; y: number; life: number }
interface Trail { x: number; y: number; x1: number; y1: number; life: number }
interface Bolt { pts: [number, number][]; life: number; zig: number; cols: [string, string] }

// Farben der Ringe: außen beginnend, dann verblassend
const COLD: [string, string] = ['#d6fff4', '#4fc4b0'], GOLD: [string, string] = ['#fffbe8', '#ffd58a'], GREEN: [string, string] = ['#ccff9e', '#4be03c'];

export class Renderer {
    view: HTMLCanvasElement;
    spr: Art;
    W = 200;
    H = 345;
    ox = 5;
    shake = 0;
    flash = 0;
    calm: boolean; // weniger Bewegung, wenn das Gerät so eingestellt ist
    g: CanvasRenderingContext2D;
    // Ab hier von der Bildgröße abhängig, entsteht in resize()
    light!: HTMLCanvasElement;
    lg!: CanvasRenderingContext2D;
    shine!: HTMLCanvasElement;
    sg!: CanvasRenderingContext2D;
    street!: Street;
    sections!: Sections; // Kurven, Brücken und Hecken, liegen über street
    rolled = 0; // bis hierhin ist die Straße im Bild schon gelaufen
    junction: Junction | null = null; // solange eine Kreuzung im Bild ist
    air!: Air;
    edge!: HTMLCanvasElement;
    cone!: HTMLCanvasElement;
    lamp = round(58, [255, 214, 150]);
    fire = round(64, [255, 140, 62]);
    spark = round(34, [255, 210, 140]);
    torch = round(22, [255, 130, 50]);
    sparkRed = round(16, [255, 90, 70]);
    charge = round(30, [96, 255, 220]);
    vein = round(30, [90, 170, 255]);
    ember = round(26, [255, 80, 100]);
    sheen = Object.fromEntries(Object.entries(COIN_GLOW).map(([id, col]) => [id, round(20, col)])) as Record<Coin, HTMLCanvasElement>;
    aura = round(44, [80, 235, 80]);
    belly = round(46, [255, 110, 40]);
    beacon = round(74, [255, 96, 80]);
    glare = round(42, [255, 104, 44]);
    bits: Bit[] = [];
    pops: Pop[] = [];
    rings: Ring[] = [];
    slashes: Slash[] = []; // Axthiebe
    bolts: Bolt[] = []; // Blitze und Drohnenschüsse
    dives: Dive[] = []; // Krähen im Sturzflug
    trails: Trail[] = []; // Leuchtspuren des Scharfschützen
    cast = { who: '', life: 0 }; // gerade ausgelöste Fähigkeit
    chop = { side: 1, turn: 0, life: 0 }; // letzter Hieb mit dem Buschmesser
    muzzle = 0;
    walk = 0;
    t = 0;
    seen: Game | null = null; // wechselt die Runde, beginnt das Bild von vorn
    constructor(view: HTMLCanvasElement, spr: Art) {
        this.view = view;
        this.spr = spr;
        this.g = view.getContext('2d', { alpha: false })!;
        this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    resize(W: number, H: number) {
        this.W = W;
        this.H = H;
        this.ox = Math.floor((W - WORLD_W) / 2);
        this.view.width = W;
        this.view.height = H;
        this.g.imageSmoothingEnabled = false;
        [this.light, this.lg] = canvas(W, H);
        [this.shine, this.sg] = canvas(W, H);
        this.street = new Street(W, H, this.ox);
        this.sections = new Sections(W, H, this.ox);
        this.junction = null;
        const hz = Math.round(H * SKY), py = Math.round(H * FOOT), len = py - hz + 26;
        this.cone = glow(170, len + 30, [255, 232, 188], (x, y) => {
            const d = len - y, a = Math.abs(x - 85);
            if (d < 0)
                return Math.max(0, 0.75 - Math.hypot(a, d * 1.3) / 36);
            return Math.max(Math.max(0, 1.15 - a / (13 + d * 0.27)) * Math.max(0, 1.12 - d / (len * 1.02)), 0.75 - Math.hypot(a, d) / 36);
        });
        this.air = new Air(this);
        this.seen = null;
        this.edge = makeEdge(this);
    }
    // ---- Ereignisse ----
    react(e: GameEvent) {
        const R = Math.random;
        if (e.t === 'shield')
            this.rings.push({ x: e.x, y: e.y - 10, r: 70, life: 0.22, tint: GOLD }, { x: e.x, y: e.y - 10, r: 38, life: 0.22, tint: GOLD });
        if (e.t === 'revive') {
            this.cast = { who: 'nun', life: 0.7 };
            this.kick(6);
        }
        if (e.t === 'special')
            this.cast = { who: e.who, life: 0.7 };
        if (e.t === 'dive')
            this.dives.push(...e.at.map(([x, y]) => ({ x, y, life: DIVE })));
        if (e.t === 'snipe') {
            this.trails.push({ x: e.x, y: e.y, x1: e.x1, y1: e.y1, life: 0.16 });
            this.kick(1.4);
        }
        if (e.t === 'land')
            splashDown(this, e.x, e.y, e.kind);
        if (e.t === 'shot' && e.gun !== 'turret') {
            this.muzzle = e.gun === 'shotgun' ? 0.09 : 0.05;
            if (e.gun === 'shotgun')
                this.kick(1.6);
        }
        if (e.t === 'swing') {
            this.slashes.push({ ...e, life: SLASH });
            if (e.hits)
                this.kick(e.spin ? 3 : 1.3);
        }
        if (e.t === 'arc')
            this.bolts.push({ pts: e.pts, life: 0.16, zig: 4, cols: ['#7fd8ff', '#f2fdff'] });
        if (e.t === 'beam')
            this.bolts.push({ pts: [[e.x, e.y], [e.x1, e.y1]], life: 0.07, zig: 0, cols: ['#ff6a4a', '#ffd9c4'] });
        if (e.t === 'rage' || e.t === 'evolve')
            this.flash = Math.max(this.flash, 0.3);
        if (e.t === 'hit')
            splash(this, e.x, e.y, e.boss ? 3 : 4, 46);
        if (e.t === 'blast') {
            if (this.rings.length < 14)
                this.rings.push({ x: e.x, y: e.y, r: e.r, life: 0.22 });
            this.kick(1.2);
        }
        if (e.t === 'kill') {
            const big = e.kind === 'boss';
            splash(this, e.x, e.y - (big ? 22 : 9), big ? 130 : 17, big ? 130 : 74);
            pool(this, e.x, e.y, big ? 26 : e.kind === 'crystal' ? 15 : 8 + R() * 3, e.kind);
            // Punkte nur noch bei besonderen Gegnern, sonst verdecken sie die Horde
            if (e.kind !== 'walker' && e.kind !== 'crystal')
                this.pops.push({ x: e.x, y: e.y - (big ? 50 : 20), life: big ? 1.6 : 0.7, text: '+' + e.points, col: '#ff8a6a' });
            if (big) {
                this.kick(9);
                this.flash = 0.25;
            }
        }
        if (e.t === 'hurt') {
            this.kick(6);
            this.flash = 0.6;
            splash(this, e.x, e.y - 12, 16, 70);
        }
        if (e.t === 'drop' || e.t === 'pickup')
            this.rings.push({ x: e.x, y: e.y - 8, r: e.t === 'pickup' ? 30 : 20, life: 0.22, tint: COLD });
        if (e.t === 'gem' && e.kind !== 'red') {
            const [r, g, b] = COIN_GLOW[e.kind];
            this.rings.push({ x: e.x, y: e.y, r: 18, life: 0.22, tint: ['#fffbe8', `rgb(${r},${g},${b})`] });
        }
        if (e.t === 'shard') {
            this.rings.push({ x: e.x, y: e.y - 16, r: e.last ? 44 : 28, life: 0.22, tint: GREEN });
            splash(this, e.x, e.y - 14, 14, 80);
            this.pops.push({ x: e.x, y: e.y - 44, life: 1.1, text: '+' + e.n, col: '#ccff9e' });
            this.kick(e.last ? 5 : 2);
        }
        shatter(this, e);
        if (e.t === 'chop')
            this.chop = { side: e.side, turn: e.turn, life: CHOP };
        if (e.t === 'burst') {
            splash(this, e.x, e.y - 9, 13, 105);
            pool(this, e.x, e.y, 7 + R() * 5, e.kind);
            for (let i = 0; i < 5 && this.bits.length < 700; i++) {
                const a = R() * 6.283, s = 40 + R() * 80;
                this.bits.push({ x: e.x, y: e.y, z: 9, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7, vz: 50 + R() * 80, life: 0.8, col: ['#fff0c4', '#ffb040', '#e8601f'][Math.floor(R() * 3)]!, size: 1 + Math.floor(R() * 2), dry: true });
            }
            if (this.rings.length < 26)
                this.rings.push({ x: e.x, y: e.y - 8, r: 13 + R() * 6, life: 0.22 });
        }
        if (e.t === 'boom') {
            this.rings.push({ x: e.x, y: e.y, r: e.r, life: 0.22 }, { x: e.x, y: e.y, r: e.r * 0.55, life: 0.22 });
            this.kick(6);
            for (let i = 0; i < 26 && this.bits.length < 700; i++) {
                const a = R() * 6.283, s = 30 + R() * 110;
                this.bits.push({ x: e.x, y: e.y + 6, z: 6, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7, vz: 30 + R() * 90, life: 1, col: ['#fff0c4', '#ffb040', '#e8601f', '#5a5452'][Math.floor(R() * 4)]!, size: 2 + Math.floor(R() * 3), dry: true });
            }
            const X = e.x + this.ox;
            this.stain(e.y, (p, d) => { p.e(X, e.y + d, e.r * 0.5, e.r * 0.3, 'rgba(12,10,10,.5)').e(X, e.y + d, e.r * 0.3, e.r * 0.18, 'rgba(8,6,6,.55)'); });
        }
        if (e.t === 'boss')
            this.kick(6);
    }
    kick(n: number) { if (!this.calm)
        this.shake = Math.max(this.shake, n); }
    // Bleibende Spuren auf dem Boden
    stain(y: number, draw: (p: Pen, d: number) => void) {
        this.street.stain(y, draw);
        this.sections.stain(y, draw);
    }
    // Gerade Straße oder Kreuzung. Ist die Drehung vorbei, wird der neue Weg zur geraden Straße.
    roads(game: Game, hz: number) {
        const { g } = this;
        if (!game.crossing) {
            this.junction?.finish();
            this.junction = null;
            this.street.draw(g);
            this.sections.draw(g);
            return;
        }
        this.junction ??= new Junction(this.street, this.H);
        this.junction.follow(game.crossing, hz, this.calm);
        this.junction.paint(g, this.junction.mid, this.junction.y, this.junction.turned);
    }
    // Laternen oder Brandstellen an ihrem Platz auf dem Bildschirm, auch auf den schrägen Wegen einer Kreuzung
    things<T extends { x: number; y: number }>(of: (c: Chunk) => T[]): T[] {
        const on = (chunks: Chunk[]) => chunks.flatMap(c => of(c).map(l => ({ ...l, y: c.y + l.y })));
        return this.junction?.things(of) ?? [...on(this.street.chunks).filter(l => !this.sections.covers(l.y)), ...on(this.sections.chunks)];
    }
    // ---- Ein Bild ----
    draw(game: Game, dt: number, mode: 'play' | 'title') {
        const { g, H, ox, spr } = this, hz = game.horizon, py = game.py;
        this.t += dt;
        const place = mode === 'title' ? 'city' : placeOf(game);
        if (this.seen !== game && (this.junction || this.street.place !== place)) {
            this.junction = null;
            this.street.settle(place);
        }
        this.street.approach(place, hz);
        this.air.follow(game, dt, this.seen !== game, mode === 'title');
        const cut = this.seen !== game;
        this.seen = game;
        const turn = game.crossing?.turn ?? -1;
        // Schritte passen zum Tempo der Straße, beim Abbiegen geht die Figur weiter.
        this.walk += dt * 7 * (turn >= 0 ? 1 : Math.min(2, game.road / SCROLL));
        this.muzzle -= dt;
        this.chop.life -= dt;
        this.flash = Math.max(0, this.flash - dt * 1.3);
        this.shake = Math.max(0, this.shake - dt * 22);
        // Hinter dem Titel läuft kein Spiel, dort wandert die Straße von allein.
        const move = mode === 'title' ? game.road * dt : cut ? 0 : game.rolled - this.rolled;
        this.rolled = game.rolled;
        // Was in der Luft ist, fährt mit der Kamera mit.
        for (const o of [...this.bits, ...this.pops, ...this.rings])
            o.y += game.shifted;
        this.street.scroll(move + game.shifted, H);
        game.shifted = 0;
        this.sections.follow(game.segments);
        moveBits(this, dt, move);
        const sx = Math.round((Math.random() - 0.5) * this.shake), sy = Math.round((Math.random() - 0.5) * this.shake);
        g.setTransform(1, 0, 0, 1, sx, sy);
        this.roads(game, hz);
        const fork = game.crossing;
        if (fork)
            lurk(this, fork);
        const gate = game.gate;
        if (gate)
            gatePosts(this, gate.y, gate.fade);
        for (const z of game.zones)
            if (z.kind === 'fire')
                flames(this, z);
            else
                puddle(this, z);
        // Schatten, Zombies, Figur nach Tiefe sortiert
        const list = [...game.enemies, ...(game.flight?.mob.filter(e => e.hp > 0 && e.y < H + 24) ?? [])].sort((a, b) => a.y - b.y);
        g.fillStyle = 'rgba(8,10,12,.42)';
        for (const e of list)
            g.fillRect(Math.round(e.x + ox - e.half), Math.round(e.y) - 1, Math.round(e.half * 2), 3);
        g.fillRect(Math.round(game.x + ox - 6), py - 1, 12, 3);
        // Die Sonne steht hinter der Horde, lange Schatten fallen auf dich zu.
        const long = Math.round(this.air.blend(l => l.shadow));
        if (long > 0) {
            g.fillStyle = 'rgba(30,14,20,.3)';
            for (const e of list)
                g.fillRect(Math.round(e.x + ox - e.half * 0.7), Math.round(e.y) + 2, Math.round(e.half * 1.4), Math.round(long * e.tall / 19));
            g.fillRect(Math.round(game.x + ox - 4), py + 2, 8, long);
        }
        let done = false;
        const me = () => {
            done = true;
            const rolling = active(game, 'drifter');
            if (game.over || (!rolling && game.invuln > 0 && Math.floor(this.t * 14) % 2 === 0))
                return;
            const knife = cutting(game), id = game.character.id;
            const f = (knife ? spr.bare[id]! : this.slashes.length ? spr.swing : spr.heroes[id]!)[Math.floor(this.walk) % 4]!;
            if (knife && !game.aim)
                machete(this, game, py);
            if (rolling)
                tumble(this, f, game.x + ox, py);
            else
                g.drawImage(f, Math.round(game.x + ox) - f.width / 2, py + 2 - f.height + (this.muzzle > 0 ? 1 : 0));
            if (knife && game.aim)
                machete(this, game, py);
        };
        const walls = game.blocks.filter(b => b.y > hz - 30 && b.y - b.deep < H + 20).sort((a, b) => a.y - b.y);
        let w = 0;
        for (const e of list) {
            for (; w < walls.length && walls[w]!.y <= e.y; w++) {
                if (!done && walls[w]!.y > py)
                    me();
                block(this, walls[w]!);
            }
            if (!done && e.y > py)
                me();
            enemy(this, e);
        }
        for (; w < walls.length; w++) {
            if (!done && walls[w]!.y > py)
                me();
            block(this, walls[w]!);
        }
        if (!done)
            me();
        bits(this);
        const blazes = burning(this, hz);
        lights(this, game, hz, py, sx, sy, blazes);
        // Alles Leuchtende kommt nach der Dunkelheit
        if (fork)
            arrows(this, fork);
        if (gate)
            gateGlow(this, game, gate.y, gate.chosen, gate.fade);
        blaze(this, blazes);
        glints(this, walls);
        gems(this, game, list);
        crates(this, game);
        blink(this, list);
        if (game.crystal)
            crystalBars(this, game.crystal);
        afflicted(this, list);
        arsenal(this, game, py, dt);
        auras(this, game, py);
        gear(this, game, py, dt);
        blessing(this, game, py, dt);
        bullets(this, game);
        if (this.muzzle > 0 && !game.over && !cutting(game) && game.character.weapon !== 'holy')
            muzzleFlash(this, game, py);
        rings(this, dt);
        // Himmel und Nebel legen sich über die Ferne
        this.air.both(s => g.drawImage(s.sky, 0, 0));
        this.air.both(s => g.drawImage(s.veil, 0, hz - 14));
        fog(this, hz - 10, 5, 1, 44);
        fog(this, hz + 10, -8, 0.6, 48);
        fog(this, H * 0.44, 7, 0.4);
        fog(this, H * 0.7, -5, 0.34);
        horizonFire(this, hz);
        embers(this);
        for (const e of list)
            if (e.y > hz - 2)
                eyes(this, e);
        if (fork)
            lurkEyes(this, fork, hz);
        for (const p of this.pops) {
            number(this, p.text, p.x + ox, p.y, p.col);
            p.y -= dt * 16;
            p.life -= dt;
        }
        this.pops = this.pops.filter(p => p.life > 0);
        g.setTransform(1, 0, 0, 1, 0, 0);
        if (this.calm && turn >= 0) {
            g.globalAlpha = 1 - Math.abs(turn * 2 - 1);
            g.fillStyle = '#0b0c10';
            g.fillRect(0, 0, this.W, H);
            g.globalAlpha = 1;
        }
        const f = game.flight, near = f?.phase === 'run' ? Math.max(0, 1 - (f.front - py) / 80) * 0.45 : 0;
        if (f && f.sprint > 0)
            this.kick(1.6);
        const danger = Math.max(this.flash, near, game.life < game.maxLife * 0.3 && !game.over && mode === 'play' ? 0.22 + Math.sin(this.t * 5) * 0.08 : 0);
        if (danger > 0) {
            g.globalAlpha = Math.min(1, danger * 1.4);
            g.drawImage(this.edge, 0, 0);
            g.globalAlpha = 1;
        }
    }
}
