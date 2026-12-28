// Was Spiel und Server einander schicken.

// Das Ergebnis einer Runde
export interface Run {
  score: number;
  wave: number;
  kills: number;
  bosses: number; // besiegte Bosse
  seconds: number;
  who: string; // Figur
}

export interface Message {
  player: string; // geheime Kennung des Geräts. Nur wer sie kennt, kann den Eintrag ändern.
  name: string;
  run?: Run; // fehlt, wenn man nur die Liste ansieht oder den Namen ändert
}

export interface Rank {
  place: number;
  name: string;
  score: number;
  wave: number;
  me: boolean;
}

export interface Board {
  top: Rank[];
  me: Rank | null; // der eigene beste Eintrag, auch wenn er nicht unter den ersten ist
}

export type Refusal = 'name' | 'run' | 'format';
