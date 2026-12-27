// Die Bestenliste in der Datenbank. Jeder Spieler steht darin einmal, mit seinem besten Ergebnis.
import type { D1Database } from '@cloudflare/workers-types';
import { ONLINE } from '../src/config/online.ts';
import type { Board, Message, Rank } from '../src/online/types.ts';

// Der Server legt die Tabelle beim ersten Aufruf selbst an, dafür braucht es keinen Handgriff bei Cloudflare.
// Der Index hält die Liste sortiert, sonst müsste jeder Aufruf alle Spieler lesen.
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS players (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    score INTEGER NOT NULL,
    wave INTEGER NOT NULL,
    kills INTEGER NOT NULL,
    bosses INTEGER NOT NULL,
    seconds INTEGER NOT NULL,
    who TEXT NOT NULL,
    at INTEGER NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS players_by_score ON players (score DESC, at)',
];
export const prepare = (db: D1Database): Promise<unknown> => db.batch(SCHEMA.map(sql => db.prepare(sql)));

// Name und Ergebnis ablegen. Ein schlechteres Ergebnis ändert nichts, ein neuer Name gilt sofort.
export async function record(db: D1Database, { player, name, run }: Message, now: number): Promise<void> {
  const steps = [db.prepare('UPDATE players SET name = ?2 WHERE id = ?1 AND name <> ?2').bind(player, name)];
  if (run)
    steps.push(db.prepare(`INSERT INTO players (id, name, score, wave, kills, bosses, seconds, who, at)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
      ON CONFLICT (id) DO UPDATE SET score = excluded.score, wave = excluded.wave, kills = excluded.kills,
        bosses = excluded.bosses, seconds = excluded.seconds, who = excluded.who, at = excluded.at
      WHERE excluded.score > players.score`)
      .bind(player, name, run.score, run.wave, run.kills, run.bosses, Math.round(run.seconds), run.who, now));
  await db.batch(steps);
}

type Row = { id: string; name: string; score: number; wave: number; at: number };

// Bei gleicher Punktzahl steht vorn, wer sie zuerst hatte.
export async function board(db: D1Database, player = ''): Promise<Board> {
  const { results } = await db.prepare('SELECT id, name, score, wave, at FROM players ORDER BY score DESC, at LIMIT ?1').bind(ONLINE.top).all<Row>();
  // Die Kennung bleibt auf dem Server: Wer sie kennt, könnte den Eintrag ändern.
  const rank = ({ id, name, score, wave }: Row, place: number): Rank => ({ place, name, score, wave, me: id === player });
  const top = results.map((row, i) => rank(row, i + 1));
  let me = top.find(r => r.me) ?? null;
  if (!me && player) {
    const row = await db.prepare('SELECT id, name, score, wave, at FROM players WHERE id = ?1').bind(player).first<Row>();
    if (row) {
      const ahead = await db.prepare('SELECT COUNT(*) AS n FROM players WHERE score > ?1 OR (score = ?1 AND at < ?2)').bind(row.score, row.at).first<{ n: number }>();
      me = rank(row, ahead!.n + 1);
    }
  }
  return { top, me };
}
