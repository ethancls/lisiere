import {error, json} from '@sveltejs/kit';
import type {RequestHandler} from './$types';
import {pool} from '#lib/server/postgres/index.ts';
import {listBookCopies} from '#lib/server/postgres/book-copies.ts';

export const GET: RequestHandler = async ({url, locals}) => {
 const value = url.searchParams.get('page') ?? '1';
 const page = Number(value);
 if (!/^\d+$/.test(value) || page < 1 || page > 10000) error(400, 'Page invalide.');
 const result = await listBookCopies(pool, page, locals.user ? Number(locals.user.id) : null).catch(() => {
  console.error('Book list query failed');
  error(503, 'Les livres ne sont pas disponibles pour le moment.');
 });
 return json(result, {headers: {'Cache-Control': 'private, no-store'}});
};
