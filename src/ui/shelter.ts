// Der Unterschlupf: dauerhafte Verbesserungen für grüne Kristalle.
import { PERKS } from '../config/shelter.ts';
import type { Screen } from './app.ts';
import { $, opened, show, spr, state } from './app.ts';
import { drawOver, titleScreen } from './screens.ts';
import { count } from './stats.ts';
import { persist, store } from './storage.ts';
import { refocus, ware } from './wares.ts';

export let baseFrom: Screen = 'title'; // von hier kam man in den Unterschlupf

function drawBase(): void {
  $('b-green').textContent = store.coins.green.toLocaleString('de-DE');
  const box = $('perks');
  box.replaceChildren();
  for (const p of PERKS) {
    const have = store.perks[p.id] ?? 0, price = p.costs[have] ?? 0, full = have >= p.costs.length;
    ware(box, { ...p, note: `${have} von ${p.costs.length}`, icon: spr.icons[p.id]!, gem: 'green', price, ok: !full && store.coins.green >= price, tag: full ? 'Voll' : '' }, () => {
      store.coins.green -= price;
      store.perks[p.id] = have + 1;
      persist();
      count('shelter_buy', { perk: p.id, step: have + 1 });
      drawBase();
      refocus(box, p.id);
    });
  }
}

export function openBase(): void {
  if (state !== 'pick')
    baseFrom = state;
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

// Reichen die grünen Kristalle für irgendeine dauerhafte Verbesserung?
export const canImprove = (): boolean => PERKS.some(p => store.coins.green >= (p.costs[store.perks[p.id] ?? 0] ?? Infinity));
