// Figur wählen, vor jeder Runde.
import { CHARACTERS } from '../config/player.ts';
import type { Character } from '../config/player.ts';
import { FIELDS } from '../config/shelter.ts';
import { WEAPONS } from '../config/weapons.ts';
import { unlocked } from '../game/shelter.ts';
import { Game } from '../game/game.ts';
import type { Screen } from './app.ts';
import { $, render, show, spr, state } from './app.ts';
import { titleScreen } from './screens.ts';
import { persist, store } from './storage.ts';
import { trialPerks, trialWave } from './trial.ts';

export let pickFrom: Screen = 'title'; // von hier kam man zur Auswahl

export function openPick(): void {
  pickFrom = state;
  const box = $('heroes');
  box.replaceChildren();
  const free = unlocked(store.perks);
  if (!free.some(c => c.id === store.who))
    store.who = free[0]!.id;
  for (const c of CHARACTERS) {
    if (!trialWave && !free.includes(c)) {
      box.append(closed(c));
      continue;
    }
    const b = document.createElement('button'), w = WEAPONS[c.weapon];
    b.className = 'hero';
    b.dataset.id = c.id;
    b.setAttribute('role', 'radio');
    b.innerHTML = `<img alt="" src="${spr.portraits[c.id]}"><span><b></b><small class="gun"><img alt="" src="${spr.icons[c.weapon]}"><span></span></small><small></small><span class="hp"><img alt="" src="${spr.heart}"><span></span></span></span>`;
    b.querySelector('b')!.textContent = c.name;
    b.querySelector('.gun span')!.textContent = w.name;
    b.querySelector('.hp span')!.textContent = `${Math.round(new Game(render.H, trialWave ? trialPerks : store.perks, c.id).maxLife)} Leben`;
    b.querySelectorAll('small')[1]!.textContent = c.text;
    b.onclick = () => { store.who = c.id; persist(); mark(); };
    box.append(b);
  }
  const mark = () => { for (const b of box.querySelectorAll('button'))
    b.setAttribute('aria-checked', String(b.dataset.id === store.who)); };
  mark();
  show('pick');
}

// Noch nicht freigekauft: nur der Umriss und was sie kostet
function closed(c: Character): HTMLElement {
  const el = document.createElement('div'), i = CHARACTERS.indexOf(c), price = FIELDS.find(f => f.id === 'chars')!.costs[i - 1]!;
  el.className = 'hero locked';
  el.innerHTML = `<img alt="" src="${spr.portraits[c.id]}"><span><b></b><small></small><small class="cost"><img alt="" src="${spr.gemIcon.skull}"><span></span></small></span>`;
  el.querySelector('b')!.textContent = c.name;
  el.querySelector('small')!.textContent = `${WEAPONS[c.weapon].name}. ${c.text}`;
  el.querySelector('.cost span')!.textContent = `${price} im Unterschlupf`;
  return el;
}

export function leavePick(): void {
  if (pickFrom === 'base')
    show('base');
  else if (pickFrom === 'title')
    titleScreen();
  else
    show(pickFrom);
}
