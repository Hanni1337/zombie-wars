// Licht, Himmel und Nebel der aktuellen Welle, mit weichem Übergang zur nächsten.
import { FADE, SPREAD, TITLE } from '../config/scenery.ts';
import type { Look } from '../config/scenery.ts';
import { lookAt } from '../game/scenery.ts';
import type { Game } from '../game/game.ts';
import { makeMist, makeSky, makeVeil } from './backdrop.ts';
import type { Renderer } from './render.ts';

export interface Scene { look: Look; sky: HTMLCanvasElement; veil: HTMLCanvasElement; mist: HTMLCanvasElement }

const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export class Air {
  scene: Renderer;
  made = new Map<Look, Scene>(); // jeder Himmel wird nur einmal gemalt
  now: Scene;
  before: Scene;
  fire = 0; // Anteil der Häuser, die gerade brennen
  k = 1; // 0: noch ganz der alte Anblick, 1: ganz der neue
  constructor(scene: Renderer) {
    this.scene = scene;
    this.now = this.before = this.make(lookAt(TITLE));
  }
  make(look: Look): Scene {
    let s = this.made.get(look);
    if (!s) {
      s = { look, sky: makeSky(this.scene, look), veil: makeVeil(this.scene, look.haze), mist: makeMist(look.haze) };
      this.made.set(look, s);
    }
    return s;
  }
  // cut: ohne Übergang, zu Beginn einer Runde
  follow(game: Game, dt: number, cut: boolean, title: boolean) {
    const look = lookAt(title ? TITLE : game.wave);
    if (look !== this.now.look) {
      this.before = this.now;
      this.now = this.make(look);
      this.k = 0;
    }
    this.k = cut ? 1 : Math.min(1, this.k + dt / FADE);
    const fire = look.fire ?? 0;
    this.fire = cut ? fire : Math.max(Math.min(this.fire, fire), Math.min(fire, this.fire + dt * SPREAD));
  }
  blend(of: (l: Look) => number): number { return mix(of(this.before.look), of(this.now.look), this.k); }
  // Im Bosskampf wird das Licht rötlicher.
  tint(boss: boolean): string {
    const [r, g, b] = [0, 1, 2].map(i => this.blend(l => l.light[i]!)) as [number, number, number];
    return boss ? `rgb(${Math.min(255, r * 1.02 + 4)},${g * 0.8},${b * 0.84})` : `rgb(${r},${g},${b})`;
  }
  // Zeichnet etwas aus beiden Anblicken übereinander, solange der Übergang läuft.
  both(draw: (s: Scene) => void) {
    const { g } = this.scene;
    if (this.k < 1)
      draw(this.before);
    g.globalAlpha = this.k;
    draw(this.now);
    g.globalAlpha = 1;
  }
}
