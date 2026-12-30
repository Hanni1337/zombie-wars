// Aufstieg: neue Waffe, Power-up oder Perk.
import { percent } from '../config/text.ts';
import { EXTRA_PERKS, evolution } from '../config/evolutions.ts';
import { LEVELS, WEAPONS, weapon } from '../config/weapons.ts';
import { mostUps, upsOf } from '../game/weapons.ts';
import { $, buzz, game, opened, show, sound, spr, tooSoon } from './app.ts';
import { hud, pips } from './hud.ts';

const KINDS: Record<string, { name: string; effect: string }> = { dmg: { name: 'Schaden', effect: `+${percent(LEVELS.upDamage)} Schaden` }, rate: { name: 'Tempo', effect: `+${percent(LEVELS.upRate)} Tempo` } };

function card(box: HTMLElement, i: number, icon: string, name: string, effect: string, side: string): void {
  const b = document.createElement('button');
  b.className = 'ware';
  b.innerHTML = '<img alt=""><span><b></b><small></small></span><i></i>';
  b.querySelector('img')!.src = icon;
  b.querySelector('b')!.textContent = name;
  b.querySelector('small')!.textContent = effect;
  b.querySelector('i')!.innerHTML = side;
  b.onclick = () => {
    // Der Finger steuert beim Aufstieg oft noch, das darf nichts auswählen.
    if (tooSoon())
      return;
    game.choose(i);
    game.events = game.events.filter(e => e.t !== 'level');
    sound.buy();
    buzz(25);
    hud();
    if (game.choice)
      openLevel();
    else
      show('play');
  };
  box.append(b);
}

$('l-roll').onclick = () => {
  if (tooSoon() || !game.rerollChoice())
    return;
  openLevel();
  sound.roll();
  buzz(25);
};

export function openLevel(): void {
  const c = game.choice, box = $('l-cards');
  if (!c)
    return;
  opened();
  $('toast').className = '';
  box.replaceChildren();
  $('level').classList.toggle('perk', c.kind === 'perk' || c.kind === 'evolve');
  $('l-title').textContent = c.kind === 'perk' ? 'Perk' : 'Level ' + game.rank;
  if (c.kind === 'weapon') {
    $('l-text').textContent = 'Nimm eine neue Waffe mit';
    c.options.forEach((o, i) => card(box, i, spr.icons[o.id]!, WEAPONS[o.id].name, WEAPONS[o.id].text, ''));
  }
  else if (c.kind === 'perk') {
    const a = game.arms[c.options[0]!.arm]!, w = weapon(a.id);
    $('l-text').textContent = `${w.name}: Such dir einen aus`;
    c.options.forEach((o, i) => {
      const p = [...w.perks, ...EXTRA_PERKS].find(p => p.id === o.id)!;
      card(box, i, spr.icons[a.id]!, p.name, p.effect, '');
    });
  }
  else if (c.kind === 'evolve') {
    const id = c.options[0]!.id!, [a, b] = evolution(id)!.from;
    $('l-title').textContent = 'Evolution';
    $('l-text').textContent = `${WEAPONS[a].name} und ${WEAPONS[b].name} können verschmelzen`;
    card(box, 0, spr.icons[id]!, WEAPONS[id].name, WEAPONS[id].text, '');
    card(box, 1, spr.icons[b]!, 'Getrennt lassen', 'Beide Waffen bleiben, wie sie sind', '');
  }
  else {
    $('l-text').textContent = `${LEVELS.upsForPerk} Power-ups je Waffe geben einen Perk`;
    c.options.forEach((o, i) => {
      const a = game.arms[o.arm]!, w = WEAPONS[a.id], k = KINDS[o.what] ?? w.special;
      card(box, i, spr.icons[a.id]!, k.name, `${w.name}: ${k.effect}`, a.perk ? `${upsOf(a)} von ${mostUps(a)}` : 'Perk' + pips(a, true));
    });
  }
  const roll = $('l-roll');
  roll.hidden = !game.rerolls || (c.kind !== 'weapon' && c.kind !== 'power');
  roll.querySelector('span')!.textContent = `Neu würfeln (${game.rerolls})`;
  if (c.kind === 'perk' || c.kind === 'evolve')
    sound.rage();
  else
    sound.level();
  show('level');
}
