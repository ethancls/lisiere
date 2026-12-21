import assert from 'node:assert/strict';
import {test} from 'node:test';
import {coverResponse, createCoverClient} from '../src/lib/server/book-lookup/covers.ts';

const jpeg = () => new Response(new Uint8Array([0xff, 0xd8, 1, 2, 3]), {headers: {'content-type': 'image/jpeg'}});

test('a burst of identical requests makes one outbound call', async () => {
 const urls = [];
 const client = createCoverClient({request: async url => { urls.push(String(url)); await new Promise(r => setTimeout(r, 20)); return jpeg(); }});
 const covers = await Promise.all(Array.from({length: 50}, () => client.byIsbn('9782070612758')));
 await client.byIsbn('9782070612758');
 assert.equal(urls.length, 1);
 assert.equal(urls[0], 'https://covers.openlibrary.org/b/isbn/9782070612758-M.jpg?default=false');
 assert.ok(covers.every(cover => cover.kind === 'found'));
 const response = coverResponse(covers[0]);
 assert.equal(response.headers.get('cache-control'), 'public, max-age=604800');
 assert.equal(response.headers.get('content-type'), 'image/jpeg');
});

test('404 is cached as missing, outages are not cached for long and never throw', async () => {
 let calls = 0, clock = 0, status = 404;
 const client = createCoverClient({now: () => clock, request: async () => { calls++; return new Response(null, {status}); }});
 assert.equal((await client.byId(42)).kind, 'missing');
 await client.byId(42);
 assert.equal(calls, 1);
 assert.equal(coverResponse({kind: 'missing'}).status, 404);
 status = 500;
 assert.equal((await client.byIsbn('9780306406157')).kind, 'unavailable');
 await client.byIsbn('9780306406157');
 assert.equal(calls, 2);
 clock = 61_000;
 await client.byIsbn('9780306406157');
 assert.equal(calls, 3);
 assert.equal(coverResponse({kind: 'unavailable'}).status, 503);
});

test('non-image answers and network errors fall back to unavailable', async () => {
 const html = createCoverClient({request: async () => new Response('<html>', {headers: {'content-type': 'text/html'}})});
 assert.equal((await html.byId(1)).kind, 'unavailable');
 const down = createCoverClient({request: async () => { throw new Error('offline'); }});
 assert.equal((await down.byId(1)).kind, 'unavailable');
});

test('the cache stays bounded', async () => {
 let calls = 0;
 const client = createCoverClient({maxEntries: 2, request: async () => { calls++; return jpeg(); }});
 await client.byId(1); await client.byId(2); await client.byId(3); await client.byId(1);
 assert.equal(calls, 4);
});
