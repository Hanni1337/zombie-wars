export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

// Ganze Zahl von a bis b, aber nicht except, solange es eine andere gibt
export function roll(rnd: () => number, a: number, b: number, except = NaN): number {
  const all = Array.from({ length: b - a + 1 }, (_, i) => a + i), free = all.filter(n => n !== except);
  return (free.length ? free : all)[Math.floor(rnd() * (free.length || all.length))]!;
}
