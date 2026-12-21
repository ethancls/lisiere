import {error, json} from '@sveltejs/kit';
import type {RequestHandler} from './$types';
import {pool} from '#lib/server/postgres/index.ts';
import {listNotifications} from '#lib/server/postgres/favorites.ts';
import {parsePagination} from '#lib/server/api-guards.ts';

export const GET: RequestHandler = async ({url, locals}) => {
 if (!locals.user) error(401, 'Connexion requise.');
 const {page, pageSize} = parsePagination(url);
 const result = await listNotifications(pool, Number(locals.user.id), page, pageSize).catch(() => {
  console.error('Notifications query failed');
  error(503, 'Les notifications ne sont pas disponibles pour le moment.');
 });
 return json(result, {headers: {'Cache-Control': 'private, no-store'}});
};
