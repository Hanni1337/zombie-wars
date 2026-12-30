// Der Schwarzmarkt nach jedem Boss.
import { RARITIES, wareOf } from '../config/loot.ts';
import { $, buzz, game, opened, show, sound, spr, tooSoon } from './app.ts';
import { hud } from './hud.ts';
import { effectOf } from './wares.ts';

function drawShop(): void {
  $('s-red').textContent = game.red.toLocaleString('de-DE');
  $('offers').replaceChildren(...game.shop!.map(offer));
  const roll = $('s-roll');
  roll.hidden = !game.rerolls;
  roll.querySelector('span')!.textContent = `Neu würfeln (${game.rerolls})`;
}

function offer(key: string): HTMLElement {
  const w = wareOf(key), can = game.canBuy(key), sold = can === 'sold', price = game.price(key), have = game.level(w.id);
  const el = document.createElement('div');
  el.className = `card r${w.rarity}` + (sold ? ' sold' : '');
  el.innerHTML = `<img alt="" src="${spr.icons[w.icon]}"><div><div class="rarity"><span></span>${'<i></i>'.repeat(w.rarity + 1)}</div><b></b><small></small></div><button><img alt="" src="${spr.gemIcon.red}"><span></span></button>`;
  el.querySelector('.rarity span')!.textContent = RARITIES[w.rarity]!;
  el.querySelector('b')!.textContent = w.name;
  el.querySelector('small')!.textContent = effectOf(w) + (have && !sold && w.id !== 'heal' ? `, hast du ${have}×` : '');
  const b = el.querySelector('button')!;
  b.className = can === 'ok' ? 'buy' : 'buy off';
  b.setAttribute('aria-disabled', String(can !== 'ok'));
  b.setAttribute('aria-label', sold ? `${w.name} ist gekauft` : `${w.name}, ${RARITIES[w.rarity]}, für ${price} kaufen`);
  b.querySelector('img')!.hidden = sold || can === 'full';
  b.querySelector('span')!.textContent = sold ? 'Gekauft' : can === 'full' ? 'Voll' : String(price);
  b.onclick = () => {
    if (tooSoon() || !game.buy(key))
      return;
    sound.buy();
    buzz(25);
    hud();
    drawShop();
  };
  return el;
}

export function openShop(): void {
  opened();
  $('toast').className = '';
  drawShop();
  $('offers').scrollTop = 0;
  show('shop');
}

$('s-roll').onclick = () => {
  if (tooSoon() || !game.rerollShop())
    return;
  sound.roll();
  buzz(25);
  drawShop();
};

export function leaveShop(): void {
  if (tooSoon())
    return;
  game.closeShop();
  show('play');
}
