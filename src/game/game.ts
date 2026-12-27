// Spiellogik ohne Grafik und Ton. Alles, was man sehen oder hören soll,
// wird als Ereignis gemeldet. So lässt sich das Spiel auch ohne Browser testen.
import { WORLD_W, ROAD_L, ROAD_R, SKY, FOOT, SCROLL } from '../config/world.ts';
import { PLAYER, CHARACTERS } from '../config/player.ts';
import { WAVES } from '../config/waves.ts';
import { ZOMBIES } from '../config/zombies.ts';
import { BOSSES } from '../config/bosses.ts';
import { SHOTS } from '../config/weapons.ts';
import { LOOT, UPGRADES } from '../config/loot.ts';
import { SHELTER } from '../config/shelter.ts';
import { choose, levelUp, xpFor } from './levels.ts';
import { fireArms, focusOf, ignite, moveArms, newArm, spreadFire } from './weapons.ts';
import type { Character } from '../config/player.ts';
import type { Choice } from './levels.ts';
import type { Arm } from './weapons.ts';
import type { Bullet, Enemy, GameEvent, Gate, Gem, GemKind, Item, Shot, Zone } from './types.ts';
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
// Was von ungesicherten grünen Kristallen nach dem Scheitern bleibt, zugunsten des Spielers gerundet
export const rescued = (n: number): number => Math.ceil(n * (1 - SHELTER.greenLoss));
export class Game {
    h: number;
    x = WORLD_W / 2;
    target = WORLD_W / 2;
    hearts = PLAYER.hearts;
    invuln = 0;
    score = 0;
    kills = 0;
    wave = 0;
    bossCount = 0;
    over = false;
    time = 0;
    enemies: Enemy[] = [];
    bullets: Bullet[] = [];
    items: Item[] = []; // Power-ups, die auf der Straße liegen
    gems: Gem[] = []; // Kristalle auf der Straße
    red = 0; // gilt nur in dieser Runde, zum Einkaufen nach dem Boss
    green = 0; // in dieser Runde gefunden, wird mit nach Hause genommen ...
    safe = 0; // ... davon gesichert. Den Rest sichert erst der nächste Boss.
    shop: string[] | null = null; // offener Laden: Liste der Angebote. Solange steht das Spiel still.
    sold: string[] = []; // was in diesem Laden schon gekauft ist
    shopIn = -1;
    perks: Record<string, number>;
    gate: Gate | null = null;
    boss: Enemy | null = null;
    crystal: Enemy | null = null; // der Kristallzombie, solange er da ist
    crystalIn = -1;
    crystalCount = 0;
    levels: Record<string, number> = {};
    events: GameEvent[] = [];
    gateCount = 0;
    dropCount = 0;
    nextDrop = LOOT.firstDrop;
    lastDrop = 0;
    carriers = 0; // Träger, die mit dem nächsten Schub kommen
    lastId = '';
    owed = 0;
    character!: Character; // eine aus CHARACTERS
    arms!: Arm[]; // Waffen, die erste gehört zur Figur
    shots: Shot[] = []; // Granaten und Sägeblätter unterwegs
    zones: Zone[] = []; // brennende Streifen auf der Straße
    xp = 0; // Erfahrung seit dem letzten Aufstieg
    rank = 1;
    choice: Choice | null = null; // offene Auswahl nach einem Aufstieg. Solange steht das Spiel still.
    left = 0;
    spawnIn = 0;
    lull = 1;
    warnIn = -1;
    rnd: () => number;
    constructor(h: number, perks: Record<string, number> = {}, who = CHARACTERS[0]!.id, rnd = Math.random) {
        this.h = h;
        this.perks = perks;
        this.rnd = rnd;
        this.enlist(who);
        this.hearts = Math.min(this.maxHearts, this.baseHearts + this.perk('heart'));
    }
    enlist(who: string) {
        this.character = CHARACTERS.find(c => c.id === who) ?? CHARACTERS[0]!;
        this.arms = [newArm(this.character.weapon)];
    }
    get baseHearts() { return PLAYER.hearts + this.character.hearts; }
    get maxHearts() { return PLAYER.maxHearts + this.character.hearts; }
    get xpProgress() { return clamp(this.xp / xpFor(this.rank), 0, 1); }
    choose(i: number) { choose(this, i); }
    perk(id: string) { return this.perks[id] ?? 0; }
    // Figur steht fest auf dieser Höhe, knapp über dem unteren Rand.
    get py() { return Math.round(this.h * FOOT); }
    // Ab hier tauchen Zombies aus dem Nebel auf.
    get horizon() { return Math.round(this.h * SKY); }
    // Hohe und flache Bildschirme sollen gleich schwer sein.
    get stretch() { return (this.py - this.horizon) / 235; }
    level(id: string) { return this.levels[id] ?? 0; }
    // Laden und Unterschlupf wirken auf alle Waffen gleich.
    get power() { return (1 + LOOT.damageStep * this.level('damage')) * Math.pow(1 + SHELTER.perkDamage, this.perk('damage')); }
    get haste() { return Math.pow(LOOT.rateStep, this.level('rate')) / (1 + SHELTER.perkRate * this.perk('rate')); }
    get dropProgress() { return clamp((this.kills - this.lastDrop) / (this.nextDrop - this.lastDrop), 0, 1); }
    // Grüne Kristalle, die beim Scheitern auf dem Spiel stehen, und was davon übrig bliebe
    get risk() { return this.green - this.safe; }
    get kept() { return this.safe + rescued(this.risk); }
    save() {
        const { score, kills, wave, bossCount, hearts, levels, gateCount, dropCount, nextDrop, lastDrop, red, green, safe, crystalCount, owed, xp, rank, choice } = this;
        return { score, kills, wave, bossCount, hearts, levels: { ...levels }, gateCount, dropCount, nextDrop, lastDrop, red, green, safe, crystalCount, owed, xp, rank, choice, who: this.character.id, arms: this.arms.map(a => ({ ...a })), shopIn: this.shop ? 0.5 : this.shopIn };
    }
    load(s: ReturnType<Game['save']> & { nextGate?: number; lastGate?: number }) {
        const { nextGate, lastGate, who, ...rest } = s;
        this.enlist(who);
        // Spielstände von vor den Power-ups zählten an derselben Stelle bis zum nächsten Tor.
        if (nextGate !== undefined)
            Object.assign(rest, { dropCount: s.gateCount, nextDrop: nextGate, lastDrop: lastGate });
        Object.assign(this, rest);
        // In älteren Spielständen war jeder grüne Kristall sofort sicher.
        this.safe = s.safe ?? this.green;
        this.wave = Math.max(0, s.wave - 1);
        // Die Welle beginnt von vorn, ihr Kristallzombie auch.
        this.crystalCount = Math.floor(this.wave / ZOMBIES.crystalEvery);
    }
    // Der Finger schiebt die Figur relativ: Auftippen allein bewegt sie nicht.
    drag(dx: number) {
        const t = clamp(this.target + dx * PLAYER.drag, this.x - PLAYER.lead, this.x + PLAYER.lead);
        this.target = clamp(t, ROAD_L + 6, ROAD_R - 6);
    }
    step(dt: number) {
        if (this.over || this.shop || this.choice)
            return;
        this.time += dt;
        this.invuln = Math.max(0, this.invuln - dt);
        // Weich anlaufen und abbremsen, nie schneller als das Höchsttempo.
        const reach = PLAYER.playerSpeed * dt;
        const way = clamp(this.target, ROAD_L + 6, ROAD_R - 6) - this.x;
        this.x += clamp(way * Math.min(1, PLAYER.playerEase * dt), -reach, reach);
        this.direct(dt);
        fireArms(this, dt);
        this.moveBullets(dt);
        moveArms(this, dt);
        this.enemies = this.enemies.filter(e => e.hp > 0);
        this.moveEnemies(dt);
        this.moveItems(dt);
        this.moveGems(dt);
        this.moveGate(dt);
        levelUp(this);
    }
    // ---- Regie: Wellen, Träger, Bosse. Nach jedem Boss öffnet der Laden. ----
    direct(dt: number) {
        if (this.kills >= this.nextDrop) {
            this.carriers++;
            this.dropCount++;
            this.lastDrop = this.nextDrop;
            this.nextDrop += LOOT.dropStep + LOOT.dropStepGrow * this.dropCount;
        }
        if (this.crystalIn >= 0) {
            this.crystalIn -= dt;
            if (this.crystalIn < 0)
                this.spawnCrystal();
        }
        if (this.shopIn >= 0) {
            this.shopIn -= dt;
            if (this.shopIn < 0)
                this.openShop();
            return;
        }
        if (this.owed > 0 && !this.gate && !this.boss && this.warnIn < 0) {
            this.owed--;
            this.openGate();
        }
        if (this.warnIn >= 0) {
            this.warnIn -= dt;
            if (this.warnIn < 0)
                this.spawnBoss();
            return;
        }
        this.spawnIn -= dt;
        if (this.boss) {
            if (this.spawnIn <= 0) {
                const n = 4 + this.bossCount * 2;
                this.horde(n);
                this.spawnIn = n / (this.flow * BOSSES.bossFlow);
            }
            return;
        }
        if (this.left > 0) {
            if (this.spawnIn <= 0) {
                const size = Math.min(WAVES.packMax, WAVES.pack + this.wave * WAVES.packGrow);
                const pack = Math.min(this.left, Math.round(size * (0.7 + this.rnd() * 0.6)));
                this.horde(pack);
                this.left -= pack;
                // Vor den Toren etwas Luft lassen, damit man in Ruhe wählen kann.
                this.spawnIn = pack / this.flow * (this.gate ? 1.4 : 1);
            }
            return;
        }
        this.lull -= dt;
        if (this.enemies.length > 2 && this.lull > -5)
            return;
        if (this.lull > 0)
            return;
        if (this.wave > 0 && this.wave % BOSSES.bossEvery === 0 && this.bossCount < this.wave / BOSSES.bossEvery) {
            if (this.gate || this.crystal || this.crystalIn >= 0)
                return;
            this.warnIn = 2.2;
            this.events.push({ t: 'warn', n: this.bossCount + 1 });
            return;
        }
        this.wave++;
        this.left = WAVES.waveSize + WAVES.waveSizeGrow * this.wave;
        this.lull = 1.2;
        this.spawnIn = 0.6;
        if (this.wave % ZOMBIES.crystalEvery === 0 && !this.crystal)
            this.crystalIn = ZOMBIES.crystalAt;
        this.events.push({ t: 'wave', n: this.wave });
    }
    // Wie viel ein Zombie in dieser Welle aushält, verglichen mit der ersten.
    get toughness() {
        const steps = WAVES.hpSteps, over = this.wave - steps.length;
        return over <= 0 ? steps[Math.max(0, this.wave - 1)]! : steps.at(-1)! * Math.pow(WAVES.hpGrow, over);
    }
    get flow() { return Math.min(WAVES.flowMax, WAVES.flow + (this.wave - 1) * WAVES.flowGrow); }
    // Ein Schub: ein unordentlicher Haufen, mal schmal und dicht, mal über die ganze Straße.
    horde(n: number) {
        const room = ROAD_R - ROAD_L - 16, wide = Math.min(room, Math.max(44, room * (0.35 + this.rnd() * 0.75)));
        const from = ROAD_L + 8 + this.rnd() * (room - wide), perRow = Math.max(3, Math.floor(wide / 13));
        const fast = this.wave >= 2 ? Math.min(0.3, 0.06 + this.wave * 0.02) : 0;
        for (let i = 0; i < n && this.enemies.length < WAVES.crowd; i++) {
            const col = i % perRow, row = Math.floor(i / perRow);
            const x = from + (col + 0.5 + (row % 2 ? 0.25 : -0.25)) * (wide / perRow) + (this.rnd() - 0.5) * 7;
            // Träger laufen vorn mit, damit man sie früh sieht.
            const carrier = this.carriers > 0 && i === Math.floor(perRow / 2);
            if (carrier) {
                this.carriers--;
                this.events.push({ t: 'carrier' });
            }
            this.spawn(carrier ? 'carrier' : this.rnd() < fast ? 'runner' : 'walker', x, row);
        }
    }
    spawn(kind: 'walker' | 'runner' | 'carrier', x = ROAD_L + 10 + this.rnd() * (ROAD_R - ROAD_L - 20), row = 0) {
        const w = this.wave - 1;
        const base = kind === 'runner' ? ZOMBIES.runnerHp : ZOMBIES.walkerHp;
        let hp = Math.round(base * this.toughness);
        if (kind === 'carrier')
            hp = hp * ZOMBIES.carrierHp + ZOMBIES.carrierExtra;
        this.enemies.push({
            kind, hp, max: hp, half: kind === 'runner' ? 5 : 6.5, tall: kind === 'runner' ? 15 : 19,
            x: clamp(x, ROAD_L + 7, ROAD_R - 7), y: this.horizon + 4 - row * 10 - this.rnd() * 8,
            speed: (kind === 'runner' ? ZOMBIES.runnerSpeed : ZOMBIES.walkerSpeed) * (1 + w * WAVES.speedGrow) * (0.88 + this.rnd() * 0.24),
            look: kind === 'carrier' ? 0 : Math.floor(this.rnd() * 4), phase: this.rnd() * 6, flash: 0, push: 0, shove: 0, past: false,
        });
    }
    // Kristallzombie: Er steht auf der Seite, auf der die Figur gerade nicht ist.
    // Hinter ihm bleibt die Horde heil, denn er schluckt jede Kugel.
    spawnCrystal() {
        this.crystalCount++;
        const hp = Math.round(Math.max(ZOMBIES.crystalHp * ZOMBIES.walkerHp * this.toughness, ZOMBIES.crystalFire * focusOf(this)));
        this.crystal = {
            kind: 'crystal', hp, max: hp, half: 10, tall: 28, x: this.x > WORLD_W / 2 ? ROAD_L + 16 : ROAD_R - 16, y: this.horizon + 2,
            speed: 14, look: 0, phase: 0, flash: 0, push: 0, shove: 0, past: false, here: false, stay: ZOMBIES.crystalStay,
        };
        this.enemies.push(this.crystal);
        this.events.push({ t: 'crystal', n: this.crystalCount });
    }
    get crystalY() { return this.horizon + (this.py - this.horizon) * ZOMBIES.crystalSpot; }
    moveCrystal(e: Enemy, dt: number) {
        const s = this.stretch;
        if (!e.here) {
            e.y = Math.min(this.crystalY, e.y + 130 * s * dt);
            e.here = e.y >= this.crystalY;
            return;
        }
        e.stay! -= dt;
        if (e.stay! > 0)
            return;
        e.y -= 90 * s * dt;
        if (e.y < this.horizon) {
            e.hp = 0; // weg, ohne Beute
            this.crystal = null;
        }
    }
    // Jedes verlorene Viertel zahlt aus, das letzte am meisten. look zeigt, wie viele schon weg sind.
    crystalPay(e: Enemy) {
        while (e.look < 4 && e.hp <= e.max * (1 - (e.look + 1) / 4)) {
            const n = Math.round(ZOMBIES.crystalGreen[e.look]! * (1 + ZOMBIES.crystalGreenGrow * (this.crystalCount - 1)) * (1 + SHELTER.perkLuck * this.perk('luck')));
            for (let i = 0; i < n; i++)
                this.gem('green', e.x + (this.rnd() - 0.5) * 14, e.y + 3 - this.rnd() * 6);
            e.look++;
            this.events.push({ t: 'shard', x: e.x, y: e.y, n, last: e.look === 4 });
        }
        e.look = Math.min(3, e.look);
    }
    spawnBoss() {
        this.bossCount++;
        const hp = Math.round(BOSSES.bossHp * (this.bossCount > 1 ? BOSSES.bossHpWall * Math.pow(BOSSES.bossHpGrow, this.bossCount - 2) : 1));
        this.boss = {
            kind: 'boss', hp, max: hp, half: 18, tall: 44, x: WORLD_W / 2, y: this.horizon + 8,
            speed: BOSSES.bossSpeed * (1 + 0.08 * (this.bossCount - 1)), look: (this.bossCount - 1) % 3, phase: 0, flash: 0, push: 0, shove: 0, past: false,
        };
        this.enemies.push(this.boss);
        this.spawnIn = 3;
        this.events.push({ t: 'boss', n: this.bossCount });
    }
    openGate() {
        this.gateCount++;
        const pool = this.pool();
        const options: string[] = [];
        while (options.length < 3 && pool.length)
            options.push(pool.splice(Math.floor(this.rnd() * pool.length), 1)[0]!.id);
        while (options.length < 3)
            options.push('bounty');
        this.gate = { y: this.horizon + 6, options, chosen: -1, fade: 1 };
        this.events.push({ t: 'gate' });
    }
    pool() { return UPGRADES.filter(u => u.id !== 'bounty' && this.level(u.id) < u.max && !(u.id === 'heal' && this.hearts >= this.maxHearts)); }
    // ---- Power-ups: Ein Träger lässt es fallen, es bleibt auf der Straße liegen ----
    drop(x: number, y: number) {
        const all = this.pool(), fresh = all.filter(u => u.id !== this.lastId), from = fresh.length ? fresh : all;
        const id = from[Math.floor(this.rnd() * from.length)]!.id;
        this.lastId = id;
        this.items.push({ id, x: clamp(x, ROAD_L + 12, ROAD_R - 12), y: Math.max(y, this.horizon + 12), age: 0 });
        this.events.push({ t: 'drop', x, y });
    }
    moveItems(dt: number) {
        const py = this.py;
        this.items = this.items.filter(p => {
            p.age += dt;
            p.y += SCROLL * dt; // liegt still auf dem Asphalt und wandert mit ihm
            const dx = this.x - p.x, near = p.y > py - 30 && p.y < py + 12;
            if (near && Math.abs(dx) < LOOT.magnet)
                p.x += clamp(dx, -90 * dt, 90 * dt);
            if (near && p.y > py - 16 && Math.abs(this.x - p.x) < LOOT.grab) {
                this.take(p.id);
                this.events.push({ t: 'pickup', id: p.id, x: p.x, y: p.y });
                return false;
            }
            return p.y < this.h + 14;
        });
    }
    // ---- Kristalle: rote gelten für diese Runde, grüne nimmt man mit nach Hause ----
    loot(e: Enemy) {
        if (e.kind === 'crystal')
            return; // hat schon Viertel für Viertel gezahlt
        if (e.kind === 'boss') {
            const n = this.bossCount - 1;
            for (let i = BOSSES.bossRed + BOSSES.bossRedGrow * n; i > 0; i--)
                this.gem('red', e.x + (this.rnd() - 0.5) * 70, e.y - this.rnd() * 34);
            for (let i = Math.round((BOSSES.bossGreen + BOSSES.bossGreenGrow * n) * (1 + SHELTER.perkLuck * this.perk('luck'))); i > 0; i--)
                this.gem('green', e.x + (this.rnd() - 0.5) * 50, e.y - this.rnd() * 30);
            // Was noch auf der Straße liegt, fliegt zur Belohnung ganz von selbst zu dir.
            for (const c of this.gems)
                c.fly = Math.max(c.fly, 0.001);
            return;
        }
        if (this.rnd() < LOOT.gemGreen[e.kind] * (1 + SHELTER.perkLuck * this.perk('luck')))
            this.gem('green', e.x, e.y);
        else if (this.rnd() < LOOT.gemRed[e.kind])
            this.gem('red', e.x, e.y);
    }
    gem(kind: GemKind, x: number, y: number) {
        if (kind === 'red' && this.gems.length >= LOOT.gemMax) {
            const last = this.gems.findLast(c => c.kind === 'red' && !c.fly);
            if (last) {
                last.n++;
                return;
            }
        }
        this.gems.push({ kind, n: 1, x: clamp(x + (this.rnd() - 0.5) * 8, ROAD_L + 4, ROAD_R - 4), y: Math.max(y - this.rnd() * 5, this.horizon + 6), age: this.rnd(), fly: 0 });
    }
    moveGems(dt: number) {
        const tx = this.x, ty = this.py - 9, reach = LOOT.gemPull * (1 + SHELTER.perkMagnet * this.perk('magnet'));
        this.gems = this.gems.filter(c => {
            c.age += dt;
            const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
            if (!c.fly) {
                c.y += SCROLL * dt;
                if (d < reach)
                    c.fly = 0.001;
                return c.y < this.h + 8;
            }
            // Fliegt immer schneller auf die Figur zu und kommt so sicher an.
            c.fly += dt;
            const way = (90 + 620 * c.fly) * dt;
            if (d <= way + 5) {
                this[c.kind] += c.n;
                if (c.kind === 'red')
                    this.xp += c.n;
                // Zwischen dem Tod des Bosses und dem Laden ist alles gleich sicher.
                if (c.kind === 'green' && this.shopIn >= 0)
                    this.safe += c.n;
                this.events.push({ t: 'gem', kind: c.kind, n: c.n, x: tx, y: ty });
                return false;
            }
            c.x += dx / d * way;
            c.y += dy / d * way;
            return true;
        });
    }
    // ---- Laden nach dem Boss ----
    openShop() {
        const pool = this.pool(), offers: string[] = [];
        // Wer verletzt ist, findet immer einen Verband.
        const heal = pool.findIndex(u => u.id === 'heal');
        if (heal >= 0 && this.hearts < this.baseHearts)
            offers.push(pool.splice(heal, 1)[0]!.id);
        while (offers.length < LOOT.shopOffers && pool.length)
            offers.push(pool.splice(Math.floor(this.rnd() * pool.length), 1)[0]!.id);
        this.shop = offers;
        this.sold = [];
        this.events.push({ t: 'shop' });
    }
    price(id: string) {
        const u = UPGRADES.find(o => o.id === id)!, step = id === 'heal' ? this.bossCount - 1 : this.level(id);
        return Math.round(u.price * (1 + LOOT.priceGrow * step) * (1 - SHELTER.perkHaggle * this.perk('haggle')));
    }
    // 'sold': hier schon gekauft, 'full': mehr geht nicht, 'poor': zu wenig rote Kristalle, 'ok': kaufbar
    canBuy(id: string) { return this.sold.includes(id) ? 'sold' : !this.pool().some(u => u.id === id) ? 'full' : this.red < this.price(id) ? 'poor' : 'ok'; }
    buy(id: string) {
        if (!this.shop?.includes(id) || this.canBuy(id) !== 'ok')
            return false;
        this.red -= this.price(id);
        this.take(id);
        this.sold.push(id);
        return true;
    }
    closeShop() { this.shop = null; }
    slotAt(x: number) { return clamp(Math.floor((x - ROAD_L) / ((ROAD_R - ROAD_L) / 3)), 0, 2); }
    moveGate(dt: number) {
        const g = this.gate;
        if (!g)
            return;
        g.y += LOOT.gateSpeed * this.stretch * dt;
        if (g.chosen < 0 && g.y >= this.py - 2) {
            g.chosen = this.slotAt(this.x);
            const id = g.options[g.chosen]!;
            this.take(id);
            this.events.push({ t: 'upgrade', id, slot: g.chosen });
        }
        if (g.chosen >= 0) {
            g.fade -= dt * 1.8;
            if (g.fade <= 0)
                this.gate = null;
        }
    }
    take(id: string) {
        if (id === 'heal')
            this.hearts = Math.min(this.maxHearts, this.hearts + 1);
        else if (id === 'bounty')
            this.score += LOOT.bounty;
        else
            this.levels[id] = this.level(id) + 1;
    }
    // ---- Kugeln. Wann welche Waffe feuert, steht in weapons.ts ----
    moveBullets(dt: number) {
        // Zombies nach Höhe in Streifen einsortieren, damit nicht jede Kugel jeden Zombie prüft.
        const rows: Enemy[][] = [], row = (y: number) => Math.max(0, Math.floor(y / 24));
        for (const e of this.enemies)
            for (let r = row(e.y - e.tall); r <= row(e.y); r++)
                (rows[r] ??= []).push(e);
        this.bullets = this.bullets.filter(b => {
            const from = b.y;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.gone += SHOTS.bulletSpeed * dt;
            for (let r = row(from); r >= row(b.y); r--) for (const e of rows[r] ?? []) {
                if (e.hp <= 0 || Math.abs(e.x - b.x) > e.half + 1 || b.y > e.y || from < e.y - e.tall || b.hit.includes(e))
                    continue;
                // Schrot verliert mit der Entfernung an Kraft.
                const k = Math.min(1, b.gone / b.reach), dmg = b.dmg + (b.far - b.dmg) * k;
                this.hurtEnemy(e, dmg, b.x, Math.max(b.y, e.y - e.tall * 0.6));
                if (b.blast > 0)
                    this.explode(b.x, e.y - e.tall / 2, 12 + b.blast * 6, e, dmg * (b.strong ? 1.75 : 1));
                if (b.burn)
                    ignite(e, 2, b.burn);
                if (b.recoil && k < 0.45 && e.kind !== 'boss' && e.kind !== 'crystal')
                    e.shove = Math.max(e.shove, 190);
                if (e.kind === 'crystal' || b.pierce-- <= 0)
                    return false;
                b.hit.push(e);
            }
            return b.gone < b.reach && b.y > this.horizon - 6 && b.x > 0 && b.x < WORLD_W;
        });
        this.enemies = this.enemies.filter(e => e.hp > 0);
    }
    // whole: voller Schaden für alle im Umkreis, sonst nur der Anteil für Splitter
    explode(x: number, y: number, r: number, skip: Enemy | null, amount: number, whole = false) {
        this.events.push({ t: 'blast', x, y, r });
        for (const e of this.enemies) {
            if (e === skip || e.hp <= 0 || (whole && e.kind === 'crystal'))
                continue;
            if (Math.hypot(e.x - x, e.y - e.tall / 2 - y) < r + e.half)
                this.hurtEnemy(e, amount * (whole ? 1 : SHOTS.blastDamage), e.x, e.y - e.tall / 2);
        }
    }
    // quiet: Feuer schadet ohne Rückstoß, Blitzen und Trefferton
    hurtEnemy(e: Enemy, amount: number, x: number, y: number, quiet = false) {
        if (e.hp <= 0)
            return;
        e.hp -= amount;
        if (!quiet) {
            e.flash = 0.09;
            if (e.kind !== 'boss')
                e.push = Math.max(e.push, 26);
            this.events.push({ t: 'hit', x, y, boss: e.kind === 'boss' });
        }
        if (e.kind === 'crystal')
            this.crystalPay(e);
        if (e.hp > 0)
            return;
        const points = ZOMBIES.points[e.kind] * (e.kind === 'boss' ? this.bossCount : 1);
        this.score += points;
        this.kills++;
        this.events.push({ t: 'kill', x: e.x, y: e.y, kind: e.kind, look: e.look, points });
        this.loot(e);
        if (e.burn && e.wild)
            spreadFire(this, e);
        if (e.kind === 'carrier')
            this.drop(e.x, e.y);
        if (e === this.crystal)
            this.crystal = null;
        if (e === this.boss) {
            this.boss = null;
            this.events.push({ t: 'bank', n: this.risk, points });
            this.safe = this.green;
            if (LOOT.bossGate)
                this.owed++;
            this.shopIn = LOOT.shopDelay;
            this.lull = 2;
        }
    }
    // ---- Zombies ----
    // Treffer gibt es nur von vorn: in dem Moment, in dem ein Zombie auf Höhe der
    // Figur ankommt und ihr im Weg steht. Wer daneben ankommt, läuft unten aus
    // dem Bild und kann nichts mehr anrichten, auch nicht von der Seite.
    moveEnemies(dt: number) {
        const py = this.py, s = this.stretch, front = py - 6;
        for (const e of this.enemies) {
            e.flash = Math.max(0, e.flash - dt);
            if (e.kind === 'crystal') {
                e.phase += dt * 2.6;
                this.moveCrystal(e, dt);
                continue;
            }
            if ((e.freeze ?? 0) > 0)
                continue;
            e.phase += dt * e.speed * (e.kind === 'boss' ? 0.28 : 0.16);
            const dx = this.x - e.x, gap = py - e.y, before = e.y;
            const free = !e.past && gap > ZOMBIES.dodge * s; // noch weit genug weg, um die Richtung zu ändern
            if (e.kind === 'boss') {
                if (e.push > 0) {
                    e.y = Math.max(this.horizon + 20, e.y - e.push * dt);
                    e.push -= 200 * dt;
                }
                else
                    e.y += e.speed * s * (e.past ? 4 : 1) * dt;
                if (free)
                    e.x = clamp(e.x + clamp(dx, -1, 1) * 15 * dt, ROAD_L + 20, ROAD_R - 20);
                if (e.y > this.h + e.tall + 6) {
                    // Ausgewichen: Er kommt noch einmal aus dem Nebel, etwas schneller.
                    e.y = this.horizon + 8;
                    e.x = ROAD_L + 24 + this.rnd() * (ROAD_R - ROAD_L - 48);
                    e.speed = Math.min(e.speed * 1.12, BOSSES.bossSpeed * BOSSES.bossRush);
                    e.past = false;
                    this.events.push({ t: 'boss', n: this.bossCount });
                    continue;
                }
            }
            else {
                const slow = e.push > 0 ? 0.25 : 1;
                e.push = Math.max(0, e.push - 160 * dt);
                e.y += (e.speed * s * slow - e.shove) * dt;
                e.shove = Math.max(0, e.shove - 420 * dt);
                if (free) {
                    // In mittlerer Entfernung zieht die Horde langsam in deine Richtung.
                    const pull = clamp(1.6 - gap / (110 * s), 0, 1);
                    e.x += clamp(dx / 8, -1, 1) * e.speed * ZOMBIES.pull * pull * dt;
                    if (e.kind === 'runner')
                        e.x += Math.cos(e.phase * 0.42) * 40 * dt;
                    // Um den Kristallzombie laufen die anderen herum.
                    const c = this.crystal;
                    if (c && Math.abs(e.y - c.y) < 14 && Math.abs(e.x - c.x) < 17)
                        e.x += (c.x < WORLD_W / 2 ? 1 : -1) * 70 * dt;
                    e.x = clamp(e.x, ROAD_L + 6, ROAD_R - 6);
                }
            }
            if (!e.past && before < front && e.y >= front) {
                if (this.invuln <= 0 && Math.abs(e.x - this.x) < e.half + PLAYER.body) {
                    this.bite(e);
                    if (this.over)
                        return;
                }
                else
                    e.past = true;
            }
        }
        // Nicht ineinander laufen. Nach Höhe sortiert reicht der Blick auf die Nachbarn.
        const list = this.enemies.sort((a, b) => a.y - b.y);
        for (let i = 0; i < list.length; i++) {
            const a = list[i]!;
            if (a.kind === 'boss' || a.kind === 'crystal' || a.past)
                continue;
            for (let j = i + 1; j < list.length && list[j]!.y - a.y <= 9; j++) {
                const b = list[j]!;
                if (b.kind === 'boss' || b.kind === 'crystal' || b.past)
                    continue;
                const d = b.x - a.x, min = 11;
                if (Math.abs(d) < min) {
                    // Kurz vor der Figur schiebt keiner mehr den anderen zur Seite.
                    if (this.py - b.y < ZOMBIES.dodge * s * 0.6)
                        continue;
                    const p = (min - Math.abs(d)) * 4 * dt * (d < 0 ? -1 : 1);
                    a.x = clamp(a.x - p, ROAD_L + 6, ROAD_R - 6);
                    b.x = clamp(b.x + p, ROAD_L + 6, ROAD_R - 6);
                }
            }
        }
        this.enemies = list.filter(e => e.hp > 0 && e.y < this.h + 26 + (e.kind === 'boss' ? 40 : 0));
    }
    bite(e: Enemy) {
        this.hearts--;
        this.invuln = PLAYER.invuln;
        this.events.push({ t: 'hurt', x: this.x, y: this.py });
        if (e.kind === 'boss')
            e.push = 210;
        else
            e.hp = 0;
        // Ein bisschen Luft verschaffen: Die vorderen Reihen taumeln zurück.
        for (const o of this.enemies)
            if (o.kind !== 'boss' && o !== e && !o.past && this.py - o.y < 90)
                o.shove = 190;
        if (this.hearts <= 0) {
            this.over = true;
            this.events.push({ t: 'over' });
        }
    }
}
