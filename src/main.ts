// Startet das Spiel und gibt den Takt vor. Menüs und Bedienung stehen in ui/, die Regeln in game/.
import { Game } from './game/game.ts';
import { purse, rescued, total } from './game/purse.ts';
import { $, $$, game, render, setGame, show, sound, spr, stage, state } from './ui/app.ts';
import { handle } from './ui/events.ts';
import { hud, shown } from './ui/hud.ts';
import { keys, setMute } from './ui/input.ts';
import { setupInstall } from './ui/install.ts';
import { layout } from './ui/layout.ts';
import { keepOffline } from './ui/offline.ts';
import { catchUp } from './ui/online.ts';
import { begin, frozen, idle, titleScreen } from './ui/screens.ts';
import { setupStats } from './ui/stats.ts';
import { persist, settle, store } from './ui/storage.ts';
import { protect } from './ui/trial.ts';

// ---- Takt: feste Schritte, damit das Spiel auf jedem Gerät gleich schnell ist ----
const STEP = 1 / 60;
let last = 0, debt = 0, steered = 0;

function frame(now: number): void {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000 || 0);
  last = now;
  if (frozen())
    return;
  advance(dt);
}

function advance(dt: number): void {
  if (['title', 'base', 'pick', 'name', 'board'].includes(state)) {
    idle(dt);
    render.draw(game, dt, 'title');
    return;
  }
  debt += dt;
  while (debt >= STEP && state !== 'shop' && state !== 'level') {
    debt -= STEP;
    const dir = (keys.has('ArrowRight') || keys.has('d') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0);
    if (dir)
      game.target = game.x + dir * 16; // Am Straßenrand hält step() die Figur auf.
    else if (steered)
      game.target = game.x + steered * 3;
    steered = dir;
    if (state === 'play') {
      protect(game);
      game.step(STEP);
    }
    for (const e of game.events.splice(0))
      handle(e);
    if (state === 'play' && game.arms.some(a => a.id === 'flame' || a.id === 'hellmouth'))
      sound.flame();
    if (state === 'play' && game.arms.some(a => a.id === 'chainsaw'))
      sound.chainsaw();
  }
  render.draw(game, dt, 'play');
  hud();
}

// ---- Start ----
for (const el of $$<HTMLImageElement>('[data-gem]'))
  el.src = spr.gemIcon[el.dataset.gem!]!;
for (const el of $$<HTMLImageElement>('[data-icon]'))
  el.src = spr.icons[el.dataset.icon!]!;
for (const el of $$('.wall'))
  el.style.backgroundImage = `url(${spr.wall})`;
new ResizeObserver(layout).observe(stage);
layout();
setMute(store.muted);
setupInstall($('install'));
keepOffline();
setupStats();
const refunded = settle();
titleScreen();
catchUp();

// Im Claude-Artifact überlebt eine laufende Runde, wenn die Seite aktualisiert wird.
const hot = (window as any).claude?.hot;
const restore = (d?: { run?: ReturnType<Game['save']> }) => {
  if (!d?.run || state !== 'title')
    return;
  setGame(new Game(render.H, store.perks));
  game.load(d.run);
  // Die Runde geht weiter, also stehen ihre ungesicherten Münzen wieder auf dem Spiel.
  const back = rescued(game.risk);
  store.coins = purse(id => store.coins[id] - Math.min(refunded[id], back[id]));
  store.risk = total(refunded) ? game.risk : purse();
  persist();
  shown.gate = '-';
  hud();
  show('pause');
};
hot?.snapshot?.(() => ((state === 'play' || state === 'pause' || state === 'shop' || state === 'level') && !game.over ? { run: game.save() } : {}));
if (hot?.ready)
  hot.ready(restore);
else
  restore(hot?.data);

// Für Tests: Spiel Schritt für Schritt vorspulen
Object.assign(window, { nebel: { get game() { return game; }, get state() { return state; }, advance, begin, render, sound } });
requestAnimationFrame(frame);
