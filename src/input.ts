import { WIDTH } from './config';

/** Merkt sich, wohin der Finger (oder die Maus) die Figur horizontal zieht. */
export class Input {
  targetX = WIDTH / 2;
  private activePointer: number | null = null;

  constructor(private readonly canvas: HTMLCanvasElement) {
    canvas.addEventListener('pointerdown', (e) => {
      if (this.activePointer !== null) return;
      this.activePointer = e.pointerId;
      canvas.setPointerCapture(e.pointerId);
      this.follow(e);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.activePointer) this.follow(e);
    });
    const release = (e: PointerEvent) => {
      if (e.pointerId === this.activePointer) this.activePointer = null;
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
  }

  private follow(e: PointerEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    this.targetX = ((e.clientX - rect.left) / rect.width) * WIDTH;
  }
}
