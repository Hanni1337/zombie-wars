// Zeilen zum Antippen, mit Bild, Name, Wirkung und Preis: im Laden mit roten, im Unterschlupf mit grünen Kristallen.
import type { Upgrade } from '../config/loot.ts';
import { UPGRADES } from '../config/loot.ts';
import { rootOf } from '../game/evolutions.ts';
import type { GemKind } from '../game/types.ts';
import { buzz, game, sound, spr, tooSoon } from './app.ts';

export const byId = (id: string): Upgrade => UPGRADES.find(u => u.id === id)!;
// Was ein Upgrade bewirkt, hängt von der Startwaffe ab.
export const effectOf = (u: Upgrade): string => u.with?.[rootOf(game.arms[0]!.id)] ?? u.effect;

interface Ware {
  id: string;
  name: string;
  effect: string;
  note: string;
  icon: string;
  gem: GemKind;
  price: number;
  ok: boolean; // kaufbar
  tag: string; // steht statt des Preises da, etwa "Voll"
}

export function ware(box: HTMLElement, { id, name, effect, note, icon, gem, price, ok, tag }: Ware, onBuy: () => void): void {
  const b = document.createElement('button');
  b.className = 'ware' + (ok ? '' : ' off') + (tag ? ' done' : '');
  b.dataset.id = id;
  b.innerHTML = '<img alt=""><span><b></b><small></small></span><i><img alt=""><em></em></i>';
  b.querySelector('img')!.src = icon;
  b.querySelector('b')!.textContent = name;
  b.querySelector('small')!.textContent = effect + (note ? ', ' + note : '');
  const coin = b.querySelector<HTMLImageElement>('i img')!;
  coin.src = spr.gemIcon[gem]!;
  coin.hidden = !!tag;
  b.querySelector('em')!.textContent = tag || String(price);
  b.setAttribute('aria-disabled', String(!ok));
  b.onclick = () => {
    if (!ok || tooSoon())
      return;
    onBuy();
    sound.buy();
    buzz(25);
  };
  box.append(b);
}

// Nach dem Kauf wird die Liste neu gezeichnet. Wer mit der Tastatur spielt, bleibt auf derselben Zeile.
export const refocus = (box: HTMLElement, id: string): void => box.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus({ preventScroll: true });
