import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import pg from 'pg';
import {postgresConfig} from '../scripts/pg-config.ts';

const base = new URL(process.env.ORIGIN);
const database = new URL(process.env.POSTGRES_URL);
assert.equal(base.hostname, '127.0.0.1');
assert.equal(database.hostname, '127.0.0.1');
assert.equal(database.pathname, '/clap_books_test');

const client = new pg.Client(postgresConfig(process.env));
await client.connect();
const listUrl = page => new URL('/api/books' + (page === undefined ? '' : '?page=' + encodeURIComponent(page)), base);
const read = async (page, options) => fetch(listUrl(page), options);
const countRows = async () => (await client.query('SELECT count(*)::int AS n FROM bdd_clap.livre_position WHERE id_boite IS NOT NULL')).rows[0].n;

try {
 assert.equal(await countRows(), 0, 'la base de test doit être vide avant le scénario');

 const empty = await read();
 assert.equal(empty.status, 200);
 assert.equal(empty.headers.get('cache-control'), 'private, no-store');
 assert.deepEqual(await empty.json(), {items: [], total: 0, page: 1, pageSize: 50, hasMore: false});

 const boxes = (await client.query('SELECT id_boite FROM bdd_clap.boites ORDER BY id_boite LIMIT 2')).rows.map(row => row.id_boite);
 assert.equal(boxes.length, 2);
 const suffix = randomUUID().slice(0, 8);
 const work = await client.query(
  `INSERT INTO bdd_clap.ouvrages (titre, auteur, genre, editeur) VALUES ($1, 'Camille', 'Roman', 'Éditions Test') RETURNING id_ouvrage`,
  [`Le jardin ${suffix}`]);
 const copies = [];
 for (const boxId of boxes) {
  const copy = await client.query('INSERT INTO bdd_clap.exemplaires (id_ouvrage) VALUES ($1) RETURNING id_exemplaire', [work.rows[0].id_ouvrage]);
  await client.query('INSERT INTO bdd_clap.livre_position (id_exemplaire, id_boite) VALUES ($1, $2)', [copy.rows[0].id_exemplaire, boxId]);
  copies.push(copy.rows[0].id_exemplaire);
 }
 const bulkWork = await client.query(
  `INSERT INTO bdd_clap.ouvrages (titre, auteur) SELECT 'Livre lot ' || g, 'Auteur ' || g FROM generate_series(1, 120) g RETURNING id_ouvrage`);
 const bulkCopies = (await client.query(
  `INSERT INTO bdd_clap.exemplaires (id_ouvrage) SELECT id_ouvrage FROM unnest($1::int[]) id_ouvrage RETURNING id_exemplaire`,
  [bulkWork.rows.map(row => row.id_ouvrage)])).rows.map(row => row.id_exemplaire);
 await client.query(
  `INSERT INTO bdd_clap.livre_position (id_exemplaire, id_boite) SELECT id_exemplaire, $1 FROM unnest($2::int[]) id_exemplaire`,
  [boxes[0], bulkCopies]);

 const first = await (await read(1)).json();
 assert.equal(first.total, 2 + 120);
 assert.equal(first.items.length, 50);
 assert.equal(first.hasMore, true);
 const pair = first.items.filter(item => item.title === `Le jardin ${suffix}`);
 assert.equal(pair.length, 2, 'un livre dans deux boîtes doit donner deux lignes');
 assert.deepEqual(pair.map(item => item.boxId).sort((a, b) => a - b), [...boxes].sort((a, b) => a - b));
 assert.equal(pair[0].author, 'Camille');
 assert.equal(pair[0].genre, 'Roman');
 assert.equal(pair[0].publisher, 'Éditions Test');
 assert.ok(pair[0].commune && pair[0].postalCode, 'la commune et le code postal de la boîte sont fournis');
 assert.deepEqual(Object.keys(pair[0]).sort(), ['author', 'boxAddress', 'boxId', 'boxReference', 'commune', 'genre', 'id', 'postalCode', 'publisher', 'title']);

 const second = await (await read(2)).json();
 const third = await (await read(3)).json();
 assert.equal(second.items.length, 50);
 assert.equal(third.items.length, 22);
 assert.equal(third.hasMore, false);
 const ids = [...first.items, ...second.items, ...third.items].map(item => `${item.id}-${item.boxId}`);
 assert.equal(new Set(ids).size, 122, 'les pages ne doivent ni se répéter ni manquer de lignes');
 assert.deepEqual(third.items, (await (await read(3)).json()).items, 'la pagination est stable');
 const beyond = await (await read(4)).json();
 assert.deepEqual(beyond.items, []);
 assert.equal(beyond.total, 122);

 for (const invalid of ['0', '-1', 'abc', '1.5', '1e2', '', '10001', '2147483648']) {
  const response = await read(invalid);
  assert.equal(response.status, 400, `page=${invalid} doit être refusé`);
 }
 const badSession = await read(1, {headers: {cookie: 'lisiere_session=invalide'}});
 assert.equal(badSession.status, 200, 'la lecture reste publique avec un cookie invalide');

 const visitor = await read(1, {headers: {}});
 assert.equal(visitor.status, 200, 'un visiteur sans session peut lire');
 assert.equal((await visitor.json()).total, 122);

 const write = await read(1, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: '{}'});
 assert.notEqual(write.status, 201);
 assert.ok([401, 404, 405].includes(write.status) || write.status >= 400, `écriture refusée (${write.status})`);

 console.log('books catalog integration: OK');
} finally {
 await client.query('DELETE FROM bdd_clap.livre_position WHERE id_exemplaire IN (SELECT id_exemplaire FROM bdd_clap.exemplaires WHERE id_ouvrage IN (SELECT id_ouvrage FROM bdd_clap.ouvrages WHERE titre LIKE $1 OR titre LIKE $2))', ['Le jardin %', 'Livre lot %']);
 await client.query('DELETE FROM bdd_clap.exemplaires WHERE id_ouvrage IN (SELECT id_ouvrage FROM bdd_clap.ouvrages WHERE titre LIKE $1 OR titre LIKE $2)', ['Le jardin %', 'Livre lot %']);
 await client.query('DELETE FROM bdd_clap.ouvrages WHERE titre LIKE $1 OR titre LIKE $2', ['Le jardin %', 'Livre lot %']);
 await client.end();
}
