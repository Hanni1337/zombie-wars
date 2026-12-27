// Der Spielstand und sein Takt. Spiellogik ohne Grafik und Ton: Was man sehen oder hören
// soll, wird als Ereignis gemeldet. So lässt sich das Spiel auch ohne Browser testen.
import { WORLD_W, ROAD_L, ROAD_R, SKY, FOOT, SCROLL, CROSSING } from '../config/world.ts';
import { PLAYER, CHARACTERS } from '../config/player.ts';
import { ZOMBIES } from '../config/zombies.ts';
import { BOSSES } from '../config/bosses.ts';
import { LOOT } from '../config/loot.ts';
import { SHELTER } from '../config/shelter.ts';
import { clamp } from './math.ts';
import { direct } from './waves.ts';
import { moveEnemies, hurtEnemy } from './enemies.ts';
import { moveBullets, explode } from './bullets.ts';
import { moveCrossing, ceasefire } from './crossing.ts';
import { moveItems, moveGems } from './loot.ts';
import { price, canBuy, buy, slotAt, moveGate } from './shop.ts';
import { fireArms, moveArms, newArm } from './weapons.ts';
import { choose, levelUp, xpFor } from './levels.ts';
import type { Character } from '../config/player.ts';
import type { Bullet, Crossing, Enemy, GameEvent, Gate, Gem, Item, Shot, Zone } from './types.ts';
import type { Choice } from './levels.ts';
import type { Arm } from './weapons.ts';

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
    road = SCROLL; // Tempo der Straße gerade jetzt
    hurry = 0; // Sekunden, die die Figur noch rennt, bevor die nächste Welle kommt
    crossing: Crossing | null = null;
    crossings = 0; // so viele liegen schon hinter uns
    nextCrossing = CROSSING.first; // vor dieser Welle teilt sich die Straße
    extra = 0; // um diesen Anteil ist der gewählte Weg schwerer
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
        const { score, kills, wave, bossCount, hearts, levels, gateCount, dropCount, nextDrop, lastDrop, red, green, safe, crystalCount, owed, xp, rank, choice, crossings, nextCrossing, extra } = this;
        return { score, kills, wave, bossCount, hearts, levels: { ...levels }, gateCount, dropCount, nextDrop, lastDrop, red, green, safe, crystalCount, owed, xp, rank, choice, crossings, nextCrossing, extra, who: this.character.id, arms: this.arms.map(a => ({ ...a })), shopIn: this.shop ? 0.5 : this.shopIn };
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
    // Springt an den Anfang einer Welle. Nur zum Ausprobieren, siehe ui/trial.ts
    skipTo(wave: number) {
        this.wave = wave - 1;
        this.bossCount = Math.floor(this.wave / BOSSES.bossEvery);
        this.crystalCount = Math.floor(this.wave / ZOMBIES.crystalEvery);
        this.nextCrossing = Math.max(CROSSING.first, wave + 1);
        const gap = (CROSSING.gapMin + CROSSING.gapMax) / 2;
        this.crossings = Math.max(0, Math.floor((this.wave - CROSSING.first) / gap) + 1);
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
        // Die Reihenfolge ist wichtig: erst neue Zombies, dann Waffen und Kugeln, dann laufen und sammeln.
        direct(this, dt);
        moveCrossing(this, dt);
        if (!ceasefire(this))
            fireArms(this, dt);
        moveBullets(this, dt);
        moveArms(this, dt);
        this.enemies = this.enemies.filter(e => e.hp > 0);
        moveEnemies(this, dt);
        moveItems(this, dt);
        moveGems(this, dt);
        moveGate(this, dt);
        levelUp(this);
    }
    // ---- Was Menüs und Waffen aufrufen. Die Regeln dahinter stehen in den Dateien daneben. ----
    price(id: string) { return price(this, id); }
    canBuy(id: string) { return canBuy(this, id); }
    buy(id: string) { return buy(this, id); }
    closeShop() { this.shop = null; }
    slotAt(x: number) { return slotAt(x); }
    explode(x: number, y: number, r: number, skip: Enemy | null, amount: number, whole = false) { return explode(this, x, y, r, skip, amount, whole); }
    hurtEnemy(e: Enemy, amount: number, x: number, y: number, quiet = false) { return hurtEnemy(this, e, amount, x, y, quiet); }
}
