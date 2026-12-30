// Der Unterschlupf: sechs Währungen auf dem Regal, darunter die Felder, in die man investiert.
import { COINS } from '../config/coins.ts';
import type { Coin } from '../config/coins.ts';
import { SHELVES } from '../config/shelter.ts';
import type { Field } from '../config/shelter.ts';
import { canInvest, improvable, invest, isFull, stageOf } from '../game/shelter.ts';
import type { Screen } from './app.ts';
import { $, buzz, opened, show, sound, spr, state, tooSoon } from './app.ts';
import { drawOver, titleScreen } from './screens.ts';
import { count } from './stats.ts';
import { persist, store } from './storage.ts';

export let baseFrom: Screen = 'title'; // von hier kam man in den Unterschlupf
let tab: Coin = 'gear', detail: Field | null = null;

const make = (tag: string, cls: string, html: string): HTMLElement => {
  const el = document.createElement(tag);
  el.className = cls;
  el.innerHTML = html;
  return el;
};
const shelf = () => SHELVES.find(s => s.coin === tab)!;
const picture = (f: Field, icon?: string): string => icon ? spr.portraits[icon] ?? spr.icons[icon]! : spr.icons['up-' + f.id]!;

function buy(f: Field): void {
  if (tooSoon() || !invest(f, store.perks, store.coins))
    return;
  persist();
  count('shelter_buy', { perk: f.id, step: stageOf(f, store.perks) });
  sound.buy();
  buzz(25);
  drawBase();
}

function tabs(): void {
  $('b-tabs').replaceChildren(...SHELVES.map(s => {
    const on = s.coin === tab, b = make('button', 'tab' + (s.fields.some(f => canInvest(f, store.perks, store.coins)) ? ' dot' : ''), `<img alt="" src="${spr.gemIcon[s.coin]}"><span></span>`);
    b.style.setProperty('--glow', `var(--c-${s.coin})`);
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', `${COINS[s.coin].many}: ${store.coins[s.coin]}`);
    b.querySelector('span')!.textContent = store.coins[s.coin].toLocaleString('de-DE');
    b.onclick = () => {
      tab = s.coin;
      detail = null;
      drawBase();
      $('b-list').scrollTop = 0;
    };
    return b;
  }));
}

function row(f: Field): HTMLElement {
  const stage = stageOf(f, store.perks), full = isFull(f, store.perks), can = canInvest(f, store.perks, store.coins);
  const el = make('div', 'card field' + (can || full ? '' : ' dim'), `<button class="look"><img alt="" src="${picture(f)}"><span><b></b><small></small><span class="steps">${f.costs.map((_, i) => `<i class="${i < stage ? 'on' : ''}"></i>`).join('')}</span></span></button><button class="buy${can ? '' : ' off'}"><img alt="" src="${spr.gemIcon[f.coin]}"><span></span></button>`);
  el.dataset.id = f.id;
  el.querySelector('b')!.textContent = f.name;
  el.querySelector('small')!.textContent = f.text;
  const look = el.querySelector<HTMLElement>('.look')!, b = el.querySelector<HTMLElement>('.buy')!;
  look.setAttribute('aria-label', `${f.name}, Stufe ${stage} von ${f.costs.length}, Einzelheiten`);
  look.onclick = () => {
    detail = f;
    opened();
    drawBase();
  };
  b.querySelector('img')!.hidden = full;
  b.querySelector('span')!.textContent = full ? 'Voll' : String(f.costs[stage]);
  b.setAttribute('aria-disabled', String(!can));
  b.setAttribute('aria-label', full ? `${f.name} ist voll ausgebaut` : `${f.name} für ${f.costs[stage]} ${COINS[f.coin].many} ausbauen`);
  b.onclick = () => buy(f);
  return el;
}

// Angetippt: alle Stufen eines Feldes und was als Nächstes kommt
function sheet(): void {
  $('b-detail').hidden = $('b-shade').hidden = !detail;
  if (!detail)
    return;
  const f = detail, stage = stageOf(f, store.perks), can = canInvest(f, store.perks, store.coins);
  $<HTMLImageElement>('d-icon').src = picture(f);
  $('d-name').textContent = f.name;
  $('d-what').textContent = f.text;
  $('d-steps').replaceChildren(...f.steps.map((s, i) => {
    const li = make('li', i < stage ? 'have' : i === stage ? 'next' : '', `<span class="no">${i + 1}</span><img alt="" src="${picture(f, s.icon)}"><span class="what"><b></b><small></small></span><span class="price"><img alt="" src="${spr.gemIcon[f.coin]}"><span></span></span>`);
    li.querySelector('b')!.textContent = s.label;
    li.querySelector('small')!.textContent = s.sub ?? '';
    li.querySelector<HTMLElement>('.price img')!.hidden = i < stage;
    li.querySelector('.price span')!.textContent = i < stage ? 'Hast du' : String(f.costs[i]);
    return li;
  }));
  const b = $('d-buy');
  b.className = can ? 'main' : 'main off';
  b.setAttribute('aria-disabled', String(!can));
  b.textContent = isFull(f, store.perks) ? 'Voll ausgebaut' : can ? `Kaufen für ${f.costs[stage]}` : `Dir fehlen noch ${f.costs[stage]! - store.coins[f.coin]}`;
  b.onclick = () => buy(f);
}

function drawBase(): void {
  const s = shelf(), all = s.fields.reduce((n, f) => n + f.costs.length, 0), got = s.fields.reduce((n, f) => n + stageOf(f, store.perks), 0);
  $('base').style.setProperty('--coin', `var(--c-${tab})`);
  tabs();
  $('b-title').textContent = s.title;
  $('b-from').textContent = s.from;
  $('b-done').textContent = `${got} von ${all} Stufen`;
  $('fields').replaceChildren(...s.fields.map(row));
  sheet();
}

function closeDetail(): void {
  detail = null;
  drawBase();
}
$('b-shade').onclick = closeDetail;
$('d-close').onclick = closeDetail;

export function openBase(): void {
  if (state !== 'pick')
    baseFrom = state;
  // Gleich dort aufschlagen, wo man sich etwas leisten kann
  if (!shelf().fields.some(f => canInvest(f, store.perks, store.coins)))
    tab = SHELVES.find(s => s.fields.some(f => canInvest(f, store.perks, store.coins)))?.coin ?? tab;
  detail = null;
  opened();
  drawBase();
  show('base');
}

export function leaveBase(): void {
  if (baseFrom === 'over') {
    drawOver();
    show('over');
  }
  else
    titleScreen();
}

export const canImprove = (): boolean => improvable(store.perks, store.coins);
