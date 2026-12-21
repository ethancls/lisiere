import {error, json} from '@sveltejs/kit';
import type {RequestHandler} from './$types';
import {pool} from '#lib/server/postgres/index.ts';
import {listBookCopies} from '#lib/server/postgres/book-copies.ts';
import {parseId} from '#lib/server/api-guards.ts';
import {bookSorts, emptyBookCopyFilters, isBookGenre, maxBookSearchLength, type BookCopyFilters, type BookSort} from '#lib/types/books.ts';

function parseFilters(params: URLSearchParams, signedIn: boolean): BookCopyFilters {
 const q = (params.get('q') ?? '').trim(), genre = params.get('genre') ?? '', sort = params.get('tri') ?? 'titre';
 if ([...q].length > maxBookSearchLength || q.includes('\0')) error(400, 'Recherche invalide.');
 if (genre && !isBookGenre(genre)) error(400, 'Genre invalide.');
 if (!(bookSorts as readonly string[]).includes(sort)) error(400, 'Tri invalide.');
 const id = (key: string) => {
  const value = params.get(key);
  if (value === null || value === '') return null;
  const parsed = parseId(value);
  if (parsed === null) error(400, 'Filtre géographique invalide.');
  return parsed;
 };
 const flag = (key: string) => {
  const value = params.get(key);
  if (value === null || value === '' || value === '0') return false;
  if (value !== '1') error(400, 'Filtre invalide.');
  if (!signedIn) error(400, 'Connexion requise pour ce filtre.');
  return true;
 };
 return {...emptyBookCopyFilters, q, genre, sort: sort as BookSort, department: id('departement'), commune: id('commune'), mine: flag('depots'), favorites: flag('favoris')};
}

export const GET: RequestHandler = async ({url, locals}) => {
 const value = url.searchParams.get('page') ?? '1';
 const page = Number(value);
 if (!/^\d+$/.test(value) || page < 1 || page > 10000) error(400, 'Page invalide.');
 const filters = parseFilters(url.searchParams, !!locals.user);
 const result = await listBookCopies(pool, page, locals.user ? Number(locals.user.id) : null, filters).catch(() => {
  console.error('Book list query failed');
  error(503, 'Les livres ne sont pas disponibles pour le moment.');
 });
 return json(result, {headers: {'Cache-Control': 'private, no-store'}});
};
