// Einstellung: Löst die Spezialfähigkeit von selbst aus oder per Knopf?
import { $, game } from './app.ts';
import { persist, store } from './storage.ts';

export function setAuto(on: boolean): void {
  store.auto = on;
  persist();
  game.autoSpecial = on;
  $('auto').textContent = on ? 'Fähigkeit: von selbst' : 'Fähigkeit: per Knopf';
  $('auto').hidden = !game.perk('special');
}
