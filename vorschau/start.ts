// Knöpfe im Titel: gleich an einer späteren Welle beginnen, wie mit ?welle= im Spiel. Dort kann man nicht scheitern.
import { tryFrom } from '../src/ui/trial.ts';
import { store } from '../src/ui/storage.ts';
import { $ } from '../src/ui/app.ts';

store.name ||= 'Test'; // ohne Bestenliste braucht niemand einen Namen
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-welle]'))
  b.onclick = () => {
    tryFrom(Number(b.dataset.welle));
    $('go').click();
  };
$('go').addEventListener('pointerdown', () => tryFrom(0));
