// Die Bestenliste.
import type { Rank } from '../online/types.ts';
import type { Screen } from './app.ts';
import { $, show, state } from './app.ts';
import { sync } from './online.ts';
import { store } from './storage.ts';

export let boardFrom: Screen = 'title'; // von hier kam man zur Liste

function row({ place, name, score, wave, me }: Rank): HTMLElement {
  const li = document.createElement('li');
  li.classList.toggle('me', me);
  // textContent statt innerHTML: Namen kommen von fremden Leuten.
  for (const text of [String(place), name, `Welle ${wave}`, score.toLocaleString('de-DE')])
    li.appendChild(document.createElement('span')).textContent = text;
  return li;
}

export async function openBoard(): Promise<void> {
  if (state !== 'board')
    boardFrom = state;
  const list = $('ranks'), note = $('o-note');
  list.replaceChildren();
  note.textContent = 'Lädt …';
  $('o-who').textContent = store.name;
  show('board');
  const answer = await sync();
  if (answer === null || typeof answer === 'string') {
    note.textContent = answer === null ? 'Gerade nicht erreichbar. Bist du online?' : 'Der Server hat deine Daten nicht angenommen. Ändere deinen Namen und versuch es noch einmal.';
    return;
  }
  const { top, me } = answer;
  note.textContent = !top.length ? 'Noch leer. Hol dir den ersten Platz.' : me ? '' : 'Spiel eine Runde, dann stehst du hier.';
  list.replaceChildren(...top.map(row));
  if (me && !top.some(r => r.me))
    list.append(row(me));
  list.querySelector('.me')?.scrollIntoView({ block: 'nearest' });
}

export function leaveBoard(): void {
  show(boardFrom);
}
