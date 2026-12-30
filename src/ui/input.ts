// Bedienung: Knöpfe, Finger, Maus und Tastatur.
import { $, $$, game, render, sound, stage, state } from './app.ts';
import { setAuto } from './auto.ts';
import { leaveBoard, openBoard } from './board.ts';
import { setupFullscreen, toggleFullscreen } from './fullscreen.ts';
import { scale } from './layout.ts';
import { changeName, leaveName, saveName, withName } from './name.ts';
import { openPick, leavePick } from './pick.ts';
import { begin, pause, resume, titleScreen } from './screens.ts';
import { leaveBase, openBase } from './shelter.ts';
import { leaveShop } from './shop.ts';
import { persist, store } from './storage.ts';

// Finger: schiebt die Figur relativ, ohne Sprung beim Auftippen. Maus: Figur folgt dem Zeiger.
let grip: number | null = null, gripX = 0;
const inside = (e: Event, query: string) => (e.target as Element).closest(query);
const aim = (e: PointerEvent) => { game.target = (e.clientX - stage.getBoundingClientRect().left) / scale - render.ox; };
stage.addEventListener('pointerdown', e => {
  if (state !== 'play' || inside(e, 'button'))
    return;
  grip = e.pointerId;
  gripX = e.clientX;
  if (e.pointerType === 'mouse')
    aim(e);
  e.preventDefault();
  try {
    stage.setPointerCapture(e.pointerId);
  }
  catch { /* egal */ }
});
stage.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') {
    if (state === 'play')
      aim(e);
  }
  else if (e.pointerId === grip) {
    if (state === 'play')
      game.drag((e.clientX - gripX) / scale);
    gripX = e.clientX;
  }
});
for (const n of ['pointerup', 'pointercancel'] as const)
  stage.addEventListener(n, e => {
    if (e.pointerId === grip) {
      grip = null;
      if (e.pointerType !== 'mouse')
        game.release();
    }
  });
stage.addEventListener('contextmenu', e => e.preventDefault());
stage.addEventListener('touchmove', e => {
  if (!inside(e, '.wares, .cards, #b-detail, #heroes, #ranks'))
    e.preventDefault();
}, { passive: false });

export const keys = new Set<string>(); // gerade gedrückte Pfeiltasten
addEventListener('keydown', e => {
  // Beim Tippen des Namens ist ein M ein M und kein Tonschalter.
  if (inside(e, 'input'))
    return;
  if (e.key === 'Escape' || e.key === 'p') {
    if (state === 'play')
      pause();
    else if (state === 'pause')
      resume();
    return;
  }
  if (e.key === 'm')
    return setMute(!store.muted);
  if (e.key === 'f' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey)
    return void toggleFullscreen();
  if (e.key === ' ' && state === 'play') {
    e.preventDefault();
    game.useSpecial();
    return;
  }
  if (/^(Arrow(Left|Right)|a|d)$/.test(e.key)) {
    keys.add(e.key);
    if (state === 'play')
      e.preventDefault();
  }
});
addEventListener('keyup', e => keys.delete(e.key));

export function setMute(on: boolean): void {
  store.muted = on;
  persist();
  sound.mute(on);
  for (const b of $$('[data-mute]')) {
    b.textContent = on ? 'Ton ist aus' : 'Ton ist an';
    b.setAttribute('aria-pressed', String(!on));
  }
}

// ---- Knöpfe ----
$('special').onclick = () => { game.useSpecial(); };
$('auto').onclick = () => setAuto(!store.auto);
for (const id of ['go', 'again', 'restart'])
  $(id).onclick = () => withName(openPick);
$('resume').onclick = () => resume();
$('stop').onclick = () => pause();
$('p-go').onclick = () => begin();
$('p-back').onclick = leavePick;
$('leave').onclick = leaveShop;
for (const b of $$('[data-base]'))
  b.onclick = openBase;
$('back').onclick = leaveBase;
$('b-go').onclick = () => withName(openPick);
for (const b of $$('[data-board]'))
  b.onclick = () => withName(openBoard);
$('o-back').onclick = leaveBoard;
$('o-name').onclick = () => changeName(openBoard);
$('n-form').onsubmit = e => { e.preventDefault(); saveName(); };
$('n-back').onclick = leaveName;
$('home').onclick = () => { titleScreen(); sound.setMood('title'); };
for (const b of $$('[data-mute]'))
  b.onclick = () => { sound.start(); setMute(!store.muted); };
// Wer das Vollbild mitten in der Runde verlässt, bekommt eine Pause statt eines springenden Bildes.
setupFullscreen($$('[data-full]'), on => {
  if (!on)
    pause();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (state === 'play')
      pause();
    else
      sound.sleep();
  }
  else if (state !== 'pause')
    sound.wake();
});
addEventListener('blur', () => {
  if (state === 'play' && !document.hasFocus() && matchMedia('(pointer: coarse)').matches)
    pause();
});
