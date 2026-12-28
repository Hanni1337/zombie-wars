// Der Server mit einer echten SQLite-Datenbank im Speicher, D1 versteht dieselbe Sprache.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { ONLINE } from '../src/config/online.ts';
import type { Board, Run } from '../src/online/types.ts';
import server from '../server/index.ts';
import { board, prepare, record } from '../server/scores.ts';

// So viel von D1, wie der Server benutzt
function database(): any {
  const db = new DatabaseSync(':memory:');
  const statement = (sql: string, args: any[] = []) => ({
    bind: (...next: any[]) => statement(sql, next),
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    first: async () => db.prepare(sql).get(...args) ?? null,
    run: () => db.prepare(sql).run(...args),
  });
  return { prepare: statement, batch: async (list: { run(): unknown }[]) => list.map(s => s.run()) };
}

const id = (n: number): string => n.toString(16).padStart(32, '0');
const run = (score: number): Run => ({ score, wave: 3, kills: 300, bosses: 0, seconds: 60, who: 'guard' });

const env = { SCORES: database(), FRIENDS: 'https://hanni1337.github.io' };
const call = (method: string, body?: unknown, origin = '') => server.fetch(new Request('https://spiel.test/api/scores', {
  method, headers: { origin }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
}) as any, env);

test('Nur das beste Ergebnis zählt, ein neuer Name gilt sofort', async () => {
  const db = database();
  await prepare(db);
  await prepare(db); // darf beliebig oft laufen
  await record(db, { player: id(1), name: 'Max', run: run(5000) }, 1);
  await record(db, { player: id(1), name: 'Max', run: run(4000) }, 2);
  assert.deepEqual((await board(db)).top, [{ place: 1, name: 'Max', score: 5000, wave: 3, me: false }]);
  await record(db, { player: id(1), name: 'Moritz', run: run(6000) }, 3);
  await record(db, { player: id(1), name: 'Mia' }, 4);
  assert.deepEqual((await board(db, id(1))).me, { place: 1, name: 'Mia', score: 6000, wave: 3, me: true });
});

test('Zwei Spieler dürfen gleich heißen, bei Gleichstand steht der erste vorn', async () => {
  const db = database();
  await prepare(db);
  await record(db, { player: id(2), name: 'Max', run: run(5000) }, 1);
  await record(db, { player: id(1), name: 'Max', run: run(5000) }, 2);
  assert.deepEqual((await board(db, id(1))).top.map(r => r.me), [false, true]);
});

test('Wer nicht unter den Ersten ist, erfährt trotzdem seinen Platz', async () => {
  const db = database();
  await prepare(db);
  for (let i = 1; i <= ONLINE.top + 5; i++)
    await record(db, { player: id(i), name: 'Spieler', run: run(10000 - i * 10) }, i);
  const { top, me } = await board(db, id(ONLINE.top + 5));
  assert.equal(top.length, ONLINE.top);
  assert.equal(me?.place, ONLINE.top + 5);
});

test('Der Server nimmt Ergebnisse an und verrät keine Kennung', async () => {
  const answer = await call('POST', { player: id(7), name: '  Zoë ', run: run(5000) });
  assert.equal(answer.status, 200);
  assert.deepEqual((await answer.json() as Board).me, { place: 1, name: 'Zoë', score: 5000, wave: 3, me: true });
  const list = await (await call('GET')).text();
  assert.ok(list.includes('Zoë') && !list.includes(id(7)));
});

test('Der Server lehnt Unsinn ab', async () => {
  const good = { player: id(8), name: 'Max', run: run(5000) };
  for (const [body, refused] of [
    ['kein JSON', 'format'], ['null', 'format'], [{ ...good, player: 'x' }, 'format'], [{ ...good, name: 5 }, 'format'],
    [{ ...good, extra: 'x'.repeat(3000) }, 'format'], [{ ...good, name: 'Hitler' }, 'name'],
    [{ ...good, run: run(1e9) }, 'run'], [{ ...good, run: null }, 'run'],
  ] as const) {
    const answer = await call('POST', body);
    assert.equal(answer.status, 422);
    assert.deepEqual(await answer.json(), { refused }, JSON.stringify(body).slice(0, 80));
  }
  assert.equal((await call('DELETE')).status, 405);
  assert.equal((await (await call('GET')).json() as Board).top.length, 1);
});

test('Nur eigene Adressen dürfen von außen zugreifen', async () => {
  const allowed = async (origin: string) => (await call('OPTIONS', undefined, origin)).headers.get('access-control-allow-origin');
  assert.equal(await allowed('https://hanni1337.github.io'), 'https://hanni1337.github.io');
  assert.equal(await allowed('https://boese.example'), null);
});
