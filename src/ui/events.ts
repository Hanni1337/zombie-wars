// Übersetzt Ereignisse aus der Spiellogik in Ton, Meldungen und Menüs. Das Bild dazu macht render.react.
import { BOSS_NAMES } from '../config/bosses.ts';
import { ABILITIES } from '../config/abilities.ts';
import { COINS } from '../config/coins.ts';
import { PLAYER } from '../config/player.ts';
import { wareOf } from '../config/loot.ts';
import { WEAPONS } from '../config/weapons.ts';
import { percent } from '../config/text.ts';
import type { GameEvent } from '../game/types.ts';
import { plus, purse, total } from '../game/purse.ts';
import { lookAt } from '../game/scenery.ts';
import { buzz, game, render, sound } from './app.ts';
import { hint, toast } from './hud.ts';
import { openLevel } from './levelup.ts';
import { finish } from './screens.ts';
import { openShop } from './shop.ts';
import { persist, store } from './storage.ts';
import { effectOf } from './wares.ts';

export function handle(e: GameEvent): void {
  render.react(e);
  switch (e.t) {
    case 'shot':
      sound.shot(e.gun);
      break;
    case 'swing':
      sound.swing(e.hits, e.spin);
      break;
    case 'arc':
      sound.zap();
      break;
    case 'beam':
      sound.beam();
      break;
    case 'snipe':
      sound.snipe();
      break;
    case 'land':
      sound.land(e.kind);
      break;
    case 'dive':
      sound.caw();
      break;
    case 'lob':
      sound.lob();
      break;
    case 'throw':
      sound.saw();
      break;
    case 'rage':
      sound.rage();
      toast('Blutrausch', '', true, 900);
      break;
    case 'shield':
      sound.shield();
      buzz(40);
      break;
    case 'revive':
      sound.special('nun');
      toast('Auferstanden', 'Das klappt nur einmal pro Runde', false, 2200);
      buzz([80, 60, 200]);
      break;
    case 'treasure':
      hint('treasure', 'Schatzzombie', 'Schieß ihn ab, bevor er vorbei ist');
      break;
    case 'special':
      sound.special(e.who);
      toast(ABILITIES[e.who]!.name, '', false, 900);
      buzz(50);
      break;
    case 'evolve':
      toast(WEAPONS[e.id].name, 'Zwei Waffen werden eine', true, 1800);
      buzz([60, 40, 160]);
      break;
    case 'level':
      openLevel();
      break;
    case 'levelheal':
      sound.upgrade();
      toast('Level ' + game.rank, `Heilt ${percent(PLAYER.bandage)}`, false, 1100);
      break;
    case 'hit':
      sound.hit();
      break;
    case 'blast':
      sound.blast();
      break;
    case 'kill':
      sound.kill(e.kind);
      if (e.kind === 'boss') {
        sound.setMood('play');
        buzz(80);
      }
      break;
    case 'hurt':
      sound.hurt();
      buzz([60, 40, 60]);
      break;
    case 'gate':
      sound.gate();
      if (game.gateCount === 1)
        toast('Such dir eins aus', 'Belohnung für den Boss', false, 2600);
      break;
    case 'carrier':
      if (game.dropCount === 1)
        toast('Power-up voraus', 'Den im gelben Anzug abschießen', false, 2800);
      break;
    case 'drop':
      sound.drop();
      break;
    case 'gem':
      sound.gem(e.kind);
      if (e.kind !== 'red') {
        // Direkt nach einem Boss sind sie sofort sicher, sonst erst beim nächsten.
        if (game.shopIn >= 0)
          store.coins[e.kind] += e.n;
        store.risk = game.risk;
        persist();
        buzz(20);
        // Beim allerersten Fund die Regel, danach bei jeder neuen Sorte, wofür sie gut ist.
        if (!store.hints.risk)
          hint('risk', COINS[e.kind].one, 'Sicher erst nach dem nächsten Boss. Stirbst du vorher, verlierst du die Hälfte.');
        else
          hint('coin-' + e.kind, COINS[e.kind].one, COINS[e.kind].hint);
      }
      else
        hint('xp', 'Rote Kristalle', 'Geben Erfahrung. Nach dem Boss kaufst du damit auch ein.');
      break;
    case 'bank':
      toast('Erledigt', `+${e.points} Punkte` + (total(e.safe) ? ', Beute gesichert' : ''));
      store.coins = plus(store.coins, e.safe);
      store.risk = purse();
      persist();
      if (total(e.safe))
        sound.bank();
      break;
    case 'crystal':
      sound.crystal();
      buzz(30);
      hint('crystal', 'Kristallzombie', 'Gibt grüne Edelsteine, solange du auf ihn hältst');
      break;
    case 'shard':
      sound.shard(e.last);
      buzz(e.last ? 60 : 25);
      break;
    case 'shop':
      openShop();
      break;
    case 'pickup':
    case 'upgrade': {
      sound.upgrade();
      const u = wareOf(e.id);
      toast(u.name, effectOf(u), false, 1100);
      buzz(25);
      break;
    }
    case 'wave':
      if (!game.gate)
        toast('Welle ' + e.n, lookAt(e.n).from === e.n ? lookAt(e.n).name : '');
      break;
    case 'crossing':
      sound.gate();
      toast('Kreuzung', `${e.side < 0 ? 'Links' : 'Rechts'} ist es ${percent(e.more)} schwerer`, false, 3200);
      break;
    case 'turn':
      sound.turn();
      buzz(30);
      break;
    case 'warn':
      sound.setMood('boss');
      sound.warn();
      toast(BOSS_NAMES[(e.n - 1) % 3]!, 'kommt aus dem Nebel', true, 2300);
      break;
    case 'boss':
      sound.roar();
      buzz(120);
      break;
    case 'flight':
      sound.setMood('boss');
      sound.roar();
      buzz([80, 60, 120]);
      // Die Erklärung kommt nur beim ersten Mal.
      toast('Flucht', store.hints.flight ? '' : 'Helle Ranken brechen schnell. Drück zur Seite, um dort zu schneiden.', true, store.hints.flight ? 1500 : 3000);
      store.hints.flight = true;
      persist();
      break;
    case 'sprint':
      sound.roar();
      buzz([50, 40, 50, 40, 90]);
      toast('', e.last ? 'Gleich geschafft, sie rennen!' : 'Sie rennen!', true, 1300);
      break;
    case 'chop':
      sound.chop();
      break;
    case 'steps':
      sound.steps(e.near);
      break;
    case 'caught':
      toast('Erwischt', 'Weiter hacken', true, 1000);
      break;
    case 'thrown':
      toast('', 'Horde zurückgeworfen', false, 1000);
      break;
    case 'escaped':
      sound.setMood('play');
      buzz([40, 40, 160]);
      toast('Entkommen', '', false, 1900);
      break;
    case 'held':
      hint('held', 'Weg versperrt', 'Schieß dich durch oder such eine Lücke');
      break;
    case 'chip':
      sound.chip(e.kind);
      break;
    case 'smash':
      sound.smash(e.kind);
      break;
    case 'burst':
      sound.kill(e.kind);
      break;
    case 'boom':
      sound.boom();
      buzz(35);
      break;
    case 'over':
      finish();
      break;
  }
}
