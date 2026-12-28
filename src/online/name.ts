// Regeln für Namen. Die Seite prüft beim Eintippen, der Server noch einmal, denn der Seite darf er nicht glauben.
import { BLOCKED, ONLINE } from '../config/online.ts';

// Einheitliche Schreibweise: Sonderformen von Buchstaben angleichen, doppelte Leerzeichen weg.
export const tidy = (raw: string): string => raw.normalize('NFKC').replace(/\s+/g, ' ').trim();

const LOOKS: Record<string, string> = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', ß: 'ss' };

function rude(name: string): boolean {
  const words = name.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[013457ß]/g, c => LOOKS[c]!).split(/[^\p{L}\p{N}]+/u);
  const all = words.join('');
  return BLOCKED.anywhere.some(w => all.includes(w)) || BLOCKED.start.some(w => all.startsWith(w) || words.some(x => x.startsWith(w)));
}

// Sagt, was an einem Namen nicht stimmt. Leer heißt: in Ordnung.
export function nameProblem(name: string): string {
  const n = [...name].length;
  if (n < ONLINE.nameMin)
    return `Mindestens ${ONLINE.nameMin} Zeichen`;
  if (n > ONLINE.nameMax)
    return `Höchstens ${ONLINE.nameMax} Zeichen`;
  if (!/^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u.test(name))
    return 'Nur Buchstaben, Ziffern, Leerzeichen, Punkt und Strich';
  return rude(name) ? 'Dieser Name geht leider nicht' : '';
}
