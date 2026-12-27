// Abläufe: Titel, Start einer Runde, Pause und Scheitern.
import { ROAD_L, ROAD_R } from '../config/world.ts';
import { FEATURES } from '../config/features.ts';
import type { Screen } from './app.ts';
import { Game } from '../game/game.ts';
import { $, game, render, setGame, show, sound, state } from './app.ts';
import { boardFrom } from './board.ts';
import { resetHud } from './hud.ts';
import { openLevel } from './levelup.ts';
import { nameFrom } from './name.ts';
import { deliver } from './online.ts';
import { pickFrom } from './pick.ts';
import { baseFrom, canImprove } from './shelter.ts';
import { persist, settle, store } from './storage.ts';
import { trialPerks, trialWave } from './trial.ts';

export function begin(save?: Parameters<Game['load']>[0]): void {
  sound.start();
  settle();
  setGame(new Game(render.H, trialWave ? trialPerks : store.perks, store.who));
  if (save)
    game.load(save);
  else if (trialWave)
    game.skipTo(trialWave);
  resetHud();
  $('toast').className = '';
  sound.setMood('off');
  sound.setMood('play');
  store.played = true;
  persist();
  show('play');
}

export function pause(): void {
  if (state === 'play') {
    show('pause');
    sound.sleep();
  }
}

export function resume(): void {
  if (game.choice) {
    sound.start();
    sound.wake();
    openLevel();
    return;
  }
  sound.start();
  sound.wake();
  sound.setMood(game.boss ? 'boss' : 'play');
  show('play');
}

// Steht das Bild hinter dem offenen Menü still?
export function frozen(): boolean {
  // Menüs können übereinander liegen. Entscheidend ist, was ganz unten liegt.
  const from: Partial<Record<Screen, Screen>> = { name: nameFrom, board: boardFrom, pick: pickFrom, base: baseFrom };
  let s: Screen = state;
  while (from[s])
    s = from[s]!;
  return s === 'pause' || s === 'shop' || s === 'level' || (s === 'over' && s !== state);
}

// Dann führt der große Knopf nach dem Scheitern in den Unterschlupf, sonst gleich in die nächste Runde.
export function drawOver(): void {
  const up = FEATURES.shelter && canImprove();
  $('r-base').hidden = !up;
  $('r-base2').hidden = up;
  $('again').classList.toggle('main', !up);
  $('r-have').textContent = `Du hast jetzt ${store.green.toLocaleString('de-DE')}`;
}

export function finish(): void {
  sound.setMood('off');
  sound.over();
  const record = game.score > store.best;
  store.best = Math.max(store.best, game.score);
  store.bestWave = Math.max(store.bestWave, game.wave);
  settle();
  $('r-score').textContent = game.score.toLocaleString('de-DE');
  $('r-wave').textContent = String(game.wave);
  $('r-kills').textContent = String(game.kills);
  $('r-boss').textContent = String(game.bossCount - (game.boss ? 1 : 0));
  $('r-green').textContent = '+' + game.kept;
  $('r-lost').textContent = game.green > game.kept ? `, ${game.green - game.kept} verloren` : '';
  drawOver();
  if (FEATURES.course)
    $('r-best').dataset.way = `${Math.floor(game.meters)} m weit, ${game.smashed} Hindernisse zerlegt, ${game.flights} ${game.flights === 1 ? 'Flucht' : 'Fluchten'} geschafft`;
  void deliver({ score: game.score, wave: game.wave, kills: game.kills, bosses: game.bossCount - (game.boss ? 1 : 0), seconds: Math.round(game.time), who: game.character.id }, text => { $('r-rank').textContent = text; });
  $('r-best').textContent = record ? 'Neuer Rekord' : 'Dein Rekord: ' + store.best.toLocaleString('de-DE');
  setTimeout(() => {
    if (state === 'play') {
      show('over');
      $(FEATURES.shelter && canImprove() ? 'r-base' : 'again').focus({ preventScroll: true });
    }
  }, 1300);
}

export function titleScreen(): void {
  setGame(new Game(render.H, {}, store.who));
  $('t-best').textContent = store.best ? `Rekord ${store.best.toLocaleString('de-DE')}, Welle ${store.bestWave}` : 'Schieb die Figur mit dem Finger. Schieß dir den Weg frei und weich aus.';
  $('t-green').textContent = store.green.toLocaleString('de-DE');
  show('title');
}

// Hinter dem Titel schlurft eine Horde aus dem Nebel, geschossen wird noch nicht.
export function idle(dt: number): void {
  if (game.enemies.length < 13) {
    const y = game.horizon + (game.enemies.length < 12 && game.time < 0.1 ? Math.random() * (game.py - game.horizon) * 0.62 : 0);
    game.enemies.push({ kind: 'walker', x: ROAD_L + 8 + Math.random() * (ROAD_R - ROAD_L - 16), y, hp: 1, max: 1, speed: 8 + Math.random() * 5, half: 6, tall: 19, look: Math.floor(Math.random() * 4), phase: Math.random() * 4, flash: 0, push: 0, shove: 0, past: false });
  }
  else
    game.time += dt;
  for (const e of game.enemies) {
    e.y += e.speed * dt;
    e.phase += dt * 2.4;
  }
  game.enemies = game.enemies.filter(e => e.y < game.py - 36);
}
