// Eine Münze mit Zahl, für Anzeige und Menüs.
import { COINS } from '../config/coins.ts';
import type { Coin } from '../config/coins.ts';
import { spr } from './app.ts';

export function coin(id: Coin, text: string | number, extra = ''): HTMLElement {
  const el = document.createElement('span'), img = document.createElement('img');
  el.className = ('coin ' + extra).trim();
  img.src = spr.gemIcon[id]!;
  img.alt = COINS[id].many;
  el.append(img, String(text));
  return el;
}
