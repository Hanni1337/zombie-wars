// Statistik: fragt einmal um Erlaubnis und meldet dann, wie die Runden laufen.
import { ANALYTICS } from '../config/analytics.ts';
import type { Game } from '../game/game.ts';
import { send, turnOff, turnOn } from '../stats/google.ts';
import { endFacts, isReady, startFacts } from '../stats/run.ts';
import type { Ending, Facts } from '../stats/run.ts';
import { $, $$ } from './app.ts';
import { persist, store } from './storage.ts';
import { trialWave } from './trial.ts';

// Beim Entwickeln und mit ?welle=15 wird nicht gezählt, das würde die Zahlen verfälschen.
const possible = import.meta.env.PROD && !trialWave && isReady(ANALYTICS) && !['localhost', '127.0.0.1'].includes(location.hostname);

export function count<K extends keyof Facts>(name: K, facts: Facts[K]): void {
  if (possible && store.stats)
    send(name, facts);
}

// ---- Runden ----
let running: Game | null = null; // die Runde, deren Ende noch nicht gemeldet ist

export function runEnded(ending: Ending): void {
  if (running)
    count('run_end', endFacts(running, ending));
  running = null;
}

export function runStarted(g: Game): void {
  runEnded('quit');
  running = g;
  count('run_start', startFacts(g));
}

// ---- Einwilligung ----
function draw(): void {
  $('consent').hidden = store.stats !== undefined;
  $('d-state').textContent = store.stats === undefined ? 'Du hast noch nicht entschieden.' : store.stats ? 'Statistik ist erlaubt.' : 'Statistik ist abgelehnt.';
}

function decide(yes: boolean): void {
  store.stats = yes;
  persist();
  if (yes)
    turnOn();
  else
    turnOff();
  draw();
}

export function setupStats(): void {
  if (!possible)
    return;
  const dialog = $<HTMLDialogElement>('privacy');
  $('d-contact').textContent = ANALYTICS.contact.join('\n');
  $('d-days').textContent = String(ANALYTICS.cookieDays);
  $('d-months').textContent = String(ANALYTICS.keepMonths);
  for (const b of $$('[data-stats]'))
    b.onclick = () => decide(b.dataset.stats === 'yes');
  for (const b of $$('[data-privacy]'))
    b.onclick = () => dialog.showModal();
  $('d-close').onclick = () => dialog.close();
  $('t-privacy').hidden = false;
  if (store.stats)
    turnOn();
  draw();
}
