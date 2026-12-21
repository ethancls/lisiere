import assert from 'node:assert/strict';
import {test} from 'node:test';
import {BookLookupUnavailable, createBookLookup} from '../src/lib/server/book-lookup/index.ts';
import {openLibraryProvider} from '../src/lib/server/book-lookup/open-library.ts';
import {genreFromSubjects, normalizeIsbn} from '../src/lib/types/book-lookup.ts';
import {bookGenres} from '../src/lib/types/books.ts';

const edition = isbn => ({
 [`ISBN:${isbn}`]: {
  title: 'L’étranger',
  authors: [{name: 'Albert Camus'}],
  publishers: [{name: 'Gallimard'}],
  publish_date: '07-01-1972'
 }
});
const json = (body, init) => Response.json(body, init);

test('every genre the mapping returns belongs to the closed list of the form',() => {
 for (const subjects of [['Fiction'], ['Children\'s fiction'], ['Crime fiction'], ['Poetry'], ['History'], ['Biography'], ['Essays'], ['Plays'], ['Fantasy'], ['Science fiction'], ['Comics & graphic novels']]) {
  const genre = genreFromSubjects(subjects);
  assert.ok(bookGenres.includes(genre), `${subjects} -> ${genre}`);
 }
});

test('Open Library subjects map to a short closed list of genres, or nothing',() => {
 assert.equal(genreFromSubjects(['Fiction', 'Murder', 'Homicide', 'History', 'Young men']), 'Roman');
 assert.equal(genreFromSubjects(["Children's fiction", 'Fantasy fiction', 'Fiction']), 'Jeunesse');
 assert.equal(genreFromSubjects(['Science fiction', 'Fiction']), 'Science-fiction');
 assert.equal(genreFromSubjects(['Detective and mystery stories', 'Fiction']), 'Policier');
 assert.equal(genreFromSubjects(['Crime fiction', 'Fiction']), 'Policier');
 assert.equal(genreFromSubjects(['Poetry', 'Fiction']), 'Poésie');
 assert.equal(genreFromSubjects(['Biography', 'Non-fiction']), 'Biographie');
 assert.equal(genreFromSubjects(['Non-fiction', 'History']), 'Histoire');
 assert.equal(genreFromSubjects(['Théâtre', 'Plays']), 'Théâtre');
 assert.equal(genreFromSubjects(['Philosophy', 'Conduct of life']), null);
 assert.equal(genreFromSubjects(['Comics & graphic novels, literary', 'Fiction']), 'Roman');
 assert.equal(genreFromSubjects(['Comics & graphic novels']), 'Bande dessinée');
 assert.equal(genreFromSubjects([]), null);
});

test('ISBN-10 and ISBN-13 are accepted with hyphens or spaces and normalised to ISBN-13',() => {
 assert.equal(normalizeIsbn('2070360024'), '9782070360024');
 assert.equal(normalizeIsbn('978-2-07-036002-4'), '9782070360024');
 assert.equal(normalizeIsbn(' 2 07 036002 4 '), '9782070360024');
 assert.equal(normalizeIsbn('0-8044-2957-X'), '9780804429573');
 assert.equal(normalizeIsbn('9780306406157'), '9780306406157');
});

test('invalid ISBN checksums, lengths and characters are rejected',() => {
 for (const value of ['2070360025', '9782070360025', '080442957Y', '978207036002', '12345678901234', 'abcdefghij', '', '978-2-07-036002-4-1']) {
  assert.equal(normalizeIsbn(value), null, value);
 }
});

test('ISBN lookup sends only the ISBN and identifies the application without client data',async () => {
 const seen = [];
 const provider = openLibraryProvider(async (url, options) => {
  seen.push({url, options});
  return json(edition('9782070360024'));
 });
 const book = await provider.byIsbn('9782070360024');
 assert.deepEqual(book, {title: 'L’étranger', author: 'Albert Camus', publisher: 'Gallimard', year: 1972, isbn: '9782070360024', genre: null});
 assert.equal(seen.length, 2);
 assert.equal(seen[1].url.origin + seen[1].url.pathname, 'https://openlibrary.org/search.json');
 assert.equal(seen[1].url.searchParams.get('isbn'), '9782070360024');
 assert.equal(seen[1].url.searchParams.get('fields'), 'subject');
 assert.equal(seen[0].url.origin + seen[0].url.pathname, 'https://openlibrary.org/api/books');
 assert.deepEqual([...seen[0].url.searchParams.keys()].sort(), ['bibkeys', 'format', 'jscmd']);
 assert.equal(seen[0].url.searchParams.get('bibkeys'), 'ISBN:9782070360024');
 assert.deepEqual(Object.keys(seen[0].options.headers).sort(), ['Accept', 'User-Agent']);
 assert.equal(seen[0].options.redirect, 'error');
 assert.ok(seen[0].options.signal instanceof AbortSignal);
});

test('unknown ISBN is an empty result, not a provider failure',async () => {
 const provider = openLibraryProvider(async () => json({}));
 assert.equal(await provider.byIsbn('9782070360024'), null);
});

test('edition year and publisher come from the requested edition, not the work',async () => {
 const provider = openLibraryProvider(async () => json({'ISBN:9782070360024': {title: 'L’étranger', publish_date: 'March 2007', publishers: [{name: 'Gallimard'}, {name: 'Other'}]}}));
 assert.deepEqual(await provider.byIsbn('9782070360024'), {title: 'L’étranger', author: null, publisher: 'Gallimard', year: 2007, isbn: '9782070360024', genre: null});
 const undated = openLibraryProvider(async () => json({'ISBN:9782070360024': {title: 'Sans date', publish_date: 'n.d.'}}));
 assert.equal((await undated.byIsbn('9782070360024')).year, null);
});

test('title suggestions keep title, author and year and drop entries without a title',async () => {
 const provider = openLibraryProvider(async url => {
  assert.equal(url.searchParams.get('title'), 'etranger camus');
  assert.equal(url.searchParams.get('isbn'), null);
  return json({docs: [
   {title: 'L’étranger', author_name: ['Albert Camus'], first_publish_year: 1942},
   {title: '   ', author_name: ['Anonyme']},
   {title: 'Le Mythe de Sisyphe', first_publish_year: 42},
   {title: 'x'.repeat(400)}
  ]});
 });
 const suggestions = await provider.searchTitle('etranger camus');
 assert.equal(suggestions.length, 3);
 assert.deepEqual(suggestions[0], {title: 'L’étranger', author: 'Albert Camus', publisher: null, year: 1942, isbn: null, genre: null, workKey: null});
 assert.equal(suggestions[1].year, null);
 assert.equal(suggestions[2].title.length, 150);
});

test('a suggestion carries the first ISBN-13 so its edition can be fetched',async () => {
 const provider = openLibraryProvider(async url => {
  assert.equal(url.searchParams.get('fields'), 'key,title,author_name,first_publish_year,isbn,cover_i');
  return json({docs: [{title: 'Cinquante nuances plus claires', author_name: ['E. L. James'], first_publish_year: 2013, isbn: ['2298065446', '9782298065442']}]});
 });
 const [suggestion] = await provider.searchTitle('cinquante nuances plus claires');
 assert.equal(suggestion.isbn, '9782298065442');
 assert.equal(suggestion.author, 'E. L. James');
});

test('a suggestion exposes the Open Library cover id when there is one', async () => {
 const provider = openLibraryProvider(async () => json({docs: [{title: 'Avec', cover_i: 8231856}, {title: 'Sans'}]}));
 const [withCover, without] = await provider.searchTitle('avec');
 assert.equal(withCover.coverId, 8231856);
 assert.equal('coverId' in without, false);
});

test('provider failures are reported as unavailable, never as an empty result',async () => {
 const cases = [
  [async () => new Response('', {status: 503}), /HTTP 503/],
  [async () => json({unexpected: true}), /invalid response shape/],
  [async () => {throw new TypeError('Failed to fetch');}, /request failed/],
  [async () => {throw new DOMException('Timeout', 'TimeoutError');}, /^timeout$/]
 ];
 for (const [request, message] of cases) {
  await assert.rejects(openLibraryProvider(request).byIsbn('9782070360024'), error => {
   assert.ok(error instanceof BookLookupUnavailable);
   assert.match(error.message, message);
   return true;
  });
 }
});

test('a slow provider is cut off by the server-side timeout',async () => {
 const provider = openLibraryProvider((url, options) => new Promise((_, reject) => {
  options.signal.addEventListener('abort', () => reject(options.signal.reason));
 }));
 await assert.rejects(provider.searchTitle('camus'), error => {
  assert.ok(error instanceof BookLookupUnavailable);
  assert.equal(error.message, 'timeout');
  return true;
 });
});

test('results are cached briefly, failures are not cached',async () => {
 let calls = 0;
 let clock = 0;
 const provider = {
  byIsbn: async () => ++calls === 1 ? Promise.reject(new BookLookupUnavailable('HTTP 500')) : null,
  searchTitle: async () => {calls++; return [];}
 };
 const lookup = createBookLookup(provider, {ttlMs: 1000, now: () => clock});
 await assert.rejects(lookup.byIsbn('9782070360024'), BookLookupUnavailable);
 assert.equal(await lookup.byIsbn('9782070360024'), null);
 assert.equal(await lookup.byIsbn('9782070360024'), null);
 assert.equal(calls, 2);
 clock = 1001;
 assert.equal(await lookup.byIsbn('9782070360024'), null);
 assert.equal(calls, 3);
});
