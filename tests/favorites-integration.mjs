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
 const signUp = async label => {
  const suffix = randomUUID();
  const res = await fetch(new URL('/api/auth/sign-up/email', base), {
   method: 'POST', headers: {'Content-Type': 'application/json', Origin: base.origin},
   body: JSON.stringify({name: `${label} ${suffix.slice(0, 8)}`, email: `${suffix}@example.test`, password: suffix})
  });
  assert.equal(res.status, 200);
  const {user} = await res.json();
  const cookie = res.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');
  return {id: Number(user.id), cookie};
 };
 const watcher = await signUp('Abonnee');
 const depositor = await signUp('Déposant');
 const bystander = await signUp('Passant');

 const api = async (path, {method = 'GET', body, as, origin = base.origin} = {}) => {
  const headers = {};
  if (as) headers.cookie = as.cookie;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET') headers.Origin = origin;
  const res = await fetch(new URL(path, base), {headers, method, body: body === undefined ? undefined : JSON.stringify(body)});
  return {status: res.status, data: res.status === 204 ? null : await res.json().catch(() => null)};
 };

 const suffix = randomUUID().slice(0, 8);
 const department = 500000 + Math.floor(Math.random() * 400000);
 await client.query("INSERT INTO bdd_clap.departement VALUES ($1,'Fav','9')", [department]);
 await client.query("INSERT INTO bdd_clap.communes VALUES ($1,'Favoris-ville','90001','90001',$2)", [department, department]);
 const boxes = (await client.query(`
  INSERT INTO bdd_clap.boites (ref_source, adresse, id_commune, geom)
  SELECT label, 'Rue des Favoris', $1, public.ST_Transform(public.ST_SetSRID(public.ST_MakePoint(lon, 45.76), 4326), 2154)
  FROM (VALUES ('Fav A ' || $2::text, 4.83), ('Fav B ' || $2::text, 4.84)) AS x(label, lon) RETURNING id_boite`, [department, suffix])).rows.map(row => row.id_boite);
 const [boxA, boxB] = boxes;
 const titleT = `Le livre ${suffix}`;
 const deposit = async (who, boxId, book) => {
  const res = await api(`/api/boxes/${boxId}/books`, {method: 'POST', as: who, body: {title: book.title, author: book.author ?? 'Auteur Test'}});
  assert.equal(res.status, 201, JSON.stringify(res.data));
  return res.data.book.id;
 };
 const notifications = async (who, query = '') => (await api('/api/notifications' + query, {as: who})).data;

 // Visiteur : aucune lecture ni écriture de favoris ou de notifications.
 for (const [path, method, body] of [
  ['/api/favoris?type=boite', 'GET'], ['/api/favoris/boite/' + boxA, 'GET'], ['/api/favoris/boite/' + boxA, 'DELETE'],
  ['/api/favoris', 'POST', {type: 'boite', id: boxA}], ['/api/notifications', 'GET'], ['/api/notifications/read', 'POST', {all: true}]
 ]) {
  const res = await api(path, {method, body, origin: base.origin});
  assert.equal(res.status, 401, `${method} ${path}`);
 }

 // Validation des paramètres.
 assert.equal((await api('/api/favoris?type=autre', {as: watcher})).status, 400);
 assert.equal((await api('/api/favoris', {as: watcher})).status, 400);
 assert.equal((await api('/api/favoris?type=boite&page=0', {as: watcher})).status, 400);
 assert.equal((await api('/api/favoris?type=boite&page=abc', {as: watcher})).status, 400);
 assert.equal((await api('/api/favoris?type=boite&pageSize=51', {as: watcher})).status, 400);
 assert.equal((await api('/api/notifications?pageSize=0', {as: watcher})).status, 400);
 assert.equal((await api('/api/favoris/autre/1', {as: watcher})).status, 400);
 assert.equal((await api('/api/favoris/boite/abc', {as: watcher})).status, 400);
 assert.equal((await api('/api/favoris', {method: 'POST', as: watcher, body: {type: 'boite', id: 'x'}})).status, 400);
 assert.equal((await api('/api/favoris', {method: 'POST', as: watcher, body: {type: 'boite', id: 0}})).status, 400);
 assert.equal((await api('/api/favoris', {method: 'POST', as: watcher, body: {type: 'boite', id: 2147483648}})).status, 400);
 assert.equal((await api('/api/favoris', {method: 'POST', as: watcher, body: {type: 'carte', id: boxA}})).status, 400);
 assert.equal((await api('/api/favoris', {method: 'POST', as: watcher, body: ['boite']})).status, 400);
 assert.equal((await api('/api/favoris', {method: 'POST', as: watcher, body: {type: 'boite', id: boxA}, origin: 'https://example.test'})).status, 403);
 assert.equal((await api('/api/favoris', {method: 'POST', as: watcher, body: {type: 'boite', id: 999999}})).status, 404);
 assert.equal((await api('/api/favoris/livre/999999', {as: watcher})).data.favori, false);
 assert.equal((await api('/api/notifications/read', {method: 'POST', as: watcher, body: {all: false}})).status, 400);

 // Favoris de boîte et ajout idempotent.
 assert.equal((await api('/api/favoris', {method: 'POST', as: watcher, body: {type: 'boite', id: boxA}})).status, 200);
 assert.equal((await api('/api/favoris', {method: 'POST', as: watcher, body: {type: 'boite', id: boxA}})).status, 200);
 assert.equal((await api('/api/favoris/boite/' + boxA, {as: watcher})).data.favori, true);
 assert.equal((await api('/api/favoris/boite/' + boxA, {as: bystander})).data.favori, false);
 const boxList = await api('/api/favoris?type=boite&pageSize=1', {as: watcher});
 assert.equal(boxList.data.total, 1);
 assert.equal(boxList.data.hasMore, false);
 assert.equal(boxList.data.items[0].id, boxA);
 assert.equal(boxList.data.items[0].reference, 'Fav A ' + suffix);

 // Livre favori sans être dans une boîte : un exemplaire déposé puis retiré de sa boîte.
 const firstCopy = await deposit(depositor, boxB, {title: titleT});
 await client.query('UPDATE bdd_clap.livre_position SET id_boite = NULL WHERE id_exemplaire = $1', [firstCopy]);
 assert.equal((await api('/api/favoris', {method: 'POST', as: watcher, body: {type: 'livre', id: firstCopy}})).status, 200);
 const bookList = await api('/api/favoris?type=livre', {as: watcher});
 assert.equal(bookList.data.total, 1);
 assert.equal(bookList.data.items[0].title, titleT);
 assert.equal(bookList.data.items[0].boxId, null);
 assert.equal((await api('/api/favoris', {method: 'POST', as: bystander, body: {type: 'livre', id: 999999}})).status, 404);

 // Notification : livre favori déposé dans une autre boîte, sans doublon avec la boîte favorite.
 const afterWatch = await notifications(watcher);
 assert.equal(afterWatch.total, 0);
 await deposit(depositor, boxA, {title: `  ${titleT.toUpperCase()} `, author: 'auteur test'});
 let feed = await notifications(watcher);
 assert.equal(feed.total, 1, 'une seule notification pour la boîte et le livre favoris');
 assert.equal(feed.unread, 1);
 assert.equal(feed.items[0].type, 'livre');
 assert.equal(feed.items[0].boxId, boxA);
 assert.equal(feed.items[0].title, titleT.toUpperCase());
 assert.equal(feed.items[0].author, 'auteur test');
 assert.deepEqual(Object.keys(feed.items[0]).sort(), ['author', 'boxAddress', 'boxId', 'boxReference', 'commune', 'createdAt', 'id', 'postalCode', 'title', 'type', 'unread']);

 // Notification : boîte favorite, livre non favori.
 await deposit(depositor, boxA, {title: 'Autre titre ' + suffix});
 feed = await notifications(watcher);
 assert.equal(feed.total, 2);
 assert.equal(feed.items[0].type, 'boite');
 assert.equal(feed.items[0].title, 'Autre titre ' + suffix);
 assert.equal(feed.items[1].id !== feed.items[0].id, true);

 // Pas de notification pour un déposant sans favori, ni pour le déposant lui-même.
 assert.equal((await notifications(bystander)).total, 0);
 await deposit(watcher, boxA, {title: 'Dépôt propre ' + suffix});
 assert.equal((await notifications(watcher)).total, 2);

 // Pagination et marquage lu.
 const page1 = await notifications(watcher, '?pageSize=1&page=1');
 assert.equal(page1.items.length, 1);
 assert.equal(page1.hasMore, true);
 assert.equal(page1.unread, 2);
 const page2 = await notifications(watcher, '?pageSize=1&page=2');
 assert.equal(page2.hasMore, false);
 assert.equal((await api('/api/notifications/read', {method: 'POST', as: watcher, body: {all: true}})).data.unread, 0);
 assert.equal((await notifications(watcher)).unread, 0);

 // Échec de dépôt (boîte 2 force une erreur) : aucune notification.
 assert.equal((await api('/api/favoris', {method: 'POST', as: watcher, body: {type: 'boite', id: 2}})).status, 200);
 assert.equal((await api(`/api/boxes/2/books`, {method: 'POST', as: depositor, body: {title: 'Échec ' + suffix, author: 'Auteur'}})).status, 503);
 assert.equal((await notifications(watcher)).total, 2);

 // Retrait : plus de notification après retrait des favoris.
 assert.equal((await api('/api/favoris/boite/' + boxA, {method: 'DELETE', as: watcher})).data.favori, false);
 assert.equal((await api('/api/favoris/livre/' + firstCopy, {method: 'DELETE', as: watcher})).status, 200);
 await deposit(depositor, boxA, {title: 'Après retrait ' + suffix});
 assert.equal((await notifications(watcher)).total, 2);
 assert.equal((await api('/api/favoris?type=boite', {as: watcher})).data.total, 1);
 assert.equal((await api('/api/favoris?type=livre', {as: watcher})).data.total, 0);

 // Les listes de livres exposent l'état favori à l'utilisateur connecté seulement.
 const shelf = await api(`/api/boxes/${boxA}/books`, {as: watcher});
 assert.ok(shelf.data.books.every(book => book.favorite === false));

 console.log('OK : visiteur refusé, validation, favoris boîte et livre, notification sans doublon, pagination, lu, rollback sans notification, retrait.');
} finally {
 await client.end();
}
