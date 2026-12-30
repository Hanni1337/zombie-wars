// Anzeige während der Runde: Punkte, Leben, Kristalle, Tore und kurze Meldungen.
import { ROAD_L, ROAD_R } from '../config/world.ts';
import { BOSS_NAMES } from '../config/bosses.ts';
import { wareOf } from '../config/loot.ts';
import { LEVELS } from '../config/weapons.ts';
import type { Arm } from '../game/weapons.ts';
import { abilityOf, charged } from '../game/special.ts';
import { COIN_IDS } from '../game/purse.ts';
import { upsOf } from '../game/weapons.ts';
import { $, game, render, spr, stage } from './app.ts';
import { scale } from './layout.ts';
import { coin } from './coins.ts';
import { persist, store } from './storage.ts';
import { effectOf } from './wares.ts';

const gateEls = [0, 1, 2].map(() => {
  const d = document.createElement('div');
  d.innerHTML = '<img alt=""><b></b><span></span>';
  $('gates').append(d);
  return d;
});
const fresh = () => ({ score: -1, life: -1, gate: '-', wave: -1, bar: -1, rank: -1, arms: '', boss: -2, red: -1, bag: '', special: '' });
export let shown = fresh(); // was gerade dasteht. Nur was sich ändert, wird neu geschrieben.
export const resetHud = (): void => { shown = fresh(); };

// Vier Punkte bis zum Perk. ahead: der nächste leuchtet, wenn man diese Karte nimmt.
export function pips(arm: Arm, ahead = false): string {
  const have = upsOf(arm), need = LEVELS.upsForPerk;
  return `<span class="pips${arm.perk ? ' perk' : ''}">` + Array.from({ length: need }, (_, i) => `<i class="${i < have ? 'on' : ahead && i === have ? 'new' : ''}"></i>`).join('') + '</span>';
}

export function hud(): void {
  stage.toggleAttribute('data-flight', game.view > 0);
  if (shown.red !== game.red) {
    shown.red = game.red;
    $('n-red').textContent = game.red.toLocaleString('de-DE');
  }
  // Nur Münzen, die man in dieser Runde schon gefunden hat. Orange heißt: noch nicht gesichert.
  const bag = COIN_IDS.map(id => `${game.bag[id]}/${game.safe[id]}`).join();
  if (shown.bag !== bag) {
    shown.bag = bag;
    $('bag').replaceChildren(...COIN_IDS.filter(id => game.bag[id]).map(id => coin(id, game.bag[id], game.bag[id] > game.safe[id] ? 'open' : '')));
  }
  if (shown.score !== game.score) {
    shown.score = game.score;
    $('score').textContent = game.score.toLocaleString('de-DE');
  }
  if (shown.wave !== game.wave) {
    shown.wave = game.wave;
    $('wave').textContent = 'Welle ' + Math.max(1, game.wave);
  }
  const life = Math.ceil(game.life), full = Math.round(game.maxLife);
  if (shown.life !== life) {
    shown.life = life;
    $('lifefill').style.width = life / full * 100 + '%';
    $('lifenum').textContent = String(life);
    $('life').classList.toggle('low', life < full * 0.3);
    $('life').setAttribute('aria-label', `${life} von ${full} Leben`);
  }
  if (shown.rank !== game.rank) {
    shown.rank = game.rank;
    $('rank').textContent = 'Level ' + game.rank;
  }
  // Knopf der Spezialfähigkeit: füllt sich mit jedem Kill
  const fill = game.perk('special') ? Math.floor(charged(game) * 20) * 5 : -1, special = `${fill}${game.special.left > 0}${game.character.id}`;
  if (shown.special !== special) {
    shown.special = special;
    const b = $('special');
    b.hidden = fill < 0;
    b.classList.toggle('ready', fill >= 100 || game.special.left > 0);
    b.querySelector('i')!.style.height = Math.max(0, fill) + '%';
    b.querySelector('img')!.src = spr.icons['special-' + game.character.id]!;
    b.setAttribute('aria-label', abilityOf(game).name);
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
      $('bossname').textContent = BOSS_NAMES[b.look]!;
      $('bossfill').style.width = bp + '%';
    }
  }
  const g = game.gate, key = g ? g.options.join() : '';
  if (shown.gate !== key) {
    shown.gate = key;
    $('gates').hidden = !g;
    g?.options.forEach((id, i) => {
      const u = wareOf(id), el = gateEls[i]!;
      el.querySelector('img')!.src = spr.icons[u.icon]!;
      el.children[1]!.textContent = u.name;
      el.children[2]!.textContent = effectOf(u);
    });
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

export function toast(text: string, small = '', red = false, ms = 1700): void {
  const t = $('toast');
  t.innerHTML = '<b></b><span></span>';
  t.children[0]!.textContent = text;
  t.children[1]!.textContent = small;
  t.className = red ? 'red show' : 'show';
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { t.className = red ? 'red' : ''; }, ms);
}
// Erklärungen zu den Kristallen kommen genau einmal.
export function hint(id: string, text: string, small: string): void {
  if (store.hints[id])
    return;
  store.hints[id] = true;
  persist();
  toast(text, small, false, 2800);
}
