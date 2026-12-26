/** Interne Auflösung in Pixeln. Das Canvas wird per CSS hochskaliert (Pixel Art). */
export const WIDTH = 180;
export const HEIGHT = 320;

/** Fester Simulationsschritt in Sekunden, unabhängig von der Bildrate. */
export const STEP = 1 / 60;

export const PLAYER = {
  y: HEIGHT - 36,
  halfWidth: 6,
  /** Höchstgeschwindigkeit in Pixeln pro Sekunde */
  speed: 420,
} as const;
