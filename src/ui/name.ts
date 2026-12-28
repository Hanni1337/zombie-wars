// Name eingeben: einmal vor der ersten Runde, später über die Bestenliste änderbar.
import { ONLINE } from '../config/online.ts';
import { nameProblem, tidy } from '../online/name.ts';
import type { Screen } from './app.ts';
import { $, show, state } from './app.ts';
import { persist, store } from './storage.ts';

export let nameFrom: Screen = 'title'; // von hier kam man zur Eingabe
let next = (): void => {};

export function changeName(then: () => void): void {
  nameFrom = state;
  next = then;
  const input = $<HTMLInputElement>('n-input');
  input.maxLength = ONLINE.nameMax;
  input.value = store.name;
  $('n-problem').textContent = '';
  show('name');
  input.focus({ preventScroll: true });
}

// Wer noch keinen Namen hat, gibt erst einen ein, dann geht es weiter wie gewollt.
export function withName(then: () => void): void {
  if (store.name)
    then();
  else
    changeName(then);
}

export function saveName(): void {
  const input = $<HTMLInputElement>('n-input'), name = tidy(input.value), problem = nameProblem(name);
  $('n-problem').textContent = problem;
  if (problem) {
    input.focus({ preventScroll: true });
    return;
  }
  store.name = name;
  persist();
  leaveName();
  next();
}

export function leaveName(): void {
  $('n-input').blur(); // Tastatur zu
  show(nameFrom);
}
