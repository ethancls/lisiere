const origin = 'https://covers.openlibrary.org';
const userAgent = 'CLAP/1.0 (https://clap.ethancls.com)';
const timeoutMs = 4000;
const maxBytes = 512 * 1024;
const foundTtlMs = 24 * 3600_000;
const missingTtlMs = 6 * 3600_000;
const failureTtlMs = 60_000;

export type Cover = {kind: 'found'; body: Uint8Array; type: string} | {kind: 'missing'} | {kind: 'unavailable'};

type Entry = {cover: Cover; expires: number; size: number};

export function createCoverClient({request = globalThis.fetch, now = Date.now, maxEntries = 400, maxTotalBytes = 24 * 1024 * 1024}: {request?: typeof globalThis.fetch; now?: () => number; maxEntries?: number; maxTotalBytes?: number} = {}) {
 const cache = new Map<string, Entry>();
 const pending = new Map<string, Promise<Cover>>();
 let total = 0;

 function store(key: string, cover: Cover) {
  const old = cache.get(key);
  if (old) total -= old.size;
  cache.delete(key);
  const size = cover.kind === 'found' ? cover.body.byteLength : 0;
  const ttl = cover.kind === 'found' ? foundTtlMs : cover.kind === 'missing' ? missingTtlMs : failureTtlMs;
  cache.set(key, {cover, expires: now() + ttl, size});
  total += size;
  while (cache.size > maxEntries || total > maxTotalBytes) {
   const oldest = cache.keys().next().value as string;
   total -= cache.get(oldest)!.size;
   cache.delete(oldest);
  }
 }

 async function download(path: string): Promise<Cover> {
  try {
   const url = new URL(path, origin);
   url.search = 'default=false';
   const response = await request(url, {headers: {Accept: 'image/*', 'User-Agent': userAgent}, redirect: 'follow', signal: AbortSignal.timeout(timeoutMs)});
   if (response.status === 404) {
    void response.body?.cancel().catch(() => {});
    return {kind: 'missing'};
   }
   const type = response.headers.get('content-type')?.split(';')[0].trim() ?? '';
   if (!response.ok || !/^image\/(jpeg|png|webp)$/.test(type)) {
    void response.body?.cancel().catch(() => {});
    return {kind: 'unavailable'};
   }
   const body = new Uint8Array(await response.arrayBuffer());
   if (!body.byteLength || body.byteLength > maxBytes) return {kind: 'missing'};
   return {kind: 'found', body, type};
  } catch {
   return {kind: 'unavailable'};
  }
 }

 function load(key: string, path: string) {
  const hit = cache.get(key);
  if (hit && hit.expires > now()) {
   cache.delete(key);
   cache.set(key, hit);
   return Promise.resolve(hit.cover);
  }
  const running = pending.get(key);
  if (running) return running;
  const promise = download(path).then(cover => {
   store(key, cover);
   return cover;
  }).finally(() => pending.delete(key));
  pending.set(key, promise);
  return promise;
 }

 return {
  byIsbn: (isbn: string) => load(`isbn:${isbn}`, `/b/isbn/${isbn}-M.jpg`),
  byId: (id: number) => load(`id:${id}`, `/b/id/${id}-M.jpg`)
 };
}

export const coverClient = createCoverClient();

export function coverResponse(cover: Cover) {
 if (cover.kind === 'found') {
  return new Response(cover.body as BodyInit, {headers: {'Content-Type': cover.type, 'Cache-Control': 'public, max-age=604800', 'X-Content-Type-Options': 'nosniff'}});
 }
 const missing = cover.kind === 'missing';
 return new Response(null, {status: missing ? 404 : 503, headers: {'Cache-Control': missing ? 'public, max-age=3600' : 'no-store'}});
}
