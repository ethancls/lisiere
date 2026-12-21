import {error} from '@sveltejs/kit';
import type {RequestHandler} from './$types';
import {coverClient, coverResponse} from '#lib/server/book-lookup/covers.ts';
import {normalizeIsbn} from '#lib/types/book-lookup.ts';

export const GET: RequestHandler = async ({params}) => {
 const isbn = normalizeIsbn(params.isbn);
 if (!isbn) error(400, 'ISBN invalide : 10 ou 13 chiffres attendus.');
 return coverResponse(await coverClient.byIsbn(isbn));
};
