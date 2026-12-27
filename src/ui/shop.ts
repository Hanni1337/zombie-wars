// Der Schwarzmarkt nach jedem Boss.
import { $, game, opened, show, spr, tooSoon } from './app.ts';
import { hud } from './hud.ts';
import { byId, effectOf, refocus, ware } from './wares.ts';

function drawShop(): void {
  $('s-red').textContent = game.red.toLocaleString('de-DE');
  const box = $('offers');
  box.replaceChildren();
  for (const id of game.shop!) {
    const u = byId(id), can = game.canBuy(id), have = game.level(id);
    ware(box, { ...u, effect: effectOf(u), note: have ? 'hast du ' + have + '×' : '', icon: spr.icons[id]!, gem: 'red', price: game.price(id), ok: can === 'ok', tag: can === 'sold' ? 'Gekauft' : can === 'full' ? 'Voll' : '' }, () => { game.buy(id); hud(); drawShop(); refocus(box, id); });
  }
  $('leave').textContent = game.sold.length ? 'Weiter' : 'Nichts kaufen';
}

export function openShop(): void {
  opened();
  $('toast').className = '';
  drawShop();
  show('shop');
}

export function leaveShop(): void {
  if (tooSoon())
    return;
  game.closeShop();
  show('play');
}
