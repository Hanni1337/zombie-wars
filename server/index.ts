// Der Server bei Cloudflare. Das Spiel selbst liefert Cloudflare direkt aus dist/ aus,
// hier kommt nur an, was keine Datei ist: die Bestenliste unter /api/scores.
//   GET  zeigt die Liste
//   POST nimmt { player, name, run? } an und antwortet mit der neuen Liste
import type { D1Database } from '@cloudflare/workers-types';
import { isFair, isRun } from '../src/online/fair.ts';
import { nameProblem, tidy } from '../src/online/name.ts';
import type { Message, Refusal } from '../src/online/types.ts';
import { board, prepare, record } from './scores.ts';

export interface Env {
  SCORES: D1Database;
  FRIENDS: string; // fremde Adressen, unter denen das Spiel auch liegt, mit Leerzeichen getrennt
}

const LIMIT = 2000; // Zeichen, eine Nachricht braucht rund 250

let ready: Promise<unknown> | undefined;

function parse(text: string): Message | Refusal {
  if (text.length > LIMIT)
    return 'format';
  let m: Message;
  try {
    m = JSON.parse(text);
  }
  catch {
    return 'format';
  }
  if (typeof m?.name !== 'string' || typeof m.player !== 'string' || !/^[0-9a-f]{32}$/.test(m.player))
    return 'format';
  const name = tidy(m.name);
  if (nameProblem(name))
    return 'name';
  if (m.run !== undefined && !(isRun(m.run) && isFair(m.run)))
    return 'run';
  return { player: m.player, name, run: m.run };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (new URL(request.url).pathname !== '/api/scores')
      return new Response('Nicht gefunden', { status: 404 });

    // Browser lassen Seiten nur mit fremden Servern reden, wenn der Server zustimmt.
    const headers = new Headers({ 'cache-control': 'no-store', vary: 'origin' });
    const origin = request.headers.get('origin') ?? '';
    if (env.FRIENDS.split(' ').includes(origin)) {
      headers.set('access-control-allow-origin', origin);
      headers.set('access-control-allow-headers', 'content-type');
      headers.set('access-control-max-age', '86400');
    }
    if (request.method === 'OPTIONS')
      return new Response(null, { status: 204, headers });
    if (request.method !== 'GET' && request.method !== 'POST')
      return new Response(null, { status: 405, headers });

    try {
      // Nur einmal pro Serverstart. Geht es schief, versucht es der nächste Aufruf neu.
      await (ready ??= prepare(env.SCORES).catch(e => { ready = undefined; throw e; }));
      if (request.method === 'GET')
        return Response.json(await board(env.SCORES), { headers });
      const message = parse(await request.text());
      if (typeof message === 'string')
        return Response.json({ refused: message }, { status: 422, headers });
      await record(env.SCORES, message, Date.now());
      return Response.json(await board(env.SCORES, message.player), { headers });
    }
    catch (e) {
      // Auch hier die Header mitschicken, sonst meldet der Browser fälschlich ein CORS-Problem.
      console.error(e);
      return Response.json({ error: 'Datenbank nicht erreichbar' }, { status: 503, headers });
    }
  },
};
