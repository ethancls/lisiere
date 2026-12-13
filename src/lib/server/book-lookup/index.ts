import type {BookCandidate} from '../../types/book-lookup.ts';

export interface BookLookupProvider {
 byIsbn(isbn: string): Promise<BookCandidate | null>;
 searchTitle(query: string): Promise<BookCandidate[]>;
}

export class BookLookupUnavailable extends Error {
 constructor(reason: string) {
  super(reason);
  this.name = 'BookLookupUnavailable';
 }
}

type CacheEntry<T> = {value: T; expires: number};

export type AuthorFallback = (book: BookCandidate) => Promise<string | null>;

export function createBookLookup(provider: BookLookupProvider, {ttlMs = 10 * 60_000, maxEntries = 500, now = Date.now, authorFallback}: {ttlMs?: number; maxEntries?: number; now?: () => number; authorFallback?: AuthorFallback} = {}) {
 const cache = new Map<string, CacheEntry<unknown>>();

 async function withAuthor(book: BookCandidate | null) {
  if (!book || book.author || !authorFallback) return book;
  const author = await authorFallback(book).catch(error => {
   console.warn('Author fallback unavailable:', error instanceof Error ? error.message : 'unknown error');
   return null;
  });
  return author ? {...book, author} : book;
 }

 async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && hit.expires > now()) return hit.value as T;
  const value = await load();
  cache.delete(key);
  cache.set(key, {value, expires: now() + ttlMs});
  while (cache.size > maxEntries) cache.delete(cache.keys().next().value as string);
  return value;
 }

 return {
  byIsbn: (isbn: string) => cached(`isbn:${isbn}`, async () => withAuthor(await provider.byIsbn(isbn))),
  searchTitle: (query: string) => cached(`title:${query.toLocaleLowerCase('fr')}`, () => provider.searchTitle(query))
 };
}
