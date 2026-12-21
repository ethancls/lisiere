import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import pg from 'pg';
import {postgresConfig} from '../scripts/pg-config.ts';

const base = new URL(process.env.ORIGIN);
const database = new URL(process.env.POSTGRES_URL);
assert.equal(base.hostname, '127.0.0.1');
assert.equal(database.hostname, '127.0.0.1');
assert.ok(database.pathname.startsWith('/clap_books_test'));

const client = new pg.Client(postgresConfig(process.env));
await client.connect();
const listUrl = page => new URL('/api/books' + (page === undefined ? '' : '?page=' + encodeURIComponent(page)), base);
const read = async (page, options) => fetch(listUrl(page), options);
const query = (params, options) => fetch(new URL('/api/books?' + new URLSearchParams(params), base), options);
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
 assert.deepEqual(Object.keys(pair[0]).sort(), ['author', 'boxAddress', 'boxId', 'boxReference', 'commune', 'favorite', 'genre', 'id', 'isbn', 'mine', 'postalCode', 'publisher', 'reference', 'title']);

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

 const special = await client.query(
  `INSERT INTO bdd_clap.ouvrages (titre, auteur, genre) VALUES ($1, 'Zoé 100%_x', 'Poésie'), ($2, 'Autre', 'Roman') RETURNING id_ouvrage, titre`,
  [`Pct ${suffix} 50% off`, `Pct ${suffix} 50X off`]);
 const specialCopies = [];
 for (const row of special.rows) {
  const copy = await client.query('INSERT INTO bdd_clap.exemplaires (id_ouvrage) VALUES ($1) RETURNING id_exemplaire', [row.id_ouvrage]);
  await client.query('INSERT INTO bdd_clap.livre_position (id_exemplaire, id_boite) VALUES ($1, $2)', [copy.rows[0].id_exemplaire, boxes[1]]);
  specialCopies.push(copy.rows[0].id_exemplaire);
 }
 const titles = async params => (await (await query(params)).json()).items.map(item => item.title);
 assert.deepEqual(await titles({q: `Pct ${suffix} 50%`}), [`Pct ${suffix} 50% off`], '% est littéral');
 assert.deepEqual(await titles({q: `Pct ${suffix} 50_`}), [], '_ est littéral');
 assert.deepEqual(await titles({q: '100%_x'}), [`Pct ${suffix} 50% off`], 'recherche par auteur');
 assert.deepEqual(await titles({q: `pct ${suffix}`, genre: 'Poésie'}), [`Pct ${suffix} 50% off`], 'recherche et genre combinés');
 assert.deepEqual(await titles({q: `pct ${suffix}`, tri: 'recents'}), [`Pct ${suffix} 50X off`, `Pct ${suffix} 50% off`], 'les plus récents d’abord');
 assert.deepEqual(await titles({q: `pct ${suffix}`, tri: 'auteur'}), [`Pct ${suffix} 50X off`, `Pct ${suffix} 50% off`], 'tri par auteur');
 const geo = (await client.query('SELECT b.id_commune, c.id_dept FROM bdd_clap.boites b JOIN bdd_clap.communes c USING (id_commune) WHERE b.id_boite = $1', [boxes[1]])).rows[0];
 const byCommune = await (await query({commune: geo.id_commune})).json();
 assert.ok(byCommune.items.length >= 2 && byCommune.total >= 2);
 const communeName = (await client.query('SELECT nom_officiel FROM bdd_clap.communes WHERE id_commune = $1', [geo.id_commune])).rows[0].nom_officiel;
 assert.ok(byCommune.items.every(item => item.commune === communeName), 'seules les boîtes de la commune');
 const total = (await (await query({commune: geo.id_commune, q: `pct ${suffix}`, departement: geo.id_dept})).json());
 assert.equal(total.total, 2, 'commune et département combinés, total cohérent');
 assert.equal((await (await query({departement: 2147483647})).json()).total, 0);
 for (const bad of [{genre: 'Inconnu'}, {tri: 'prix'}, {commune: 'x'}, {departement: '0'}, {commune: '1;2'}, {q: 'a'.repeat(101)}, {depots: '2'}]) {
  assert.equal((await query(bad)).status, 400, JSON.stringify(bad) + ' doit être refusé');
 }
 for (const flag of [{depots: '1'}, {favoris: '1'}]) assert.equal((await query(flag)).status, 400, 'filtre de compte refusé sans session');
 assert.equal((await query({depots: '0', favoris: ''})).status, 200);

 const email = `lisi45-${suffix}@example.test`;
 const signUp = await fetch(new URL('/api/auth/sign-up/email', base), {method: 'POST', headers: {'Content-Type': 'application/json', Origin: base.origin}, body: JSON.stringify({name: `LISI45 ${suffix}`, email, password: suffix})});
 assert.equal(signUp.status, 200);
 const cookie = signUp.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');
 const userId = Number((await signUp.json()).user.id);
 await client.query(`INSERT INTO bdd_clap.mouvements (id_exemplaire, id_boite, id_uti, type) VALUES ($1, $2, $3, 'Depot')`, [specialCopies[0], boxes[1], userId]);
 const mine = await (await query({depots: '1'}, {headers: {cookie}})).json();
 assert.deepEqual(mine.items.map(item => item.title), [`Pct ${suffix} 50% off`]);
 assert.equal(mine.items[0].mine, true);
 assert.equal(mine.total, 1);
 const all = await (await query({q: `pct ${suffix}`}, {headers: {cookie}})).json();
 assert.deepEqual(all.items.map(item => item.mine).sort(), [false, true]);
 assert.equal((await (await query({favoris: '1'}, {headers: {cookie}})).json()).total, 0);
 assert.equal((await (await query({q: `pct ${suffix}`})).json()).items.every(item => item.mine === false), true, 'mine est faux pour un visiteur');
 await client.query('DELETE FROM bdd_clap.mouvements WHERE id_uti = $1', [userId]);
 await client.query('DELETE FROM bdd_clap.livre_position WHERE id_exemplaire = ANY($1)', [specialCopies]);
 await client.query('DELETE FROM bdd_clap.exemplaires WHERE id_exemplaire = ANY($1)', [specialCopies]);
 await client.query('DELETE FROM bdd_clap.ouvrages WHERE titre LIKE $1', [`Pct ${suffix}%`]);

 console.log('books catalog integration: OK');
} finally {
 await client.query("DELETE FROM bdd_clap.mouvements WHERE id_exemplaire IN (SELECT id_exemplaire FROM bdd_clap.exemplaires e JOIN bdd_clap.ouvrages o USING (id_ouvrage) WHERE o.titre LIKE 'Pct %')");
 await client.query("DELETE FROM bdd_clap.livre_position WHERE id_exemplaire IN (SELECT id_exemplaire FROM bdd_clap.exemplaires e JOIN bdd_clap.ouvrages o USING (id_ouvrage) WHERE o.titre LIKE 'Pct %')");
 await client.query("DELETE FROM bdd_clap.exemplaires WHERE id_ouvrage IN (SELECT id_ouvrage FROM bdd_clap.ouvrages WHERE titre LIKE 'Pct %')");
 await client.query("DELETE FROM bdd_clap.ouvrages WHERE titre LIKE 'Pct %'");
 await client.query('DELETE FROM bdd_clap.livre_position WHERE id_exemplaire IN (SELECT id_exemplaire FROM bdd_clap.exemplaires WHERE id_ouvrage IN (SELECT id_ouvrage FROM bdd_clap.ouvrages WHERE titre LIKE $1 OR titre LIKE $2))', ['Le jardin %', 'Livre lot %']);
 await client.query('DELETE FROM bdd_clap.exemplaires WHERE id_ouvrage IN (SELECT id_ouvrage FROM bdd_clap.ouvrages WHERE titre LIKE $1 OR titre LIKE $2)', ['Le jardin %', 'Livre lot %']);
 await client.query('DELETE FROM bdd_clap.ouvrages WHERE titre LIKE $1 OR titre LIKE $2', ['Le jardin %', 'Livre lot %']);
 await client.end();
}
