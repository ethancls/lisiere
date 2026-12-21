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
  return {status: res.status, data: await res.json().catch(() => null)};
 };

 const suffix = randomUUID().slice(0, 8);
 const department = 500000 + Math.floor(Math.random() * 400000);
 await client.query("INSERT INTO bdd_clap.departement VALUES ($1,'Fav','9')", [department]);
 await client.query("INSERT INTO bdd_clap.communes VALUES ($1,'Favoris-ville','90001','90001',$2)", [department, department]);
 const [boxA, boxB] = (await client.query(`
  INSERT INTO bdd_clap.boites (ref_source, adresse, id_commune, geom)
  SELECT label, 'Rue des Favoris', $1, public.ST_Transform(public.ST_SetSRID(public.ST_MakePoint(lon, 45.76), 4326), 2154)
  FROM (VALUES ('Fav A ' || $2::text, 4.83), ('Fav B ' || $2::text, 4.84)) AS x(label, lon) RETURNING id_boite`, [department, suffix])).rows.map(row => row.id_boite);

 const workKey = `/works/OL${100000 + Math.floor(Math.random() * 800000)}W`;
 const reference = `ol:${workKey}`;
 const title = `Le livre ${suffix}`;
 const isbn = '9782070360246';
 const deposit = async (who, boxId, book) => {
  const res = await api(`/api/boxes/${boxId}/books`, {method: 'POST', as: who, body: {title: book.title, author: book.author ?? 'Auteur Test', ...book}});
  assert.equal(res.status, 201, JSON.stringify(res.data));
  return res.data.book.id;
 };
 const notifications = async (who, query = '') => (await api('/api/notifications' + query, {as: who})).data;
 const favoriteBook = (who, body) => api('/api/favoris', {method: 'POST', as: who, body: {type: 'livre', ...body}});

 // Visiteur : aucune lecture ni écriture de favoris ou de notifications.
 for (const [path, method, body] of [
  ['/api/favoris?type=boite', 'GET'], ['/api/favoris?type=livre', 'GET'], ['/api/favoris/boite/' + boxA, 'GET'],
  [`/api/favoris/livre/${encodeURIComponent(reference)}`, 'DELETE'],
  ['/api/favoris', 'POST', {type: 'boite', id: boxA}], ['/api/favoris', 'POST', {type: 'livre', reference, title}],
  ['/api/notifications', 'GET'], ['/api/notifications/read', 'POST', {all: true}]
 ]) {
  const res = await api(path, {method, body, origin: base.origin});
  assert.equal(res.status, 401, `${method} ${path}`);
 }

 // Validation des paramètres.
 assert.equal((await api('/api/favoris?type=autre', {as: watcher})).status, 400);
 assert.equal((await api('/api/favoris', {as: watcher})).status, 400);
 assert.equal((await api('/api/favoris?type=boite&page=0', {as: watcher})).status, 400);
 assert.equal((await api('/api/favoris?type=livre&pageSize=51', {as: watcher})).status, 400);
 assert.equal((await api('/api/notifications?pageSize=0', {as: watcher})).status, 400);
 assert.equal((await api('/api/favoris/autre/1', {as: watcher})).status, 400);
 assert.equal((await api('/api/favoris/boite/abc', {as: watcher})).status, 400);
 assert.equal((await api(`/api/favoris/livre/${encodeURIComponent('isbn:12')}`, {as: watcher})).status, 400);
 assert.equal((await api('/api/favoris', {method: 'POST', as: watcher, body: {type: 'boite', id: 'x'}})).status, 400);
 assert.equal((await api('/api/favoris', {method: 'POST', as: watcher, body: {type: 'boite', id: 0}})).status, 400);
 assert.equal((await api('/api/favoris', {method: 'POST', as: watcher, body: {type: 'carte', id: boxA}})).status, 400);
 assert.equal((await api('/api/favoris', {method: 'POST', as: watcher, body: ['boite']})).status, 400);
 assert.equal((await api('/api/favoris', {method: 'POST', as: watcher, body: {type: 'boite', id: boxA}, origin: 'https://example.test'})).status, 403);
 assert.equal((await api('/api/favoris', {method: 'POST', as: watcher, body: {type: 'boite', id: 999999}})).status, 404);
 assert.equal((await favoriteBook(watcher, {reference: 'ol:/works/OL1', title})).status, 400);
 assert.equal((await favoriteBook(watcher, {reference: 'titre libre', title})).status, 400);
 assert.equal((await favoriteBook(watcher, {reference: reference, title: ' '})).status, 400);
 assert.equal((await favoriteBook(watcher, {reference, title: 'x'.repeat(151)})).status, 400);
 assert.equal((await favoriteBook(watcher, {reference, title, author: 'x'.repeat(151)})).status, 400);
 assert.equal((await favoriteBook(watcher, {reference, title, author: 12})).status, 400);
 assert.equal((await api('/api/book-lookup?title=ab', {as: watcher})).status, 400);
 assert.equal((await api('/api/notifications/read', {method: 'POST', as: watcher, body: {all: false}})).status, 400);

 // Favori de boîte, idempotent.
 assert.equal((await api('/api/favoris', {method: 'POST', as: watcher, body: {type: 'boite', id: boxA}})).status, 200);
 assert.equal((await api('/api/favoris', {method: 'POST', as: watcher, body: {type: 'boite', id: boxA}})).status, 200);
 assert.equal((await api('/api/favoris/boite/' + boxA, {as: watcher})).data.favori, true);
 assert.equal((await api('/api/favoris/boite/' + boxA, {as: bystander})).data.favori, false);
 const boxList = await api('/api/favoris?type=boite&pageSize=1', {as: watcher});
 assert.equal(boxList.data.total, 1);
 assert.equal(boxList.data.items[0].id, boxA);
 assert.equal(boxList.data.items[0].reference, 'Fav A ' + suffix);
 assert.equal(boxList.data.items[0].bookCount, 0);

 // Livre favori ajouté sans être dans une boîte (référence de recherche, sans exemplaire).
 assert.equal((await favoriteBook(watcher, {reference, title, author: 'Auteur Test'})).status, 200);
 assert.equal((await favoriteBook(watcher, {reference, title, author: 'Auteur Test'})).status, 200);
 assert.equal((await api(`/api/favoris/livre/${encodeURIComponent(reference)}`, {as: watcher})).data.favori, true);
 const bookList = await api('/api/favoris?type=livre', {as: watcher});
 assert.equal(bookList.data.total, 1);
 assert.equal(bookList.data.items[0].reference, reference);
 assert.equal(bookList.data.items[0].title, title);
 assert.equal(bookList.data.items[0].boxId, null);
 assert.equal(bookList.data.items[0].boxCount, 0);
 assert.equal((await notifications(watcher)).total, 0);

 // Dépôt ultérieur d'un exemplaire du même livre (même référence) dans une boîte favorite : une seule notification.
 await deposit(depositor, boxA, {title: title.toUpperCase(), author: 'auteur test', workKey});
 let feed = await notifications(watcher);
 assert.equal(feed.total, 1, 'une seule notification pour la boîte et le livre favoris');
 assert.equal(feed.unread, 1);
 assert.equal(feed.items[0].type, 'livre');
 assert.equal(feed.items[0].boxId, boxA);
 assert.equal(feed.items[0].title, title.toUpperCase());
 assert.deepEqual(Object.keys(feed.items[0]).sort(), ['author', 'boxAddress', 'boxId', 'boxReference', 'commune', 'createdAt', 'id', 'postalCode', 'title', 'type', 'unread']);
 const bookAfterDeposit = await api('/api/favoris?type=livre', {as: watcher});
 assert.equal(bookAfterDeposit.data.items[0].boxId, boxA);
 assert.equal(bookAfterDeposit.data.items[0].boxCount, 1);
 assert.equal(bookAfterDeposit.data.items[0].boxReference, 'Fav A ' + suffix);

 // Référence ISBN : un dépôt portant cet ISBN notifie le livre favori ; un ISBN sans favori ne notifie pas.
 assert.equal((await favoriteBook(watcher, {reference: `isbn:${isbn}`, title: 'Le Petit Prince', author: null})).status, 200);
 await deposit(depositor, boxB, {title: 'Autre édition ' + suffix, author: 'Auteur', isbn});
 feed = await notifications(watcher);
 assert.equal(feed.total, 2);
 assert.equal(feed.items[0].type, 'livre');
 assert.equal(feed.items[0].boxId, boxB);
 await deposit(depositor, boxB, {title: 'Sans favori ' + suffix, author: 'Auteur', isbn: '9781234567897'});
 assert.equal((await notifications(watcher)).total, 2);

 // Boîte favorite seule : notification pour une boîte sans livre favori.
 await deposit(depositor, boxA, {title: 'Autre titre ' + suffix});
 feed = await notifications(watcher);
 assert.equal(feed.total, 3);
 assert.equal(feed.items[0].type, 'boite');
 assert.equal(feed.items[0].title, 'Autre titre ' + suffix);

 // Pas de notification pour un passant sans favori, ni pour le déposant lui-même.
 assert.equal((await notifications(bystander)).total, 0);
 await deposit(watcher, boxA, {title: 'Dépôt propre ' + suffix});
 assert.equal((await notifications(watcher)).total, 3);

 // Pagination et marquage lu.
 const page1 = await notifications(watcher, '?pageSize=1&page=1');
 assert.equal(page1.items.length, 1);
 assert.equal(page1.hasMore, true);
 assert.equal(page1.unread, 3);
 assert.equal((await notifications(watcher, '?pageSize=1&page=3')).hasMore, false);

 // Marquage par identifiants : 1 à 100 identifiants valides, uniquement ceux de l'utilisateur.
 const readIds = (who, ids) => api('/api/notifications/read', {method: 'POST', as: who, body: {ids}});
 const owned = (await notifications(watcher)).items.map(item => item.id);
 for (const ids of [[], 'x', [0], [-1], [1.5], ['a'], [null], Array.from({length: 101}, (_, index) => index + 1)]) {
  assert.equal((await readIds(watcher, ids)).status, 400, JSON.stringify(ids).slice(0, 40));
 }
 assert.equal((await api('/api/notifications/read', {method: 'POST', as: watcher, body: {all: true, ids: owned}})).status, 400);
 assert.equal((await readIds(bystander, owned)).data.unread, 0);
 assert.equal((await notifications(watcher)).unread, 3, 'les identifiants d\'un autre utilisateur ne marquent rien');
 assert.equal((await readIds(watcher, [owned[0], owned[0]])).data.unread, 2);
 assert.equal((await notifications(watcher)).items[0].unread, false);
 assert.equal((await readIds(watcher, owned.slice(1))).data.unread, 0);
 assert.equal((await readIds(watcher, owned)).data.unread, 0);
 assert.equal((await api('/api/notifications/read', {method: 'POST', as: watcher, body: {all: true}})).data.unread, 0);
 assert.equal((await notifications(watcher)).unread, 0);

 // Échec de dépôt (boîte 2 force une erreur) : aucune notification.
 assert.equal((await api('/api/favoris', {method: 'POST', as: watcher, body: {type: 'boite', id: 2}})).status, 200);
 assert.equal((await api('/api/boxes/2/books', {method: 'POST', as: depositor, body: {title: 'Échec ' + suffix, author: 'Auteur', workKey}})).status, 503);
 assert.equal((await notifications(watcher)).total, 3);

 // Liste de livres : l'état favori suit la référence de l'ouvrage, pour l'utilisateur connecté seulement.
 const shelf = await api(`/api/boxes/${boxA}/books`, {as: watcher});
 assert.ok(shelf.data.books.some(book => book.reference === reference && book.favorite === true));
 assert.ok(shelf.data.books.every(book => book.reference === null || typeof book.favorite === 'boolean'));
 const anonymousShelf = await api(`/api/boxes/${boxA}/books`);
 assert.ok(anonymousShelf.data.books.every(book => book.favorite === false));

 // Retrait : plus de notification après retrait des favoris.
 assert.equal((await api('/api/favoris/boite/' + boxA, {method: 'DELETE', as: watcher})).data.favori, false);
 assert.equal((await api(`/api/favoris/livre/${encodeURIComponent(reference)}`, {method: 'DELETE', as: watcher})).data.favori, false);
 await deposit(depositor, boxA, {title: title, author: 'Auteur Test', workKey});
 assert.equal((await notifications(watcher)).total, 3);
 assert.equal((await api('/api/favoris/boite/2', {method: 'DELETE', as: watcher})).data.favori, false);
 assert.equal((await api('/api/favoris?type=boite', {as: watcher})).data.total, 0);
 assert.equal((await api('/api/favoris?type=livre', {as: watcher})).data.total, 1);
 assert.equal((await api('/api/favoris?type=livre&pageSize=1&page=2', {as: watcher})).data.items.length, 0);

 console.log('OK : visiteur refusé, validation, favoris boîte et livre sans boîte, notification par référence sans doublon, ISBN, pagination, lu, rollback sans notification, retrait.');
} finally {
 await client.end();
}
