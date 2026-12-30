// Knöpfe im Titel: gleich an einer späteren Welle beginnen, wie mit ?welle= im Spiel. Dort kann man nicht scheitern.
import { tryFrom } from '../src/ui/trial.ts';
import { store } from '../src/ui/storage.ts';
import { COIN_IDS, purse } from '../src/game/purse.ts';
import { $ } from '../src/ui/app.ts';

// Zum Ausprobieren des Unterschlupfs liegt schon etwas im Regal, aber nur beim allerersten Start.
if (!store.played && !COIN_IDS.some(id => store.coins[id]))
  store.coins = purse(() => 80);
store.name ||= 'Test'; // ohne Bestenliste braucht niemand einen Namen
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-welle]'))
  b.onclick = () => {
    tryFrom(Number(b.dataset.welle));
    $('go').click();
  };
$('go').addEventListener('pointerdown', () => tryFrom(0));
