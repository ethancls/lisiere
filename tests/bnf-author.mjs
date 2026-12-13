import assert from 'node:assert/strict';
import {test} from 'node:test';
import {bnfAuthorFallback, isbn10Of} from '../src/lib/server/book-lookup/bnf.ts';
import {BookLookupUnavailable, createBookLookup} from '../src/lib/server/book-lookup/index.ts';

const record = ({title, creator = [], publisher = [], date = '', identifier = []}) => `<srw:record><srw:recordData><oai_dc:dc xmlns:oai_dc="http://www.openarchives.org/OAI/2.0/oai_dc/" xmlns:dc="http://purl.org/dc/elements/1.1/">${[
 ...[title].filter(Boolean).map(value => `<dc:title>${value}</dc:title>`),
 ...creator.map(value => `<dc:creator>${value}</dc:creator>`),
 ...publisher.map(value => `<dc:publisher>${value}</dc:publisher>`),
 ...(date ? [`<dc:date>${date}</dc:date>`] : []),
 ...identifier.map(value => `<dc:identifier>${value}</dc:identifier>`)
].join('')}</oai_dc:dc></srw:recordData></srw:record>`;
const xml = records => `<?xml version="1.0" encoding="UTF-8"?><srw:searchRetrieveResponse xmlns:srw="http://www.loc.gov/zing/srw/"><srw:numberOfRecords>${records.length}</srw:numberOfRecords><srw:records>${records.join('')}</srw:records></srw:searchRetrieveResponse>`;
const respond = (records) => async () => new Response(xml(records), {headers: {'Content-Type': 'application/xml'}});
const petitPrince = {title: 'Le Petit Prince', author: null, publisher: 'Editions Gallimard', year: 2007, isbn: '9782070612758'};
const saintExupery = record({title: 'Le petit prince / Antoine de Saint-Exupéry ; avec des aquarelles', creator: ['Saint-Exupéry, Antoine de (1900-1944). Auteur du texte'], publisher: ['Gallimard (Paris)'], date: '2007', identifier: ['ISBN 9782070612758']});

test('the ISBN-10 of an ISBN-13 is computed for matching',() => {
 assert.equal(isbn10Of('9782070612758'), '2070612759');
 assert.equal(isbn10Of('9782070360024'), '2070360024');
});

test('an exact ISBN match gives the author as "Prénom Nom" and sends only the ISBN',async () => {
 const seen = [];
 const author = await bnfAuthorFallback(async (url, options) => {
  seen.push({url, options});
  return respond([saintExupery])();
 })(petitPrince);
 assert.equal(author, 'Antoine de Saint-Exupéry');
 assert.equal(seen.length, 1);
 assert.equal(seen[0].url.origin + seen[0].url.pathname, 'https://catalogue.bnf.fr/api/SRU');
 assert.equal(seen[0].url.searchParams.get('query'), 'bib.isbn any "9782070612758 2070612759"');
 assert.equal(seen[0].url.searchParams.get('recordSchema'), 'dublincore');
 assert.deepEqual(Object.keys(seen[0].options.headers).sort(), ['Accept', 'User-Agent']);
 assert.equal(seen[0].options.redirect, 'error');
});

test('an ISBN-10 record matches the ISBN-13 candidate',async () => {
 const isbn10Record = record({title: 'L’étranger / Albert Camus', creator: ['Camus, Albert (1913-1960). Auteur du texte'], publisher: ['Gallimard (Paris)'], date: '1971', identifier: ['ISBN 2070360024']});
 assert.equal(await bnfAuthorFallback(respond([isbn10Record]))({title: 'L’étranger', author: null, publisher: 'Gallimard', year: 1972, isbn: '9782070360024'}), 'Albert Camus');
});

test('a record for another ISBN is not used; title-only matches are rejected',async () => {
 const other = record({title: 'Le petit prince', creator: ['Saint-Exupéry, Antoine de (1900-1944). Auteur du texte'], publisher: ['Gallimard'], date: '2007', identifier: ['ISBN 9782070409228']});
 assert.equal(await bnfAuthorFallback(respond([other]))(petitPrince), null);
});

test('without an ISBN match, title, publisher and year must all agree (one year of tolerance)',async () => {
 const titleOnly = {title: 'Cinquante nuances plus claires', author: null, publisher: 'France Loisirs', year: 2013, isbn: '9782298065442'};
 const audiobook = record({title: 'Cinquante nuances plus claires / E. L. James, aut. ; texte intégral lu', creator: ['James, E. L. (1963-....). Auteur du texte', 'Cayron, Séverine (1985-....). Voix parlée'], publisher: ['Audiolib (Paris)'], date: '2013', identifier: ['ISBN 9782356415134']});
 assert.equal(await bnfAuthorFallback(respond([audiobook]))(titleOnly), null, 'different publisher');

 const sameEdition = record({title: 'Cinquante nuances plus claires', creator: ['James, E. L. (1963-....). Auteur du texte'], publisher: ['France Loisirs (Paris)'], date: '2013'});
 assert.equal(await bnfAuthorFallback(respond([sameEdition]))(titleOnly), 'E. L. James');

 const yearBefore = record({title: 'Cinquante nuances plus claires', creator: ['James, E. L. (1963-....). Auteur du texte'], publisher: ['France Loisirs'], date: '2012'});
 assert.equal(await bnfAuthorFallback(respond([yearBefore]))(titleOnly), 'E. L. James', 'one year of tolerance');

 const twoYears = record({title: 'Cinquante nuances plus claires', creator: ['James, E. L. (1963-....). Auteur du texte'], publisher: ['France Loisirs'], date: '2011'});
 assert.equal(await bnfAuthorFallback(respond([twoYears]))(titleOnly), null, 'two years rejected');

 const otherTitle = record({title: 'Cinquante nuances plus sombres', creator: ['James, E. L. (1963-....). Auteur du texte'], publisher: ['France Loisirs'], date: '2013'});
 assert.equal(await bnfAuthorFallback(respond([otherTitle]))(titleOnly), null, 'title must be identical');
});

test('no title search without publisher or year, and no author when several authors match',async () => {
 let calls = 0;
 const counting = async () => {
  calls++;
  return respond([])();
 };
 assert.equal(await bnfAuthorFallback(counting)({...petitPrince, isbn: null, publisher: null}), null);
 assert.equal(calls, 0);
 const twoAuthors = [
  record({title: 'Le petit prince', creator: ['Saint-Exupéry, Antoine de (1900-1944). Auteur du texte', 'Autre, Personne. Auteur du texte'], publisher: ['Gallimard'], date: '2007', identifier: ['ISBN 9782070612758']})
 ];
 assert.equal(await bnfAuthorFallback(respond(twoAuthors))(petitPrince), null);
});

test('a translator, composer or performer is never taken as the author',async () => {
 const notAuthor = record({title: 'Le petit prince', creator: ['Juliette, Trad. (1950-....). Traduction', 'Interprète, Lu (1970-....). Voix parlée'], publisher: ['Gallimard'], date: '2007', identifier: ['ISBN 9782070612758']});
 assert.equal(await bnfAuthorFallback(respond([notAuthor]))(petitPrince), null);
});

test('a BnF failure leaves the book as Open Library returned it',async () => {
 const provider = {byIsbn: async () => ({...petitPrince}), searchTitle: async () => []};
 const lookup = createBookLookup(provider, {authorFallback: bnfAuthorFallback(async () => new Response('', {status: 503}))});
 const book = await lookup.byIsbn('9782070612758');
 assert.equal(book.author, null);
 assert.equal(book.title, 'Le Petit Prince');
 await assert.rejects(bnfAuthorFallback(async () => new Response('', {status: 503}))(petitPrince), error => error instanceof BookLookupUnavailable && error.message === 'HTTP 503');
 await assert.rejects(bnfAuthorFallback(async () => {throw new DOMException('Timeout', 'TimeoutError');})(petitPrince), error => error instanceof BookLookupUnavailable && error.message === 'timeout');
});

test('the fallback runs only when Open Library gives no author, and never overwrites one',async () => {
 let bnfCalls = 0;
 const fallback = async () => {
  bnfCalls++;
  return 'Autre Nom';
 };
 const withAuthor = {provider: {byIsbn: async () => ({...petitPrince, author: 'Antoine de Saint-Exupéry'}), searchTitle: async () => []}};
 const kept = await createBookLookup(withAuthor.provider, {authorFallback: fallback}).byIsbn('9782070612758');
 assert.equal(kept.author, 'Antoine de Saint-Exupéry');
 assert.equal(bnfCalls, 0);
 const withoutAuthor = {provider: {byIsbn: async () => ({...petitPrince}), searchTitle: async () => []}};
 assert.equal((await createBookLookup(withoutAuthor.provider, {authorFallback: fallback}).byIsbn('9782070612758')).author, 'Autre Nom');
 assert.equal(bnfCalls, 1);
});
