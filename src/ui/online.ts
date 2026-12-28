// Verbindung zur Bestenliste. Ohne Netz geht nichts verloren: Das beste Ergebnis wartet auf dem Gerät.
import { FEATURES } from '../config/features.ts';
import type { Board, Message, Refusal, Run } from '../online/types.ts';
import { persist, store } from './storage.ts';
import { trialWave } from './trial.ts';

// Bei Cloudflare liegt der Server neben dem Spiel. Von woanders aus braucht der Build seine Adresse.
const SERVER = String(import.meta.env.VITE_SCORES_URL || '.').replace(/\/$/, '') + '/api/scores';
const PATIENCE = 8000; // ms

function player(): string {
  // crypto.randomUUID gibt es beim Testen im WLAN nicht, weil die Adresse dort kein https hat.
  store.player ||= Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  return store.player;
}

// Schickt Name und wartendes Ergebnis, zurück kommt die Liste. null: kein Netz oder Server nicht da.
export async function sync(): Promise<Board | Refusal | null> {
  const run = store.pending, message: Message = { player: player(), name: store.name };
  if (run && !trialWave)
    message.run = run;
  persist();
  try {
    // Als reiner Text, dann spart sich der Browser bei fremden Adressen die Vorab-Anfrage.
    const answer = await fetch(SERVER, { method: 'POST', body: JSON.stringify(message), signal: AbortSignal.timeout(PATIENCE) });
    if (!answer.ok && answer.status !== 422)
      return null;
    const result = await answer.json() as Board | { refused: Refusal };
    // Ein abgelehnter Name heißt nicht, dass auch das Ergebnis weg soll.
    if (!('refused' in result) || result.refused === 'run') {
      // Inzwischen kann schon das nächste Ergebnis warten.
      if (store.pending === run)
        store.pending = null;
      persist();
    }
    return 'refused' in result ? result.refused : result;
  }
  catch {
    return null;
  }
}

// Nach einer Runde: abschicken und den Platz melden.
let round = 0;
export async function deliver(run: Run, tell: (text: string) => void): Promise<void> {
  if (trialWave || !FEATURES.online)
    return tell('');
  if (!store.pending || run.score > store.pending.score)
    store.pending = run;
  persist();
  tell('');
  const mine = ++round, answer = await sync();
  // Wer schon wieder spielt, soll nicht den Platz der vorigen Runde sehen.
  if (mine !== round)
    return;
  if (answer === null)
    tell('Bestenliste nicht erreichbar, dein Ergebnis wird nachgereicht');
  else if (typeof answer === 'string')
    tell('Die Bestenliste hat das Ergebnis nicht angenommen');
  else if (answer.me)
    tell(`Dein Platz in der Bestenliste: ${answer.me.place.toLocaleString('de-DE')}`);
}

// Beim Start nachreichen, was beim letzten Mal liegen geblieben ist.
export function catchUp(): void {
  if (store.name && store.pending)
    void sync();
}
