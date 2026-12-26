import { HEIGHT, PLAYER, WIDTH } from './config';
import type { Input } from './input';

export class Game {
  private playerX = WIDTH / 2;

  constructor(private readonly input: Input) {}

  update(dt: number): void {
    const min = PLAYER.halfWidth;
    const max = WIDTH - PLAYER.halfWidth;
    const target = Math.min(max, Math.max(min, this.input.targetX));
    const maxStep = PLAYER.speed * dt;
    const delta = target - this.playerX;
    this.playerX += Math.min(maxStep, Math.max(-maxStep, delta));
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#14181c';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Platzhalter: Straße mit Mittelstreifen
    ctx.fillStyle = '#1d2226';
    ctx.fillRect(16, 0, WIDTH - 32, HEIGHT);
    ctx.fillStyle = '#30363a';
    for (let y = 8; y < HEIGHT; y += 32) ctx.fillRect(WIDTH / 2 - 1, y, 2, 14);

    // Platzhalter: Figur mit Waffe
    const x = Math.round(this.playerX);
    ctx.fillStyle = '#8fa39a';
    ctx.fillRect(x - PLAYER.halfWidth, PLAYER.y, PLAYER.halfWidth * 2, 14);
    ctx.fillStyle = '#c9a27e';
    ctx.fillRect(x - 3, PLAYER.y - 6, 6, 6);
    ctx.fillStyle = '#4b5358';
    ctx.fillRect(x + 3, PLAYER.y - 10, 2, 14);
  }
}
