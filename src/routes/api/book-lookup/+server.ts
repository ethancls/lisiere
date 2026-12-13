import {error, json} from '@sveltejs/kit';
import type {RequestHandler} from './$types';
import {BookLookupUnavailable, createBookLookup} from '#lib/server/book-lookup/index.ts';
import {openLibraryProvider} from '#lib/server/book-lookup/open-library.ts';
import {bnfAuthorFallback} from '#lib/server/book-lookup/bnf.ts';
import {bookLookupSource, maxTitleQueryLength, minTitleQueryLength, normalizeIsbn} from '#lib/types/book-lookup.ts';

const lookup = createBookLookup(openLibraryProvider(), {authorFallback: bnfAuthorFallback()});
const headers = {'Cache-Control': 'private, no-store'};

export const GET: RequestHandler = async ({url, locals}) => {
 if (!locals.user) error(401, 'Connexion requise.');
 const isbn = url.searchParams.get('isbn');
 const title = url.searchParams.get('title');
 if ((isbn === null) === (title === null)) error(400, 'Indiquez un ISBN ou un titre.');
 try {
  if (isbn !== null) {
   const normalized = normalizeIsbn(isbn);
   if (!normalized) error(400, 'ISBN invalide : 10 ou 13 chiffres attendus.');
   return json({source: bookLookupSource, retrievedOn: new Date().toISOString().slice(0, 10), book: await lookup.byIsbn(normalized)}, {headers});
  }
  const query = title!.trim().replace(/\s+/g, ' ');
  const length = [...query].length;
  if (length < minTitleQueryLength || length > maxTitleQueryLength) {
   error(400, `Le titre doit compter entre ${minTitleQueryLength} et ${maxTitleQueryLength} caractères.`);
  }
  return json({source: bookLookupSource, suggestions: await lookup.searchTitle(query)}, {headers});
 } catch (failure) {
  if (failure instanceof BookLookupUnavailable) {
   console.warn('Book lookup unavailable:', failure.message);
   error(503, 'La recherche de livres est indisponible. Saisissez les informations à la main.');
  }
  throw failure;
 }
};
