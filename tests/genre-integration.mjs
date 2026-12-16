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
try {
 const suffix = randomUUID();
 const auth = await fetch(new URL('/api/auth/sign-up/email', base), {
  method: 'POST', headers: {'Content-Type': 'application/json', Origin: base.origin},
  body: JSON.stringify({name: `Genre ${suffix}`, email: `${suffix}@example.test`, password: suffix})
 });
 assert.equal(auth.status, 200);
 const cookie = auth.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');

 const deposit = data => fetch(new URL('/api/boxes/1/books', base), {
  method: 'POST', headers: {cookie, 'Content-Type': 'application/json', Origin: base.origin},
  body: JSON.stringify({title: `Genre ${suffix} ${data.genre ?? 'vide'}`, author: 'Camille', ...data})
 });
 const list = async () => (await (await fetch(new URL('/api/boxes/1/books', base), {headers: {cookie}})).json()).books;

 for (const genre of ['Roman', 'Bande dessinée', 'Autre']) {
  const response = await deposit({genre});
  assert.equal(response.status, 201, genre);
  assert.equal((await response.json()).book.genre, genre);
 }
 const empty = await deposit({genre: ''});
 assert.equal(empty.status, 201);
 assert.equal((await empty.json()).book.genre, null);
 const absent = await deposit({});
 assert.equal(absent.status, 201);

 for (const genre of ['Polar', 'roman', 'Science fiction', 'Autre genre']) {
  const response = await deposit({genre});
  assert.equal(response.status, 400, genre);
  assert.equal((await response.json()).message, 'Genre : choisissez une valeur proposée dans la liste.');
 }

 const legacyTitle = `Ancien ${suffix}`;
 const {rows: [work]} = await client.query(`INSERT INTO bdd_clap.ouvrages (titre, auteur, genre) VALUES ($1, 'Ancien', 'Polar') RETURNING id_ouvrage`, [legacyTitle]);
 const {rows: [copy]} = await client.query('INSERT INTO bdd_clap.exemplaires (id_ouvrage) VALUES ($1) RETURNING id_exemplaire', [work.id_ouvrage]);
 await client.query('INSERT INTO bdd_clap.livre_position (id_exemplaire, id_boite) VALUES ($1, 1)', [copy.id_exemplaire]);
 const legacy = (await list()).find(book => book.title === legacyTitle);
 assert.ok(legacy);
 assert.equal(legacy.genre, 'Polar');

 const titles = `Genre ${suffix}%`;
 await client.query(`DELETE FROM bdd_clap.mouvements WHERE id_exemplaire IN (
  SELECT id_exemplaire FROM bdd_clap.exemplaires e JOIN bdd_clap.ouvrages o USING (id_ouvrage) WHERE o.titre LIKE $1 OR o.titre = $2)`, [titles, legacyTitle]);
 await client.query(`DELETE FROM bdd_clap.livre_position WHERE id_exemplaire IN (
  SELECT id_exemplaire FROM bdd_clap.exemplaires e JOIN bdd_clap.ouvrages o USING (id_ouvrage) WHERE o.titre LIKE $1 OR o.titre = $2)`, [titles, legacyTitle]);
 await client.query(`DELETE FROM bdd_clap.exemplaires WHERE id_ouvrage IN (SELECT id_ouvrage FROM bdd_clap.ouvrages WHERE titre LIKE $1 OR titre = $2)`, [titles, legacyTitle]);
 await client.query(`DELETE FROM bdd_clap.ouvrages WHERE titre LIKE $1 OR titre = $2`, [titles, legacyTitle]);
 console.log('genre integration: ok');
} finally {
 await client.end();
}
