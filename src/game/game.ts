// Der Spielstand und sein Takt. Spiellogik ohne Grafik und Ton: Was man sehen oder hören
// soll, wird als Ereignis gemeldet. So lässt sich das Spiel auch ohne Browser testen.
import { WORLD_W, SKY, FOOT, SCROLL, CROSSING } from '../config/world.ts';
import { PLAYER, CHARACTERS } from '../config/player.ts';
import { ZOMBIES } from '../config/zombies.ts';
import { BOSSES } from '../config/bosses.ts';
import { LOOT } from '../config/loot.ts';
import { SHELTER } from '../config/shelter.ts';
import { clamp } from './math.ts';
import { minus, plus, purse, rescued } from './purse.ts';
import { direct } from './waves.ts';
import { moveEnemies, hurtEnemy } from './enemies.ts';
import { moveBullets, explode } from './bullets.ts';
import { moveCrossing, ceasefire } from './crossing.ts';
import { COURSE } from '../config/course.ts';
import { FLIGHT } from '../config/flight.ts';
import { bounds, moveRoad, sidestep, sweep } from './course.ts';
import { aimAside, chop, cutting, moveFlight } from './flight.ts';
import type { Block, Segment } from './course.ts';
import type { Flight } from './flight.ts';
import { heal } from './life.ts';
import { moveItems, moveGems } from './loot.ts';
import { price, canBuy, buy, rerollShop, slotAt, moveGate } from './shop.ts';
import { fireArms, moveArms, newArm } from './weapons.ts';
import { moveGifts } from './gifts.ts';
import { moveSpecial, newSpecial, trigger } from './special.ts';
import { choose, levelUp, rerollChoice, xpFor } from './levels.ts';
import type { Character } from '../config/player.ts';
import type { Bullet, Crossing, Enemy, Flare, GameEvent, Gate, Gem, Item, Shot, Zone } from './types.ts';
import type { Choice } from './levels.ts';
import type { Arm } from './weapons.ts';

export class Game {
    h: number;
    x = WORLD_W / 2;
    target = WORLD_W / 2;
    life = PLAYER.life;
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
    gems: Gem[] = []; // Kristalle und Münzen auf der Straße
    red = 0; // gilt nur in dieser Runde, zum Einkaufen nach dem Boss
    bag = purse(); // Münzen aus dieser Runde, werden mit nach Hause genommen ...
    safe = purse(); // ... davon gesichert. Den Rest sichert erst der nächste Boss.
    shop: string[] | null = null; // offener Laden: Liste der Angebote. Solange steht das Spiel still.
    sold: string[] = []; // was in diesem Laden schon gekauft ist
    shopIn = -1;
    perks: Record<string, number>;
    gate: Gate | null = null;
    boss: Enemy | null = null;
    crystal: Enemy | null = null; // der Kristallzombie, solange er da ist
    crystalIn = -1;
    crystalCount = 0;
    levels: Record<string, number> = {}; // Käufe aus Laden und Kisten
    boost = { damage: 0, rate: 0 }; // Zuschläge daraus
    rerolls = 0; // so oft kann man Angebote noch neu würfeln
    events: GameEvent[] = [];
    // ---- Kurven, Brücken und Flucht ----
    segments: Segment[] = []; // besondere Abschnitte der Straße, von unten nach oben. Leer: gerade Straße
    blocks: Block[] = []; // was im Weg steht
    straight = COURSE.first; // so viele Pixel gerade Straße noch bis zum nächsten Abschnitt
    bridged = true; // der letzte Abschnitt war eine Brücke
    rolled = 0; // so viele Pixel ist die Straße schon gelaufen
    held: Block | null = null; // daran kommt die Figur gerade nicht vorbei
    stuck = 0; // seit so vielen Sekunden
    surge = 0; // Vorstoß nach einem Durchbruch
    told = false; // Hinweis zum versperrten Weg schon gezeigt
    flight: Flight | null = null; // die Flucht, solange sie läuft
    flights = 0; // so viele liegen schon hinter uns
    nextFlight = 0; // diese Welle eröffnet die nächste, 0: noch nicht ausgewürfelt
    view = 0; // Kamera: 0 Figur unten, 1 Figur in der Mitte
    shifted = 0; // so weit hat die Kamera die Welt seit dem letzten Bild verschoben
    aim: -1 | 0 | 1 = 0; // Richtung des Buschmessers bei der Flucht, 0 ist nach vorn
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
    zones: Zone[] = []; // Feuer, Säure und Weihwasser auf der Straße
    flares: Flare[] = []; // brennende Fackeln der Leuchtpistole
    xp = 0; // Erfahrung seit dem letzten Aufstieg
    rank = 1;
    refused: string[] = []; // Superwaffen, die man in dieser Runde nicht wollte
    still = 0; // so viele Sekunden steht die Figur schon
    special = newSpecial(); // Spezialfähigkeit der Figur
    auraIn = 0; // Sekunden, bis die heilige Aura wieder schützt
    poisonIn = 0;
    revived = false; // schon einmal aufgestanden
    booming = false;
    hoard = -1; // bei so vielen verbleibenden Zombies kommt in dieser Welle ein Schatzzombie
    autoSpecial = true; // löst sie von selbst aus? Einstellung des Spielers
    choice: Choice | null = null; // offene Auswahl nach einem Aufstieg. Solange steht das Spiel still.
    left = 0; // so viele kommen in dieser Welle noch ...
    whole = 0; // ... von so vielen
    elites = 0; // Elite-Zombies, die in dieser Welle noch kommen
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
        this.life = this.maxLife;
        this.rerolls = SHELTER.reroll * this.perk('reroll');
        // Vorsprung: Die Erfahrung für die ersten Level gibt es geschenkt, gewählt wird wie sonst auch.
        for (let i = 1; i <= this.perk('start'); i++)
            this.xp += xpFor(i);
    }
    enlist(who: string) {
        this.character = CHARACTERS.find(c => c.id === who) ?? CHARACTERS[0]!;
        this.arms = [newArm(this.character.weapon)];
    }
    get maxLife() { return (PLAYER.life + this.character.life) * (1 + SHELTER.life * this.perk('life')); }
    heal(amount: number) { heal(this, amount); }
    get xpProgress() { return clamp(this.xp / xpFor(this.rank), 0, 1); }
    choose(i: number) { choose(this, i); }
    perk(id: string) { return this.perks[id] ?? 0; }
    // Figur steht fest auf dieser Höhe, knapp über dem unteren Rand. Nur bei der Flucht rückt die Kamera sie in die Mitte.
    get py() { return Math.round(this.h * (FOOT + (FLIGHT.middle - FOOT) * this.view)); }
    // Weg vom Nebel bis zur Figur in der normalen Ansicht. Danach richten sich Reichweiten und Tempo.
    get span() { return Math.round(this.h * FOOT) - this.horizon; }
    // Ab hier tauchen Zombies aus dem Nebel auf.
    get horizon() { return Math.round(this.h * SKY); }
    // Hohe und flache Bildschirme sollen gleich schwer sein.
    get stretch() { return this.span / 235; }
    level(id: string) { return this.levels[id] ?? 0; }
    // Kaliber, Schnellfeuer und Unterschlupf wirken auf alle Waffen gleich.
    get power() { return (1 + this.boost.damage) * (1 + SHELTER.dmg * this.perk('dmg')); }
    get haste() { return 1 / (1 + this.boost.rate); }
    get dropProgress() { return clamp((this.kills - this.lastDrop) / (this.nextDrop - this.lastDrop), 0, 1); }
    // Münzen, die beim Scheitern auf dem Spiel stehen, und was insgesamt übrig bliebe
    get risk() { return minus(this.bag, this.safe); }
    get kept() { return plus(this.safe, rescued(this.risk)); }
    save() {
        const { special, flights, nextFlight, bridged, told, score, kills, wave, bossCount, life, levels, boost, rerolls, gateCount, dropCount, nextDrop, lastDrop, red, crystalCount, owed, xp, rank, revived, refused, choice, crossings, nextCrossing, extra } = this;
        return { special: { ...newSpecial(), charge: special.charge }, flights, nextFlight, bridged, told, score, kills, wave, bossCount, life, levels: { ...levels }, boost: { ...boost }, rerolls, gateCount, dropCount, nextDrop, lastDrop, red, bag: { ...this.bag }, safe: { ...this.safe }, crystalCount, owed, xp, rank, revived, refused: [...refused], choice, crossings, nextCrossing, extra, who: this.character.id, arms: this.arms.map(a => ({ ...a })), shopIn: this.shop ? 0.5 : this.shopIn };
    }
    load(s: ReturnType<Game['save']> & { nextGate?: number; lastGate?: number }) {
        const { nextGate, lastGate, who, ...rest } = s;
        this.enlist(who);
        // Spielstände von vor den Power-ups zählten an derselben Stelle bis zum nächsten Tor.
        if (nextGate !== undefined)
            Object.assign(rest, { dropCount: s.gateCount, nextDrop: nextGate, lastDrop: lastGate });
        Object.assign(this, rest);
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
        // Wer weit genug springt, erlebt die Flucht sofort.
        if (wave >= FLIGHT.first[0]!)
            this.nextFlight = wave;
    }
    // Der Finger schiebt die Figur relativ: Auftippen allein bewegt sie nicht.
    drag(dx: number) {
        const t = clamp(this.target + dx * PLAYER.drag, this.x - PLAYER.lead, this.x + PLAYER.lead);
        const [l, r] = bounds(this, this.py);
        this.target = clamp(t, l + 6, r - 6);
    }
    step(dt: number) {
        if (this.over || this.shop || this.choice)
            return;
        this.time += dt;
        this.invuln = Math.max(0, this.invuln - dt);
        // Weich anlaufen und abbremsen, nie schneller als das Höchsttempo.
        const reach = PLAYER.playerSpeed * dt;
        const [l, r] = bounds(this, this.py), way = clamp(this.target, l + 6, r - 6) - this.x;
        const from = this.x;
        this.x = sidestep(this, this.x + clamp(way * Math.min(1, PLAYER.playerEase * dt), -reach, reach));
        this.still = Math.abs(this.x - from) < 0.1 ? this.still + dt : 0;
        // Die Reihenfolge ist wichtig: erst neue Zombies, dann Waffen und Kugeln, dann laufen und sammeln.
        direct(this, dt);
        aimAside(this, dt);
        if (this.crossing)
            moveCrossing(this, dt);
        else
            moveRoad(this, dt);
        moveFlight(this, dt);
        if (this.over)
            return;
        if (cutting(this))
            chop(this, dt);
        else if (!ceasefire(this))
            fireArms(this, dt);
        moveBullets(this, dt);
        moveArms(this, dt);
        moveSpecial(this, dt);
        moveGifts(this, dt);
        this.enemies = this.enemies.filter(e => e.hp > 0);
        moveEnemies(this, dt);
        moveItems(this, dt);
        moveGems(this, dt);
        moveGate(this, dt);
        // Mitten in der Flucht geht kein Menü auf.
        if (!this.flight)
            levelUp(this);
    }
    // Finger weg: Bei der Flucht bleibt die Figur stehen und schneidet wieder nach vorn.
    release() {
        if (this.flight)
            this.target = this.x;
    }
    // ---- Was Menüs und Waffen aufrufen. Die Regeln dahinter stehen in den Dateien daneben. ----
    price(id: string) { return price(this, id); }
    canBuy(id: string) { return canBuy(this, id); }
    buy(id: string) { return buy(this, id); }
    rerollChoice() { return rerollChoice(this); }
    rerollShop() { return rerollShop(this); }
    useSpecial() { return trigger(this); }
    closeShop() { this.shop = null; }
    slotAt(x: number) { return slotAt(x); }
    strike(x: number, half: number, y0: number, y1: number, amount: number, quiet = false) { return sweep(this, x, half, y0, y1, amount, quiet); }
    explode(x: number, y: number, r: number, skip: Enemy | null, amount: number, whole = false) { return explode(this, x, y, r, skip, amount, whole); }
    hurtEnemy(e: Enemy, amount: number, x: number, y: number, quiet = false) { return hurtEnemy(this, e, amount, x, y, quiet); }
}
