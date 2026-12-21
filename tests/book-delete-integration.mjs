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

const suffix = randomUUID();
const prefix = `LISI-43 ${suffix}`;

const signUp = async label => {
 const email = `lisi43-${label.toLowerCase()}-${suffix}@example.test`;
 const res = await fetch(new URL('/api/auth/sign-up/email', base), {
  method: 'POST', headers: {'Content-Type': 'application/json', Origin: base.origin},
  body: JSON.stringify({name: `LISI43 ${label} ${suffix.slice(0, 8)}`, email, password: `pw-${suffix}`})
 });
 assert.equal(res.status, 200, JSON.stringify(await res.clone().json()));
 const {user} = await res.json();
 const cookie = res.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');
 assert.ok(cookie);
 return {id: Number(user.id), cookie};
};

const del = async (id, {as, origin = base.origin} = {}) => {
 const headers = {Origin: origin};
 if (as) headers.cookie = as.cookie;
 const res = await fetch(new URL(`/api/exemplaires/${id}`, base), {method: 'DELETE', headers});
 return {status: res.status, data: await res.json().catch(() => null)};
};

const deposit = async (who, boxId, title) => {
 const res = await fetch(new URL(`/api/boxes/${boxId}/books`, base), {
  method: 'POST', headers: {'Content-Type': 'application/json', Origin: base.origin, cookie: who.cookie},
  body: JSON.stringify({title, author: 'Autrice LISI-43'})
 });
 const data = await res.json();
 assert.equal(res.status, 201, JSON.stringify(data));
 return data.book.id;
};

const boxBooks = async (boxId, as) => {
 const headers = as ? {cookie: as.cookie} : {};
 const res = await fetch(new URL(`/api/boxes/${boxId}/books`, base), {headers});
 assert.equal(res.status, 200);
 return (await res.json()).books;
};

const countsFor = async idExemplaire => (await client.query(`
 SELECT
  (SELECT count(*)::int FROM bdd_clap.exemplaires WHERE id_exemplaire = $1) AS copies,
  (SELECT count(*)::int FROM bdd_clap.livre_position WHERE id_exemplaire = $1) AS positions,
  (SELECT count(*)::int FROM bdd_clap.mouvements WHERE id_exemplaire = $1) AS movements,
  (SELECT count(*)::int FROM bdd_clap.notifications WHERE id_exemplaire = $1) AS notifications`, [idExemplaire])).rows[0];

try {
 const depositor = await signUp('Deposant');
 const other = await signUp('Autre');

 const boxId = (await client.query(`
  INSERT INTO bdd_clap.boites (ref_source, adresse, id_commune, geom)
  SELECT $1, 'Rue LISI-43', id_commune, public.ST_Transform(public.ST_SetSRID(public.ST_MakePoint(2.35, 48.86), 4326), 2154)
  FROM bdd_clap.communes ORDER BY id_commune LIMIT 1 RETURNING id_boite`, [`${prefix} boîte`])).rows[0].id_boite;

 // L'autre compte met la boîte en favori pour recevoir une notification de dépôt.
 const favorite = await fetch(new URL('/api/favoris', base), {
  method: 'POST', headers: {'Content-Type': 'application/json', Origin: base.origin, cookie: other.cookie},
  body: JSON.stringify({type: 'boite', id: boxId})
 });
 assert.equal(favorite.status, 200);

 const idA = await deposit(depositor, boxId, `${prefix} livre A`);
 const {rows: [workA]} = await client.query('SELECT id_ouvrage FROM bdd_clap.exemplaires WHERE id_exemplaire = $1', [idA]);
 assert.ok(workA);

 // mine est calculé en SQL : vrai pour le déposant, faux pour un tiers comme pour un visiteur.
 const mineAs = as => boxBooks(boxId, as).then(books => books.find(book => book.id === idA).mine);
 assert.equal(await mineAs(depositor), true);
 assert.equal(await mineAs(other), false);
 assert.equal(await mineAs(null), false);

 const before = await countsFor(idA);
 assert.deepEqual(before, {copies: 1, positions: 1, movements: 1, notifications: 1});

 // Sans session : 401.
 assert.equal((await del(idA)).status, 401);
 // Origine non fiable : 403.
 assert.equal((await del(idA, {as: depositor, origin: 'https://example.test'})).status, 403);
 // Identifiant invalide : 400.
 for (const bad of ['abc', '0', '-1', '1.5', '2147483648']) {
  assert.equal((await del(bad, {as: depositor})).status, 400, `id=${JSON.stringify(bad)} doit être refusé`);
 }
 // Exemplaire inconnu : 404.
 assert.equal((await del(999999999, {as: depositor})).status, 404);
 // Autre compte : 403, rien n'est supprimé.
 assert.equal((await del(idA, {as: other})).status, 403);
 assert.deepEqual(await countsFor(idA), before);

 // Suppression par le déposant : 200, les cinq tables sont purgées, l'ouvrage orphelin disparaît.
 const success = await del(idA, {as: depositor});
 assert.equal(success.status, 200);
 assert.deepEqual(success.data, {supprime: true});
 assert.deepEqual(await countsFor(idA), {copies: 0, positions: 0, movements: 0, notifications: 0});
 assert.equal((await client.query('SELECT count(*)::int AS n FROM bdd_clap.ouvrages WHERE id_ouvrage = $1', [workA.id_ouvrage])).rows[0].n, 0);
 assert.equal((await client.query('SELECT count(*)::int AS n FROM bdd_clap.notifications WHERE id_uti = $1', [other.id])).rows[0].n, 0);

 // Double suppression : 404.
 assert.equal((await del(idA, {as: depositor})).status, 404);

 // Un ouvrage partagé par deux exemplaires n'est supprimé qu'au dernier exemplaire.
 const sharedWork = (await client.query(`INSERT INTO bdd_clap.ouvrages (titre, auteur) VALUES ($1, 'Autrice LISI-43') RETURNING id_ouvrage`, [`${prefix} ouvrage partagé`])).rows[0].id_ouvrage;
 const sharedCopies = [];
 for (let i = 0; i < 2; i++) {
  const copy = await client.query('INSERT INTO bdd_clap.exemplaires (id_ouvrage) VALUES ($1) RETURNING id_exemplaire', [sharedWork]);
  await client.query('INSERT INTO bdd_clap.livre_position (id_exemplaire, id_boite) VALUES ($1, $2)', [copy.rows[0].id_exemplaire, boxId]);
  await client.query(`INSERT INTO bdd_clap.mouvements (id_exemplaire, id_boite, id_uti, type) VALUES ($1, $2, $3, 'Depot')`, [copy.rows[0].id_exemplaire, boxId, depositor.id]);
  sharedCopies.push(copy.rows[0].id_exemplaire);
 }
 assert.equal((await del(sharedCopies[0], {as: depositor})).status, 200);
 assert.equal((await client.query('SELECT count(*)::int AS n FROM bdd_clap.exemplaires WHERE id_exemplaire = $1', [sharedCopies[0]])).rows[0].n, 0);
 assert.equal((await client.query('SELECT count(*)::int AS n FROM bdd_clap.ouvrages WHERE id_ouvrage = $1', [sharedWork])).rows[0].n, 1);
 assert.equal((await client.query('SELECT count(*)::int AS n FROM bdd_clap.exemplaires WHERE id_exemplaire = $1', [sharedCopies[1]])).rows[0].n, 1);
 assert.equal((await client.query('SELECT count(*)::int AS n FROM bdd_clap.livre_position WHERE id_exemplaire = $1', [sharedCopies[1]])).rows[0].n, 1);
 assert.equal((await client.query('SELECT count(*)::int AS n FROM bdd_clap.mouvements WHERE id_exemplaire = $1', [sharedCopies[1]])).rows[0].n, 1);

 // Rollback forcé : un déclencheur éphémère ne cible que l'ouvrage de ce scénario et fait
 // échouer sa suppression ; la transaction doit être intégralement annulée (503).
 await client.query('DROP TRIGGER IF EXISTS lisi43_block_delete ON bdd_clap.ouvrages');
 await client.query('DROP FUNCTION IF EXISTS bdd_clap.lisi43_block_delete_fn()');
 await client.query(`
  CREATE FUNCTION bdd_clap.lisi43_block_delete_fn() RETURNS trigger AS $$
  BEGIN
   RAISE EXCEPTION 'échec forcé (test rollback)';
  END;
  $$ LANGUAGE plpgsql`);

 const idC = await deposit(depositor, boxId, `${prefix} livre C`);
 const {rows: [workC]} = await client.query('SELECT id_ouvrage FROM bdd_clap.exemplaires WHERE id_exemplaire = $1', [idC]);
 const beforeRollback = await countsFor(idC);
 await client.query(`CREATE TRIGGER lisi43_block_delete BEFORE DELETE ON bdd_clap.ouvrages FOR EACH ROW WHEN (OLD.id_ouvrage = ${workC.id_ouvrage}) EXECUTE FUNCTION bdd_clap.lisi43_block_delete_fn()`);
 assert.equal((await del(idC, {as: depositor})).status, 503);
 assert.deepEqual(await countsFor(idC), beforeRollback, 'l’échec doit tout annuler, exemplaire compris');
 assert.equal((await client.query('SELECT count(*)::int AS n FROM bdd_clap.ouvrages WHERE id_ouvrage = $1', [workC.id_ouvrage])).rows[0].n, 1);
 await client.query('DROP TRIGGER IF EXISTS lisi43_block_delete ON bdd_clap.ouvrages');
 await client.query('DROP FUNCTION IF EXISTS bdd_clap.lisi43_block_delete_fn()');

 console.log('OK : suppression d’un exemplaire par son déposant (401, 403 origine/compte, 400, 404, purge des cinq tables, double suppression, ouvrage partagé conservé, rollback forcé).');
} finally {
 await client.query('DROP TRIGGER IF EXISTS lisi43_block_delete ON bdd_clap.ouvrages').catch(() => {});
 await client.query('DROP FUNCTION IF EXISTS bdd_clap.lisi43_block_delete_fn()').catch(() => {});
 await client.query('DELETE FROM bdd_clap.mouvements WHERE id_exemplaire IN (SELECT id_exemplaire FROM bdd_clap.exemplaires e JOIN bdd_clap.ouvrages o USING (id_ouvrage) WHERE o.titre LIKE $1)', [`${prefix}%`]);
 await client.query('DELETE FROM bdd_clap.livre_position WHERE id_exemplaire IN (SELECT id_exemplaire FROM bdd_clap.exemplaires e JOIN bdd_clap.ouvrages o USING (id_ouvrage) WHERE o.titre LIKE $1)', [`${prefix}%`]);
 await client.query('DELETE FROM bdd_clap.exemplaires WHERE id_ouvrage IN (SELECT id_ouvrage FROM bdd_clap.ouvrages WHERE titre LIKE $1)', [`${prefix}%`]);
 await client.query('DELETE FROM bdd_clap.ouvrages WHERE titre LIKE $1', [`${prefix}%`]);
 await client.query('DELETE FROM bdd_clap.boites WHERE ref_source = $1', [`${prefix} boîte`]);
 await client.query('DELETE FROM bdd_clap.utilisateurs WHERE email LIKE $1', [`lisi43-%-${suffix}@example.test`]);
 await client.end();
}
