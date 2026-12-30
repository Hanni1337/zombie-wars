// Figur wählen, vor jeder Runde.
import { CHARACTERS } from '../config/player.ts';
import { WEAPONS } from '../config/weapons.ts';
import { Game } from '../game/game.ts';
import type { Screen } from './app.ts';
import { $, render, show, spr, state } from './app.ts';
import { titleScreen } from './screens.ts';
import { persist, store } from './storage.ts';

export let pickFrom: Screen = 'title'; // von hier kam man zur Auswahl

export function openPick(): void {
  pickFrom = state;
  const box = $('heroes');
  box.replaceChildren();
  for (const c of CHARACTERS) {
    const b = document.createElement('button'), w = WEAPONS[c.weapon];
    b.className = 'hero';
    b.dataset.id = c.id;
    b.setAttribute('role', 'radio');
    b.innerHTML = `<img alt="" src="${spr.portraits[c.id]}"><span><b></b><small class="gun"><img alt="" src="${spr.icons[c.weapon]}"><span></span></small><small></small><span class="hp"><img alt="" src="${spr.heart}"><span></span></span></span>`;
    b.querySelector('b')!.textContent = c.name;
    b.querySelector('.gun span')!.textContent = w.name;
    b.querySelector('.hp span')!.textContent = `${new Game(render.H, store.perks, c.id).maxLife} Leben`;
    b.querySelectorAll('small')[1]!.textContent = c.text;
    b.onclick = () => { store.who = c.id; persist(); mark(); };
    box.append(b);
  }
  const mark = () => { for (const b of box.querySelectorAll('button'))
    b.setAttribute('aria-checked', String(b.dataset.id === store.who)); };
  mark();
  show('pick');
}

export function leavePick(): void {
  if (pickFrom === 'base')
    show('base');
  else if (pickFrom === 'title')
    titleScreen();
  else
    show(pickFrom);
}
