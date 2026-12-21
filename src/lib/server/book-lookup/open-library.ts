import {z} from 'zod';
import {genreFromSubjects, type BookCandidate} from '../../types/book-lookup.ts';
import {bookWorkKeyPattern} from '../../types/favorites.ts';
import {BookLookupUnavailable, type BookLookupProvider} from './index.ts';

const origin = 'https://openlibrary.org';
const userAgent = 'CLAP/1.0 (https://clap.ethancls.com)';
const timeoutMs = 5000;

const editionResponse = z.record(z.string(), z.object({
 title: z.string(),
 authors: z.array(z.object({name: z.string()})).optional(),
 publishers: z.array(z.object({name: z.string()})).optional(),
 publish_date: z.string().optional()
}));

const searchResponse = z.object({
 docs: z.array(z.object({
  title: z.string(),
  author_name: z.array(z.string()).optional(),
  first_publish_year: z.number().int().optional(),
  isbn: z.array(z.string()).optional(),
  key: z.string().optional(),
  cover_i: z.number().optional()
 }))
});

const subjectResponse = z.object({
 docs: z.array(z.object({subject: z.array(z.string()).optional()}))
});

function clip(value: string | undefined, max: number) {
 return value ? [...value.trim()].slice(0, max).join('') || null : null;
}

function plausibleYear(value: number | string | undefined) {
 const year = typeof value === 'number' ? value : Number(/\b(1\d{3}|20\d{2})\b/.exec(value ?? '')?.[1]);
 return year >= 1000 && year <= 2100 ? year : null;
}

export function openLibraryProvider(request: typeof globalThis.fetch = globalThis.fetch): BookLookupProvider {
 async function get(path: string, params: Record<string, string>) {
  const url = new URL(path, origin);
  url.search = new URLSearchParams(params).toString();
  let payload: unknown;
  try {
   const response = await request(url, {
    headers: {Accept: 'application/json', 'User-Agent': userAgent},
    redirect: 'error',
    signal: AbortSignal.timeout(timeoutMs)
   });
   if (!response.ok) {
    void response.body?.cancel().catch(() => {});
    throw new BookLookupUnavailable(`HTTP ${response.status}`);
   }
   payload = await response.json();
  } catch (error) {
   if (error instanceof BookLookupUnavailable) throw error;
   const reason = error instanceof Error && error.name === 'TimeoutError' ? 'timeout' : 'request failed';
   throw new BookLookupUnavailable(reason);
  }
  return payload;
 }

 return {
  async byIsbn(isbn) {
   const [payload, subjects] = await Promise.all([
    get('/api/books', {bibkeys: `ISBN:${isbn}`, format: 'json', jscmd: 'data'}),
    get('/search.json', {isbn, fields: 'subject', limit: '1'}).catch(() => null)
   ]);
   const parsed = editionResponse.safeParse(payload);
   if (!parsed.success) throw new BookLookupUnavailable('invalid response shape');
   const edition = parsed.data[`ISBN:${isbn}`];
   const title = clip(edition?.title, 150);
   if (!title) return null;
   const subjectList = subjects ? subjectResponse.safeParse(subjects) : null;
   return {
    title,
    author: clip(edition?.authors?.[0]?.name, 150),
    publisher: clip(edition?.publishers?.[0]?.name, 80),
    year: plausibleYear(edition?.publish_date),
    isbn,
    genre: subjectList?.success ? genreFromSubjects(subjectList.data.docs[0]?.subject ?? []) : null
   };
  },
  async searchTitle(query) {
   const payload = await get('/search.json', {
    title: query,
    fields: 'key,title,author_name,first_publish_year,isbn,cover_i',
    limit: '6'
   });
   const parsed = searchResponse.safeParse(payload);
   if (!parsed.success) throw new BookLookupUnavailable('invalid response shape');
   return parsed.data.docs.flatMap((doc): BookCandidate[] => {
    const title = clip(doc.title, 150);
    return title ? [{
     title,
     author: clip(doc.author_name?.[0], 150),
     publisher: null,
     year: plausibleYear(doc.first_publish_year),
     isbn: doc.isbn?.find(value => /^97[89]\d{10}$/.test(value)) ?? null,
     genre: null,
     workKey: doc.key && bookWorkKeyPattern.test(doc.key) ? doc.key : null,
     ...(typeof doc.cover_i === 'number' && Number.isSafeInteger(doc.cover_i) && doc.cover_i > 0 ? {coverId: doc.cover_i} : {})
    }] : [];
   });
  }
 };
}
