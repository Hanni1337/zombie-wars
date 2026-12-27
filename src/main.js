// Verbindet Logik, Bild, Ton und Bedienung.
import { WORLD_W, ROAD_L, ROAD_R, FOOT } from './config/world.ts';
import { PLAYER, CHARACTERS } from './config/player.ts';
import { BOSS_NAMES } from './config/bosses.ts';
import { LEVELS, WEAPONS } from './config/weapons.ts';
import { UPGRADES } from './config/loot.ts';
import { PERKS } from './config/shelter.ts';
import { percent } from './config/text.ts';
import { upsOf } from './game/weapons.ts';
import { Game, rescued } from './game/game.ts';
import { buildSprites } from './render/sprites.js';
import { Renderer } from './render/render.js';
import { Sound } from './audio.js';
import { setupFullscreen, toggleFullscreen } from './ui/fullscreen.ts';
const $ = (id) => document.getElementById(id);
/** @returns {NodeListOf<HTMLElement>} */
const $$ = (query) => document.querySelectorAll(query);
const stage = $('stage'), view = /** @type {HTMLCanvasElement} */ ($('view'));
const spr = buildSprites(), render = new Renderer(view, spr), sound = new Sound();
let state = 'title';
/** @type {Game} */
let game;
let scale = 1;
// ---- Speichern auf dem Gerät ----
const KEY = 'nebelstadt.v1';
const store = { best: 0, bestWave: 0, muted: false, played: false, green: 0, risk: 0, perks: {}, hints: {}, who: CHARACTERS[0].id };
try {
    Object.assign(store, JSON.parse(localStorage.getItem(KEY) ?? '{}'));
}
catch { /* ohne Speicher weiterspielen */ }
const persist = () => { try {
    localStorage.setItem(KEY, JSON.stringify(store));
}
catch { /* dito */ } };
// Ungesicherte grüne Kristalle stehen in store.risk. Endet die Runde, egal wie, bleibt davon ein Teil.
// Das gilt auch, wenn man neu startet oder den Browser mitten im Spiel schließt.
function settle() {
    const n = rescued(store.risk);
    store.green += n;
    store.risk = 0;
    persist();
    return n;
}
// ---- Größe: ganze Bildschirmpixel pro Spielpixel ----
function layout() {
    const box = stage.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    if (box.width < 10 || box.height < 10)
        return;
    const w = box.width * dpr, k = Math.max(1, Math.floor(w / WORLD_W));
    const W = Math.ceil(w / k), H = Math.ceil(box.height * dpr / k);
    scale = k / dpr;
    if (W === render.W && H === render.H && view.width === W)
        return;
    render.resize(W, H);
    view.style.width = W * scale + 'px';
    view.style.height = H * scale + 'px';
    if (game) {
        const dy = Math.round(H * FOOT) - game.py;
        for (const e of [...game.enemies, ...game.items, ...game.gems])
            e.y += dy;
        if (game.gate)
            game.gate.y += dy;
        game.h = H;
        // Hinter Laden, Pause und Unterschlupf nach der Runde steht das Bild still, die neue Größe hat es gerade gelöscht.
        if (frozen())
            render.draw(game, 0, 'play');
    }
}
// ---- Anzeige ----
const gateEls = [0, 1, 2].map(() => { const d = document.createElement('div'); d.innerHTML = '<img alt=""><b></b><span></span>'; $('gates').append(d); return d; });
const fresh = () => ({ score: -1, hearts: -1, gate: '-', wave: -1, bar: -1, rank: -1, arms: '', boss: -2, red: -1, safe: -1, risk: -1 });
let shown = fresh();
// Vier Punkte bis zum Perk. ahead: der nächste leuchtet, wenn man diese Karte nimmt.
function pips(arm, ahead = false) {
    const have = arm ? upsOf(arm) : 0, need = LEVELS.upsForPerk;
    return `<span class="pips${arm?.perk ? ' perk' : ''}">` + Array.from({ length: need }, (_, i) => `<i class="${i < have ? 'on' : ahead && i === have ? 'new' : ''}"></i>`).join('') + '</span>';
}
function hud() {
    for (const k of ['red', 'safe', 'risk'])
        if (shown[k] !== game[k]) {
            shown[k] = game[k];
            $('n-' + k).textContent = (k === 'risk' ? '+' : '') + game[k].toLocaleString('de-DE');
            if (k === 'risk')
                $('n-risk').hidden = !game.risk;
        }
    if (shown.score !== game.score) {
        shown.score = game.score;
        $('score').textContent = game.score.toLocaleString('de-DE');
    }
    if (shown.wave !== game.wave) {
        shown.wave = game.wave;
        $('wave').textContent = 'Welle ' + Math.max(1, game.wave);
    }
    if (shown.hearts !== game.hearts) {
        shown.hearts = game.hearts;
        $('hearts').innerHTML = Array.from({ length: Math.max(game.baseHearts, game.hearts) }, (_, i) => `<img alt="" src="${i < game.hearts ? spr.heart : spr.heartOff}">`).join('');
        $('hearts').setAttribute('aria-label', `${game.hearts} Herzen`);
    }
    if (shown.rank !== game.rank) {
        shown.rank = game.rank;
        $('rank').textContent = 'Level ' + game.rank;
    }
    const arms = game.arms.map(a => a.id + upsOf(a) + a.perk).join();
    if (shown.arms !== arms) {
        shown.arms = arms;
        $('arms').innerHTML = game.arms.map(a => `<div><img alt="" src="${spr.icons[a.id]}">${pips(a)}</div>`).join('');
    }
    const bar = Math.round(game.xpProgress * 100);
    if (shown.bar !== bar) {
        shown.bar = bar;
        $('fill').style.width = bar + '%';
    }
    const b = game.boss, bp = b ? Math.ceil(b.hp / b.max * 100) : -1;
    if (shown.boss !== bp) {
        shown.boss = bp;
        $('boss').hidden = !b;
        if (b) {
            $('bossname').textContent = BOSS_NAMES[b.look];
            $('bossfill').style.width = bp + '%';
        }
    }
    const g = game.gate, key = g ? g.options.join() : '';
    if (shown.gate !== key) {
        shown.gate = key;
        $('gates').hidden = !g;
        g?.options.forEach((id, i) => { const u = UPGRADES.find(x => x.id === id), el = gateEls[i]; el.querySelector('img').src = spr.icons[id]; el.children[1].textContent = u.name; el.children[2].textContent = effectOf(u); });
    }
    if (g) {
        const w = (ROAD_R - ROAD_L) / 3, aim = g.chosen >= 0 ? g.chosen : game.slotAt(game.x);
        gateEls.forEach((el, i) => {
            el.style.width = (w - 4) * scale + 'px';
            el.style.transform = `translate(${(render.ox + ROAD_L + i * w + 2) * scale}px,${(g.y - 36) * scale}px)`;
            el.style.height = 34 * scale + 'px';
            el.style.opacity = String(g.fade * Math.min(1, (g.y - game.horizon) / 26));
            el.classList.toggle('on', i === aim);
        });
    }
}
let toastTimer = 0;
function toast(text, small = '', red = false, ms = 1700) {
    const t = $('toast');
    t.innerHTML = '<b></b><span></span>';
    t.children[0].textContent = text;
    t.children[1].textContent = small;
    t.className = red ? 'red show' : 'show';
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { t.className = red ? 'red' : ''; }, ms);
}
// Erklärungen zu den Kristallen kommen genau einmal.
function hint(id, text, small) {
    if (store.hints[id])
        return;
    store.hints[id] = true;
    persist();
    toast(text, small, false, 2800);
}
const buzz = (p) => { try {
    navigator.vibrate?.(p);
}
catch { /* egal */ } };
/** @param {import('./game/types.ts').GameEvent} e */
function handle(e) {
    render.react(e);
    switch (e.t) {
        case 'shot':
            sound.shot(e.gun);
            break;
        case 'swing':
            sound.swing(e.hits, e.spin);
            break;
        case 'arc':
            sound.zap();
            break;
        case 'beam':
            sound.beam();
            break;
        case 'lob':
            sound.lob();
            break;
        case 'throw':
            sound.saw();
            break;
        case 'rage':
            sound.rage();
            toast('Blutrausch', '', true, 900);
            break;
        case 'level':
            openLevel();
            break;
        case 'levelheal':
            sound.upgrade();
            toast('Level ' + game.rank, '+1 Herz', false, 1100);
            break;
        case 'hit':
            sound.hit();
            break;
        case 'blast':
            sound.blast();
            break;
        case 'kill':
            sound.kill(e.kind);
            if (e.kind === 'boss') {
                sound.setMood('play');
                buzz(80);
            }
            break;
        case 'hurt':
            sound.hurt();
            buzz([60, 40, 60]);
            break;
        case 'gate':
            sound.gate();
            if (game.gateCount === 1)
                toast('Such dir eins aus', 'Belohnung für den Boss', false, 2600);
            break;
        case 'carrier':
            if (game.dropCount === 1)
                toast('Power-up voraus', 'Den im gelben Anzug abschießen', false, 2800);
            break;
        case 'drop':
            sound.drop();
            break;
        case 'gem':
            sound.gem(e.kind);
            if (e.kind === 'green') {
                // Direkt nach einem Boss sind sie sofort sicher, sonst erst beim nächsten.
                if (game.shopIn >= 0)
                    store.green += e.n;
                store.risk = game.risk;
                persist();
                buzz(20);
                hint('risk', 'Grüner Kristall', 'Sicher erst nach dem nächsten Boss. Stirbst du vorher, verlierst du die Hälfte.');
            }
            else
                hint('xp', 'Rote Kristalle', 'Geben Erfahrung. Nach dem Boss kaufst du damit auch ein.');
            break;
        case 'bank':
            toast('Erledigt', `+${e.points} Punkte` + (e.n ? `, ${e.n} ${e.n === 1 ? 'grüner Kristall' : 'grüne Kristalle'} gesichert` : ''));
            store.green += e.n;
            store.risk = 0;
            persist();
            if (e.n)
                sound.bank();
            break;
        case 'crystal':
            sound.crystal();
            buzz(30);
            hint('crystal', 'Kristallzombie', 'Gibt grüne Kristalle, solange du auf ihn hältst');
            break;
        case 'shard':
            sound.shard(e.last);
            buzz(e.last ? 60 : 25);
            break;
        case 'shop':
            openShop();
            break;
        case 'pickup':
        case 'upgrade': {
            sound.upgrade();
            const u = UPGRADES.find(x => x.id === e.id);
            toast(u.name, effectOf(u), false, 1100);
            buzz(25);
            break;
        }
        case 'wave':
            if (!game.gate)
                toast('Welle ' + e.n);
            break;
        case 'warn':
            sound.setMood('boss');
            sound.warn();
            toast(BOSS_NAMES[(e.n - 1) % 3], 'kommt aus dem Nebel', true, 2300);
            break;
        case 'boss':
            sound.roar();
            buzz(120);
            break;
        case 'over':
            finish();
            break;
    }
}
// ---- Abläufe ----
function show(next) {
    state = next;
    stage.dataset.state = next;
    for (const id of ['title', 'pause', 'over', 'shop', 'level', 'pick', 'base'])
        $(id).hidden = id !== next;
    $('hud').hidden = next === 'title' || next === 'base' || next === 'pick';
    view.style.cursor = next === 'play' ? 'none' : 'default';
}
function begin(save) {
    sound.start();
    settle();
    game = new Game(render.H, store.perks, store.who);
    if (save)
        game.load(save);
    shown = fresh();
    $('toast').className = '';
    sound.setMood('off');
    sound.setMood('play');
    store.played = true;
    persist();
    show('play');
}
function pause() { if (state === 'play') {
    show('pause');
    sound.sleep();
} }
function resume() {
    if (game.choice) {
        sound.start();
        sound.wake();
        openLevel();
        return;
    }
    sound.start(); sound.wake(); sound.setMood(game.boss ? 'boss' : 'play');
    show('play');
}
// ---- Kaufen: im Laden mit roten, im Unterschlupf mit grünen Kristallen ----
const byId = (id) => UPGRADES.find(u => u.id === id);
// Was ein Upgrade bewirkt, hängt von der Startwaffe ab.
const effectOf = (u) => u.with?.[game.arms[0].id] ?? u.effect;
let openedAt = 0;
// Eine Zeile zum Antippen: Bild, Name, Wirkung, Preis
function ware(box, { id, name, effect, note, icon, gem, price, ok, tag }, onBuy) {
    const b = document.createElement('button');
    b.className = 'ware' + (ok ? '' : ' off') + (tag ? ' done' : '');
    b.dataset.id = id;
    b.innerHTML = '<img alt=""><span><b></b><small></small></span><i><img alt=""><em></em></i>';
    b.querySelector('img').src = icon;
    b.querySelector('b').textContent = name;
    b.querySelector('small').textContent = effect + (note ? ', ' + note : '');
    const coin = /** @type {HTMLImageElement} */ (b.querySelector('i img'));
    coin.src = spr.gemIcon[gem];
    coin.hidden = !!tag;
    b.querySelector('em').textContent = tag || price;
    b.setAttribute('aria-disabled', String(!ok));
    b.onclick = () => {
        // Wer beim Öffnen noch auf den Schirm tippt, soll nichts aus Versehen kaufen.
        if (!ok || performance.now() - openedAt < 450)
            return;
        onBuy();
        sound.buy();
        buzz(25);
    };
    box.append(b);
}
const refocus = (box, id) => box.querySelector(`[data-id="${id}"]`)?.focus({ preventScroll: true });
function drawShop() {
    $('s-red').textContent = game.red.toLocaleString('de-DE');
    const box = $('offers');
    box.replaceChildren();
    for (const id of game.shop) {
        const u = byId(id), can = game.canBuy(id), have = game.level(id);
        ware(box, { ...u, effect: effectOf(u), note: have ? 'hast du ' + have + '×' : '', icon: spr.icons[id], gem: 'red', price: game.price(id), ok: can === 'ok', tag: can === 'sold' ? 'Gekauft' : can === 'full' ? 'Voll' : '' }, () => { game.buy(id); hud(); drawShop(); refocus(box, id); });
    }
    $('leave').textContent = game.sold.length ? 'Weiter' : 'Nichts kaufen';
}
function openShop() {
    openedAt = performance.now();
    $('toast').className = '';
    drawShop();
    show('shop');
}
$('leave').onclick = () => {
    if (performance.now() - openedAt < 450)
        return;
    game.closeShop();
    show('play');
};
// ---- Aufstieg: neue Waffe, Power-up oder Perk ----
const KINDS = { dmg: { name: 'Schaden', effect: `+${percent(LEVELS.upDamage)} Schaden` }, rate: { name: 'Tempo', effect: `+${percent(LEVELS.upRate)} Tempo` } };
function card(box, i, icon, name, effect, side) {
    const b = document.createElement('button');
    b.className = 'ware';
    b.innerHTML = '<img alt=""><span><b></b><small></small></span><i></i>';
    b.querySelector('img').src = icon;
    b.querySelector('b').textContent = name;
    b.querySelector('small').textContent = effect;
    b.querySelector('i').innerHTML = side;
    b.onclick = () => {
        // Der Finger steuert beim Aufstieg oft noch, das darf nichts auswählen.
        if (performance.now() - openedAt < 450)
            return;
        game.choose(i);
        game.events = game.events.filter(e => e.t !== 'level');
        sound.buy();
        buzz(25);
        hud();
        if (game.choice)
            openLevel();
        else
            show('play');
    };
    box.append(b);
}
function openLevel() {
    const c = game.choice, box = $('l-cards');
    if (!c)
        return;
    openedAt = performance.now();
    $('toast').className = '';
    box.replaceChildren();
    $('level').classList.toggle('perk', c.kind === 'perk');
    $('l-title').textContent = c.kind === 'perk' ? 'Perk' : 'Level ' + game.rank;
    $('l-text').textContent = c.kind === 'weapon' ? 'Nimm eine neue Waffe mit' : c.kind === 'perk' ? `${WEAPONS[game.arms[c.options[0].arm].id].name}: Such dir einen aus` : `${LEVELS.upsForPerk} Power-ups je Waffe geben einen Perk`;
    c.options.forEach((o, i) => {
        if (c.kind === 'weapon')
            return card(box, i, spr.icons[o.id], WEAPONS[o.id].name, WEAPONS[o.id].text, '');
        const a = game.arms[o.arm], w = WEAPONS[a.id];
        if (c.kind === 'perk') {
            const p = w.perks.find(p => p.id === o.id);
            return card(box, i, spr.icons[a.id], p.name, p.effect, '');
        }
        const k = KINDS[o.what] ?? w.special;
        card(box, i, spr.icons[a.id], k.name, `${w.name}: ${k.effect}`, a.perk ? `${upsOf(a)} von ${LEVELS.upMax}` : 'Perk' + pips(a, true));
    });
    if (c.kind === 'perk')
        sound.rage();
    else
        sound.level();
    show('level');
}
// ---- Figur wählen, vor jeder Runde ----
let pickFrom = 'title';
function openPick() {
    pickFrom = state;
    const box = $('heroes');
    box.replaceChildren();
    for (const c of CHARACTERS) {
        const b = document.createElement('button'), w = WEAPONS[c.weapon];
        b.className = 'hero';
        b.dataset.id = c.id;
        b.setAttribute('role', 'radio');
        b.innerHTML = `<img alt="" src="${spr.portraits[c.id]}"><span><b></b><small class="gun"><img alt="" src="${spr.icons[c.weapon]}"><span></span></small><small></small><span class="hp">${`<img alt="" src="${spr.heart}">`.repeat(PLAYER.hearts + c.hearts + (store.perks.heart ?? 0))}</span></span>`;
        b.querySelector('b').textContent = c.name;
        b.querySelector('.gun span').textContent = w.name;
        b.querySelectorAll('small')[1].textContent = c.text;
        b.onclick = () => { store.who = c.id; persist(); mark(); };
        box.append(b);
    }
    const mark = () => { for (const b of box.querySelectorAll('button'))
        b.setAttribute('aria-checked', String(b.dataset.id === store.who)); };
    mark();
    show('pick');
}
$('p-go').onclick = () => begin();
$('p-back').onclick = () => {
    if (pickFrom === 'base')
        show('base');
    else if (pickFrom === 'title')
        titleScreen();
    else
        show(pickFrom);
};
// Steht das Bild hinter dem offenen Menü still?
function frozen() {
    let s = state;
    if (s === 'pick')
        s = pickFrom === 'over' ? 'pause' : pickFrom;
    if (s === 'base')
        s = baseFrom === 'over' ? 'pause' : 'title';
    return s === 'pause' || s === 'shop' || s === 'level';
}
let baseFrom = 'title';
function drawBase() {
    $('b-green').textContent = store.green.toLocaleString('de-DE');
    const box = $('perks');
    box.replaceChildren();
    for (const p of PERKS) {
        const have = store.perks[p.id] ?? 0, price = p.costs[have], full = have >= p.costs.length;
        ware(box, { ...p, note: `${have} von ${p.costs.length}`, icon: spr.icons[p.id], gem: 'green', price, ok: !full && store.green >= price, tag: full ? 'Voll' : '' }, () => {
            store.green -= price;
            store.perks[p.id] = have + 1;
            persist();
            drawBase();
            refocus(box, p.id);
        });
    }
}
function openBase() {
    if (state !== 'pick')
        baseFrom = state;
    openedAt = performance.now();
    drawBase();
    show('base');
}
for (const b of $$('[data-base]'))
    b.onclick = openBase;
$('back').onclick = () => { if (baseFrom === 'over') {
    drawOver();
    show('over');
}
else
    titleScreen(); };
$('b-go').onclick = openPick;
// Reichen die grünen Kristalle für irgendeine dauerhafte Verbesserung?
const canImprove = () => PERKS.some(p => store.green >= (p.costs[store.perks[p.id] ?? 0] ?? Infinity));
// Dann führt der große Knopf nach dem Scheitern in den Unterschlupf, sonst gleich in die nächste Runde.
function drawOver() {
    const up = canImprove();
    $('r-base').hidden = !up;
    $('r-base2').hidden = up;
    $('again').classList.toggle('main', !up);
    $('r-have').textContent = `Du hast jetzt ${store.green.toLocaleString('de-DE')}`;
}
function finish() {
    sound.setMood('off');
    sound.over();
    const record = game.score > store.best;
    store.best = Math.max(store.best, game.score);
    store.bestWave = Math.max(store.bestWave, game.wave);
    settle();
    $('r-score').textContent = game.score.toLocaleString('de-DE');
    $('r-wave').textContent = String(game.wave);
    $('r-kills').textContent = String(game.kills);
    $('r-boss').textContent = String(game.bossCount - (game.boss ? 1 : 0));
    $('r-green').textContent = '+' + game.kept;
    $('r-lost').textContent = game.green > game.kept ? `, ${game.green - game.kept} verloren` : '';
    drawOver();
    $('r-best').textContent = record ? 'Neuer Rekord' : 'Dein Rekord: ' + store.best.toLocaleString('de-DE');
    setTimeout(() => { if (state === 'play') {
        show('over');
        $(canImprove() ? 'r-base' : 'again').focus({ preventScroll: true });
    } }, 1300);
}
function titleScreen() {
    game = new Game(render.H, {}, store.who);
    $('t-best').textContent = store.best ? `Rekord ${store.best.toLocaleString('de-DE')}, Welle ${store.bestWave}` : 'Schieb die Figur mit dem Finger. Schieß dir den Weg frei und weich aus.';
    $('t-green').textContent = store.green.toLocaleString('de-DE');
    show('title');
}
// Hinter dem Titel schlurft eine Horde aus dem Nebel, geschossen wird noch nicht.
function idle(dt) {
    if (game.enemies.length < 13) {
        const y = game.horizon + (game.enemies.length < 12 && game.time < 0.1 ? Math.random() * (game.py - game.horizon) * 0.62 : 0);
        game.enemies.push({ kind: 'walker', x: ROAD_L + 8 + Math.random() * (ROAD_R - ROAD_L - 16), y, hp: 1, max: 1, speed: 8 + Math.random() * 5, half: 6, tall: 19, look: Math.floor(Math.random() * 4), phase: Math.random() * 4, flash: 0, push: 0, shove: 0, past: false });
    }
    else
        game.time += dt;
    for (const e of game.enemies) {
        e.y += e.speed * dt;
        e.phase += dt * 2.4;
    }
    game.enemies = game.enemies.filter(e => e.y < game.py - 36);
}
// ---- Bedienung ----
// Finger: schiebt die Figur relativ, ohne Sprung beim Auftippen. Maus: Figur folgt dem Zeiger.
let grip = null, gripX = 0;
const inside = (e, query) => /** @type {Element} */ (e.target).closest(query);
const aim = (e) => { game.target = (e.clientX - stage.getBoundingClientRect().left) / scale - render.ox; };
stage.addEventListener('pointerdown', e => {
    if (state !== 'play' || inside(e, 'button'))
        return;
    grip = e.pointerId;
    gripX = e.clientX;
    if (e.pointerType === 'mouse')
        aim(e);
    e.preventDefault();
    try {
        stage.setPointerCapture(e.pointerId);
    }
    catch { /* egal */ }
});
stage.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') {
        if (state === 'play')
            aim(e);
    }
    else if (e.pointerId === grip) {
        if (state === 'play')
            game.drag((e.clientX - gripX) / scale);
        gripX = e.clientX;
    }
});
for (const n of /** @type {const} */ (['pointerup', 'pointercancel']))
    stage.addEventListener(n, e => { if (e.pointerId === grip)
        grip = null; });
stage.addEventListener('contextmenu', e => e.preventDefault());
stage.addEventListener('touchmove', e => { if (!inside(e, '.wares, #heroes'))
    e.preventDefault(); }, { passive: false });
const keys = new Set();
addEventListener('keydown', e => {
    if (e.key === 'Escape' || e.key === 'p') {
        if (state === 'play')
            pause();
        else if (state === 'pause')
            resume();
        return;
    }
    if (e.key === 'm')
        return setMute(!store.muted);
    if (e.key === 'f' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey)
        return void toggleFullscreen();
    if (/^(Arrow(Left|Right)|a|d)$/.test(e.key)) {
        keys.add(e.key);
        if (state === 'play')
            e.preventDefault();
    }
});
addEventListener('keyup', e => keys.delete(e.key));
function setMute(on) {
    store.muted = on;
    persist();
    sound.mute(on);
    for (const b of $$('[data-mute]')) {
        b.textContent = on ? 'Ton ist aus' : 'Ton ist an';
        b.setAttribute('aria-pressed', String(!on));
    }
}
for (const id of ['go', 'again', 'restart'])
    $(id).onclick = openPick;
$('resume').onclick = () => resume();
$('stop').onclick = () => pause();
$('home').onclick = () => { titleScreen(); sound.setMood('title'); };
for (const b of $$('[data-mute]'))
    b.onclick = () => { sound.start(); setMute(!store.muted); };
// Wer das Vollbild mitten in der Runde verlässt, bekommt eine Pause statt eines springenden Bildes.
setupFullscreen($$('[data-full]'), on => { if (!on)
    pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) {
    if (state === 'play')
        pause();
    else
        sound.sleep();
}
else if (state !== 'pause')
    sound.wake(); });
addEventListener('blur', () => { if (state === 'play' && !document.hasFocus() && matchMedia('(pointer: coarse)').matches)
    pause(); });
// ---- Takt: feste Schritte, damit das Spiel auf jedem Gerät gleich schnell ist ----
const STEP = 1 / 60;
let last = 0, debt = 0, steered = 0;
function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000 || 0);
    last = now;
    if (frozen())
        return;
    advance(dt);
}
function advance(dt) {
    if (state === 'title' || state === 'base' || state === 'pick') {
        idle(dt);
        render.draw(game, dt, 'title');
        return;
    }
    debt += dt;
    while (debt >= STEP && state !== 'shop' && state !== 'level') {
        debt -= STEP;
        const dir = (keys.has('ArrowRight') || keys.has('d') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0);
        if (dir)
            game.target = Math.max(ROAD_L, Math.min(ROAD_R, game.x + dir * 16));
        else if (steered)
            game.target = game.x + steered * 3;
        steered = dir;
        if (state === 'play')
            game.step(STEP);
        for (const e of game.events.splice(0))
            handle(e);
        if (state === 'play' && game.arms.some(a => a.id === 'flame'))
            sound.flame();
    }
    render.draw(game, dt, 'play');
    hud();
}
for (const el of /** @type {NodeListOf<HTMLImageElement>} */ ($$('[data-gem]')))
    el.src = spr.gemIcon[el.dataset.gem];
new ResizeObserver(layout).observe(stage);
layout();
setMute(store.muted);
const refunded = settle();
titleScreen();
const hot = /** @type {any} */ (window).claude?.hot;
const restore = (d) => { if (d?.run && state === 'title') {
    game = new Game(render.H, store.perks);
    game.load(d.run);
    // Die Runde geht weiter, also stehen ihre ungesicherten Kristalle wieder auf dem Spiel.
    store.green -= Math.min(refunded, rescued(game.risk));
    store.risk = refunded ? game.risk : 0;
    persist();
    shown.gate = '-';
    hud();
    show('pause');
} };
hot?.snapshot?.(() => ((state === 'play' || state === 'pause' || state === 'shop' || state === 'level') && !game.over ? { run: game.save() } : {}));
if (hot?.ready)
    hot.ready(restore);
else
    restore(hot?.data);
// Für Tests: Spiel Schritt für Schritt vorspulen
Object.assign(window, { nebel: { get game() { return game; }, get state() { return state; }, advance, begin, render, sound } });
requestAnimationFrame(frame);
