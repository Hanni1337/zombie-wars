// Spiellogik ohne Grafik und Ton. Alles, was man sehen oder hören soll,
// wird als Ereignis gemeldet. So lässt sich das Spiel auch ohne Browser testen.
import { ROAD_L, ROAD_R, TUNE, UPGRADES, WORLD_W } from './config.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class Game {
    h;
    x = WORLD_W / 2;
    target = WORLD_W / 2;
    hearts = TUNE.hearts;
    invuln = 0;
    score = 0;
    kills = 0;
    wave = 0;
    bossCount = 0;
    over = false;
    time = 0;
    enemies = [];
    bullets = [];
    gate = null;
    boss = null;
    levels = {};
    events = [];
    gateCount = 0;
    nextGate = TUNE.firstGate;
    lastGate = 0;
    owed = 0;
    cool = 0.4;
    left = 0;
    spawnIn = 0;
    lull = 1;
    warnIn = -1;
    rnd;
    constructor(h, rnd = Math.random) { this.h = h; this.rnd = rnd; }
    // Figur steht fest auf dieser Höhe, darunter bleibt Platz für den Daumen.
    get py() { return Math.round(this.h * 0.8); }
    // Ab hier tauchen Zombies aus dem Nebel auf.
    get horizon() { return Math.round(this.h * 0.2); }
    // Hohe und flache Bildschirme sollen gleich schwer sein.
    get stretch() { return (this.py - this.horizon) / 204; }
    level(id) { return this.levels[id] ?? 0; }
    get damage() { return 1 + this.level('damage'); }
    get interval() { return TUNE.fireInterval * Math.pow(0.85, this.level('rate')); }
    get gateProgress() { return clamp((this.kills - this.lastGate) / (this.nextGate - this.lastGate), 0, 1); }
    save() {
        const { score, kills, wave, bossCount, hearts, levels, gateCount, nextGate, lastGate } = this;
        return { score, kills, wave, bossCount, hearts, levels: { ...levels }, gateCount, nextGate, lastGate };
    }
    load(s) { Object.assign(this, s); this.wave = Math.max(0, s.wave - 1); }
    step(dt) {
        if (this.over)
            return;
        this.time += dt;
        this.invuln = Math.max(0, this.invuln - dt);
        const reach = TUNE.playerSpeed * dt;
        this.x += clamp(clamp(this.target, ROAD_L + 6, ROAD_R - 6) - this.x, -reach, reach);
        this.direct(dt);
        this.shoot(dt);
        this.moveBullets(dt);
        this.moveEnemies(dt);
        this.moveGate(dt);
    }
    // ---- Regie: Wellen, Bosse, Tore ----
    direct(dt) {
        if (this.kills >= this.nextGate) {
            this.owed++;
            this.gateCount++;
            this.lastGate = this.nextGate;
            this.nextGate += TUNE.gateStep + TUNE.gateStepGrow * this.gateCount;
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
                this.spawn(this.rnd() < 0.25 ? 'runner' : 'walker');
                this.spawnIn = 2.6 * Math.pow(0.9, this.bossCount);
            }
            return;
        }
        if (this.left > 0) {
            if (this.spawnIn <= 0) {
                const pack = Math.min(this.left, 1 + Math.floor(this.rnd() * Math.min(5, TUNE.pack + this.wave * TUNE.packGrow)));
                const fast = this.wave >= 2 && this.rnd() < Math.min(0.42, 0.14 + this.wave * 0.03);
                const cx = ROAD_L + 14 + this.rnd() * (ROAD_R - ROAD_L - 28);
                for (let i = 0; i < pack; i++)
                    this.spawn(fast ? 'runner' : 'walker', cx + (i - (pack - 1) / 2) * 15, i);
                this.left -= pack;
                // Vor den Toren etwas Luft lassen, damit man in Ruhe wählen kann.
                this.spawnIn = (TUNE.pause + pack * TUNE.pausePer) * Math.pow(TUNE.pauseShrink, this.wave) * (this.gate ? 1.4 : 1) + 0.1;
            }
            return;
        }
        this.lull -= dt;
        if (this.enemies.length > 2 && this.lull > -5)
            return;
        if (this.lull > 0)
            return;
        if (this.wave > 0 && this.wave % TUNE.bossEvery === 0 && this.bossCount < this.wave / TUNE.bossEvery) {
            if (this.gate)
                return;
            this.warnIn = 2.2;
            this.events.push({ t: 'warn', n: this.bossCount + 1 });
            return;
        }
        this.wave++;
        this.left = TUNE.waveSize + TUNE.waveSizeGrow * this.wave;
        this.lull = 1.2;
        this.spawnIn = 0.6;
        this.events.push({ t: 'wave', n: this.wave });
    }
    spawn(kind, x = ROAD_L + 10 + this.rnd() * (ROAD_R - ROAD_L - 20), row = 0) {
        const w = this.wave - 1;
        const base = kind === 'walker' ? TUNE.walkerHp : TUNE.runnerHp;
        const hp = Math.max(1, Math.round(base * Math.pow(TUNE.hpGrow, w)));
        this.enemies.push({
            kind, hp, max: hp, half: kind === 'walker' ? 6.5 : 5, tall: kind === 'walker' ? 19 : 15,
            x: clamp(x, ROAD_L + 7, ROAD_R - 7), y: this.horizon + 4 - row * 3 - this.rnd() * 6,
            speed: (kind === 'walker' ? TUNE.walkerSpeed : TUNE.runnerSpeed) * (1 + w * TUNE.speedGrow) * (0.88 + this.rnd() * 0.24),
            look: Math.floor(this.rnd() * 4), phase: this.rnd() * 6, flash: 0, push: 0,
        });
    }
    spawnBoss() {
        this.bossCount++;
        const hp = Math.round(TUNE.bossHp * Math.pow(TUNE.bossHpGrow, this.bossCount - 1));
        this.boss = {
            kind: 'boss', hp, max: hp, half: 18, tall: 44, x: WORLD_W / 2, y: this.horizon + 8,
            speed: TUNE.bossSpeed * (1 + 0.08 * (this.bossCount - 1)), look: (this.bossCount - 1) % 3, phase: 0, flash: 0, push: 0,
        };
        this.enemies.push(this.boss);
        this.spawnIn = 3;
        this.events.push({ t: 'boss', n: this.bossCount });
    }
    openGate() {
        const pool = UPGRADES.filter(u => u.id !== 'bounty' && this.level(u.id) < u.max && !(u.id === 'heal' && this.hearts >= TUNE.maxHearts));
        const options = [];
        while (options.length < 3 && pool.length)
            options.push(pool.splice(Math.floor(this.rnd() * pool.length), 1)[0].id);
        while (options.length < 3)
            options.push('bounty');
        this.gate = { y: this.horizon + 6, options, chosen: -1, fade: 1 };
        this.events.push({ t: 'gate' });
    }
    slotAt(x) { return clamp(Math.floor((x - ROAD_L) / ((ROAD_R - ROAD_L) / 3)), 0, 2); }
    moveGate(dt) {
        const g = this.gate;
        if (!g)
            return;
        g.y += TUNE.gateSpeed * this.stretch * dt;
        if (g.chosen < 0 && g.y >= this.py - 2) {
            g.chosen = this.slotAt(this.x);
            const id = g.options[g.chosen];
            this.take(id);
            this.events.push({ t: 'upgrade', id, slot: g.chosen });
        }
        if (g.chosen >= 0) {
            g.fade -= dt * 1.8;
            if (g.fade <= 0)
                this.gate = null;
        }
    }
    take(id) {
        if (id === 'heal')
            this.hearts = Math.min(TUNE.maxHearts, this.hearts + 1);
        else if (id === 'bounty')
            this.score += 250;
        else
            this.levels[id] = this.level(id) + 1;
    }
    // ---- Schießen ----
    shoot(dt) {
        this.cool -= dt;
        if (this.cool > 0)
            return;
        this.cool += this.interval;
        const n = 1 + this.level('multi');
        const y = this.py - 22;
        const fire = (x, deg) => {
            const a = deg * Math.PI / 180;
            this.bullets.push({ x, y, vx: Math.sin(a) * TUNE.bulletSpeed, vy: -Math.cos(a) * TUNE.bulletSpeed, pierce: this.level('pierce'), hit: [] });
        };
        for (let i = 0; i < n; i++)
            fire(this.x + 2 + (i - (n - 1) / 2) * 5, 0);
        for (let i = 1; i <= this.level('spread'); i++) {
            fire(this.x + 2, 9 * i);
            fire(this.x + 2, -9 * i);
        }
        this.events.push({ t: 'shot', x: this.x + 2, y });
    }
    moveBullets(dt) {
        this.bullets = this.bullets.filter(b => {
            const from = b.y;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            for (const e of this.enemies) {
                if (e.hp <= 0 || Math.abs(e.x - b.x) > e.half + 1 || b.y > e.y || from < e.y - e.tall || b.hit.includes(e))
                    continue;
                this.hurtEnemy(e, this.damage, b.x, Math.max(b.y, e.y - e.tall * 0.6));
                const r = this.level('blast');
                if (r > 0)
                    this.explode(b.x, e.y - e.tall / 2, 12 + r * 6, e);
                if (b.pierce-- <= 0)
                    return false;
                b.hit.push(e);
            }
            return b.y > this.horizon - 6 && b.x > 0 && b.x < WORLD_W;
        });
        this.enemies = this.enemies.filter(e => e.hp > 0);
    }
    explode(x, y, r, skip) {
        this.events.push({ t: 'blast', x, y, r });
        for (const e of this.enemies) {
            if (e === skip || e.hp <= 0)
                continue;
            if (Math.hypot(e.x - x, e.y - e.tall / 2 - y) < r + e.half)
                this.hurtEnemy(e, Math.max(1, Math.round(this.damage * 0.5)), e.x, e.y - e.tall / 2);
        }
    }
    hurtEnemy(e, amount, x, y) {
        e.hp -= amount;
        e.flash = 0.09;
        if (e.kind !== 'boss')
            e.push = Math.max(e.push, 26);
        this.events.push({ t: 'hit', x, y, boss: e.kind === 'boss' });
        if (e.hp > 0)
            return;
        const points = TUNE.points[e.kind] * (e.kind === 'boss' ? this.bossCount : 1);
        this.score += points;
        this.kills++;
        this.events.push({ t: 'kill', x: e.x, y: e.y, kind: e.kind, look: e.look, points });
        if (e === this.boss) {
            this.boss = null;
            this.owed++;
            this.lull = 2;
        }
    }
    // ---- Zombies ----
    moveEnemies(dt) {
        const py = this.py, s = this.stretch;
        for (const e of this.enemies) {
            e.flash = Math.max(0, e.flash - dt);
            e.phase += dt * e.speed * (e.kind === 'boss' ? 0.28 : 0.16);
            const dx = this.x - e.x, gap = py - e.y;
            if (e.kind === 'boss') {
                if (e.push > 0) {
                    e.y = Math.max(this.horizon + 20, e.y - e.push * dt);
                    e.push -= 200 * dt;
                }
                else
                    e.y += e.speed * s * dt;
                e.x += clamp(dx, -1, 1) * 15 * dt;
                e.x = clamp(e.x, ROAD_L + 20, ROAD_R - 20);
            }
            else {
                const slow = e.push > 0 ? 0.25 : 1;
                e.push = Math.max(0, e.push - 160 * dt);
                e.y += e.speed * s * slow * dt;
                if (e.y >= py) {
                    // Durchgekommen: ab hier stürzt er sich von der Seite auf dich.
                    e.y = py;
                    e.x += clamp(dx, -1, 1) * 150 * dt;
                    continue;
                }
                // Aus der Ferne trotten sie geradeaus, in der Nähe halten sie auf dich zu.
                const pull = clamp(1 - gap / (110 * s), 0, 1);
                e.x += clamp(dx / 8, -1, 1) * e.speed * 0.4 * pull * dt;
                if (e.kind === 'runner')
                    e.x += Math.cos(e.phase * 0.42) * 46 * dt;
                e.x = clamp(e.x, ROAD_L + 6, ROAD_R - 6);
            }
        }
        // Nicht ineinander laufen.
        const list = this.enemies;
        for (let i = 0; i < list.length; i++)
            for (let j = i + 1; j < list.length; j++) {
                const a = list[i], b = list[j];
                if (a.kind === 'boss' || b.kind === 'boss' || Math.abs(a.y - b.y) > 9)
                    continue;
                const d = b.x - a.x, min = 11;
                if (Math.abs(d) < min) {
                    const p = (min - Math.abs(d)) * 4 * dt * (d < 0 ? -1 : 1);
                    a.x -= p;
                    b.x += p;
                }
            }
        for (const e of list) {
            if (this.invuln > 0 || Math.abs(e.x - this.x) > e.half + 4 || e.y < py - 7)
                continue;
            this.bite(e);
            if (this.over)
                return;
        }
        this.enemies = this.enemies.filter(e => e.hp > 0);
    }
    bite(e) {
        this.hearts--;
        this.invuln = TUNE.invuln;
        this.events.push({ t: 'hurt', x: this.x, y: this.py });
        if (e.kind === 'boss')
            e.push = 210;
        else
            e.hp = 0;
        // Ein bisschen Luft verschaffen: alles in der Nähe wird weggestoßen.
        for (const o of this.enemies)
            if (o.kind !== 'boss' && this.py - o.y < 70 && o !== e)
                o.y -= 62;
        if (this.hearts <= 0) {
            this.over = true;
            this.events.push({ t: 'over' });
        }
    }
}
