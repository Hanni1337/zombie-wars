import { HEIGHT, STEP, WIDTH } from './config';
import { Game } from './game';
import { Input } from './input';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
const ctx = canvas?.getContext('2d');
if (!canvas || !ctx) throw new Error('Canvas wird nicht unterstützt.');

canvas.width = WIDTH;
canvas.height = HEIGHT;
ctx.imageSmoothingEnabled = false;

const game = new Game(new Input(canvas));
let last = performance.now();
let accumulator = 0;

function frame(now: number): void {
  // Nach einem Tabwechsel höchstens 0,1 s nachholen
  accumulator += Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  while (accumulator >= STEP) {
    game.update(STEP);
    accumulator -= STEP;
  }
  game.draw(ctx!);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
