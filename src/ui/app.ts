// Was sich alle Menüs teilen: die Seite, das laufende Spiel und welcher Bildschirm offen ist.
import type { Game } from '../game/game.ts';
import { buildSprites } from '../render/sprites.js';
import { Renderer } from '../render/render.ts';
import { Sound } from '../audio.js';

export const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
export const $$ = <T extends HTMLElement = HTMLElement>(query: string): NodeListOf<T> => document.querySelectorAll<T>(query);

export const stage = $('stage'), view = $<HTMLCanvasElement>('view');
export const spr = buildSprites(), render = new Renderer(view, spr), sound = new Sound();

// Jeder Bildschirm ist ein <section> in index.html mit derselben id. 'play' ist das Spiel selbst.
const SHEETS = ['title', 'pause', 'over', 'shop', 'level', 'pick', 'base', 'name', 'board'] as const;
export type Screen = 'play' | (typeof SHEETS)[number];

// Andere Dateien lesen diese beiden direkt, ändern können sie sie nur über show() und setGame().
export let state: Screen = 'title';
export let game: Game;
export const setGame = (next: Game): void => { game = next; };

export function show(next: Screen): void {
  state = next;
  stage.dataset.state = next;
  for (const id of SHEETS)
    $(id).hidden = id !== next;
  $('hud').hidden = ['title', 'base', 'pick', 'name', 'board'].includes(next);
  view.style.cursor = next === 'play' ? 'none' : 'default';
}

// Wer beim Öffnen eines Menüs noch auf den Schirm tippt, soll nichts aus Versehen auswählen.
let openedAt = 0;
export const opened = (): void => { openedAt = performance.now(); };
export const tooSoon = (): boolean => performance.now() - openedAt < 450;

export const buzz = (p: number | number[]): void => {
  try {
    navigator.vibrate?.(p);
  }
  catch { /* egal */ }
};
