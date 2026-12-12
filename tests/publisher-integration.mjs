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
 const column = await client.query(`SELECT is_nullable, character_maximum_length FROM information_schema.columns
  WHERE table_schema = 'bdd_clap' AND table_name = 'ouvrages' AND column_name = 'editeur'`);
 assert.deepEqual(column.rows, [{is_nullable: 'YES', character_maximum_length: 80}]);

 const suffix = randomUUID();
 const auth = await fetch(new URL('/api/auth/sign-up/email', base), {
  method: 'POST', headers: {'Content-Type': 'application/json', Origin: base.origin},
  body: JSON.stringify({name: `Éditeur ${suffix}`, email: `${suffix}@example.test`, password: suffix})
 });
 assert.equal(auth.status, 200);
 const cookie = auth.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');

 const deposit = (data) => fetch(new URL('/api/boxes/1/books', base), {
  method: 'POST', headers: {cookie, 'Content-Type': 'application/json', Origin: base.origin},
  body: JSON.stringify(data)
 });
 const list = async () => (await (await fetch(new URL('/api/boxes/1/books', base), {headers: {cookie}})).json()).books;

 const withPublisher = await deposit({title: `Avec éditeur ${suffix}`, author: 'Camille', publisher: '  Gallimard  ', isbn: '9781234567890', info: '2013', genre: 'Roman'});
 assert.equal(withPublisher.status, 201);
 const withoutPublisher = await deposit({title: `Sans éditeur ${suffix}`, author: 'Camille'});
 assert.equal(withoutPublisher.status, 201);
 const emptyPublisher = await deposit({title: `Éditeur vide ${suffix}`, author: 'Camille', publisher: '   '});
 assert.equal(emptyPublisher.status, 201);

 const rejected = [
  [{title: 'T', author: 'A', publisher: 'x'.repeat(81)}, 'Éditeur : 80 caractères maximum.'],
  [{title: 'T', author: 'A', publisher: 42}, 'Éditeur : valeur invalide.'],
  [{title: 'T', author: 'A', publisher: 'Edi\u0000teur'}, 'Éditeur : valeur invalide.']
 ];
 for (const [data, message] of rejected) {
  const response = await deposit(data);
  assert.equal(response.status, 400);
  assert.equal((await response.json()).message, message);
 }

 const books = await list();
 const stored = Object.fromEntries(books.map(book => [book.title, book]));
 assert.equal(stored[`Avec éditeur ${suffix}`].publisher, 'Gallimard');
 assert.equal(stored[`Sans éditeur ${suffix}`].publisher, null);
 assert.equal(stored[`Éditeur vide ${suffix}`].publisher, null);

 await client.query(`INSERT INTO bdd_clap.ouvrages (titre, auteur) VALUES ($1, 'Ancien') RETURNING id_ouvrage`, [`Ancien livre ${suffix}`])
  .then(async ({rows: [work]}) => {
   const {rows: [copy]} = await client.query('INSERT INTO bdd_clap.exemplaires (id_ouvrage) VALUES ($1) RETURNING id_exemplaire', [work.id_ouvrage]);
   await client.query('INSERT INTO bdd_clap.livre_position (id_exemplaire, id_boite) VALUES ($1, 1)', [copy.id_exemplaire]);
  });
 const legacy = (await list()).find(book => book.title === `Ancien livre ${suffix}`);
 assert.ok(legacy);
 assert.equal(legacy.publisher, null);

 await client.query(`DELETE FROM bdd_clap.mouvements WHERE id_exemplaire IN (
  SELECT id_exemplaire FROM bdd_clap.exemplaires e JOIN bdd_clap.ouvrages o USING (id_ouvrage) WHERE o.titre LIKE $1)`, [`%${suffix}%`]);
 await client.query(`DELETE FROM bdd_clap.livre_position WHERE id_exemplaire IN (
  SELECT id_exemplaire FROM bdd_clap.exemplaires e JOIN bdd_clap.ouvrages o USING (id_ouvrage) WHERE o.titre LIKE $1)`, [`%${suffix}%`]);
 await client.query(`DELETE FROM bdd_clap.exemplaires WHERE id_ouvrage IN (SELECT id_ouvrage FROM bdd_clap.ouvrages WHERE titre LIKE $1)`, [`%${suffix}%`]);
 await client.query(`DELETE FROM bdd_clap.ouvrages WHERE titre LIKE $1`, [`%${suffix}%`]);
 console.log('publisher integration: ok');
} finally {
 await client.end();
}
