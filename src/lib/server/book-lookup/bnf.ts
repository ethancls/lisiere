import type {BookCandidate} from '../../types/book-lookup.ts';
import {BookLookupUnavailable} from './index.ts';

const endpoint = 'https://catalogue.bnf.fr/api/SRU';
const userAgent = 'CLAP/1.0 (https://clap.ethancls.com)';
const timeoutMs = 5000;
const maxRecords = 30;

type DcRecord = {title: string[]; creator: string[]; publisher: string[]; date: string[]; identifier: string[]};

export function normalizeText(value: string) {
 return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function normalizePublisher(value: string) {
 return normalizeText(value.replace(/\([^)]*\)/g, '')).replace(/\b(editions?|ed)\b/g, '').replace(/\s+/g, ' ').trim();
}

function decode(value: string) {
 return value.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, '\'').replace(/&amp;/g, '&');
}

function parseRecords(xml: string): DcRecord[] {
 return [...xml.matchAll(/<oai_dc:dc\b[^>]*>([\s\S]*?)<\/oai_dc:dc>/g)].map(([, body]) => {
  const record: DcRecord = {title: [], creator: [], publisher: [], date: [], identifier: []};
  for (const [, name, value] of body.matchAll(/<dc:(title|creator|publisher|date|identifier)>([^<]*)<\/dc:\1>/g)) {
   record[name as keyof DcRecord].push(decode(value));
  }
  return record;
 });
}

export function isbn10Of(isbn13: string) {
 const body = isbn13.slice(3, 12);
 const sum = [...body].reduce((total, digit, index) => total + Number(digit) * (10 - index), 0);
 const check = (11 - (sum % 11)) % 11;
 return body + (check === 10 ? 'X' : String(check));
}

function authorOf(creators: string[]) {
 const names = new Set<string>();
 for (const creator of creators) {
  const cleaned = creator.replace(/\([^)]*\)/g, '').trim();
  const cut = cleaned.lastIndexOf('. ');
  if (cut < 0 || !/\b(auteur|autrice)\b/i.test(cleaned.slice(cut + 2))) continue;
  const [last, first] = cleaned.slice(0, cut).split(/,\s*/).map(part => part.trim());
  if (!last) continue;
  names.add(first ? `${first} ${last}` : last);
 }
 return names.size === 1 ? [...names][0] : null;
}

function yearOf(value: string | undefined) {
 const year = Number(/\b(1\d{3}|20\d{2})\b/.exec(value ?? '')?.[1]);
 return year || null;
}

function otherEdition(record: DcRecord, candidate: BookCandidate) {
 const isbns = record.identifier.map(value => value.replace(/[^\dX]/gi, '').toUpperCase()).filter(value => /^(\d{9}[\dX]|97[89]\d{10})$/.test(value));
 return isbns.length > 0 && !isbns.some(value => value === candidate.isbn || value === isbn10Of(candidate.isbn ?? ''));
}

export function bnfAuthorFallback(request: typeof globalThis.fetch = globalThis.fetch) {
 async function search(query: string) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams({version: '1.2', operation: 'searchRetrieve', recordSchema: 'dublincore', maximumRecords: String(maxRecords), query}).toString();
  let xml: string;
  try {
   const response = await request(url, {headers: {Accept: 'application/xml', 'User-Agent': userAgent}, redirect: 'error', signal: AbortSignal.timeout(timeoutMs)});
   if (!response.ok) {
    void response.body?.cancel().catch(() => {});
    throw new BookLookupUnavailable(`HTTP ${response.status}`);
   }
   xml = await response.text();
  } catch (error) {
   if (error instanceof BookLookupUnavailable) throw error;
   const reason = error instanceof Error && error.name === 'TimeoutError' ? 'timeout' : 'request failed';
   throw new BookLookupUnavailable(reason);
  }
  return parseRecords(xml);
 }

 return async function authorFor(candidate: BookCandidate): Promise<string | null> {
  if (candidate.isbn) {
   const isbn10 = isbn10Of(candidate.isbn);
   const byIsbn = (await search(`bib.isbn any "${candidate.isbn} ${isbn10}"`)).filter(record => record.identifier.some(value => {
    const digits = value.replace(/[^\dX]/gi, '').toUpperCase();
    return digits.includes(candidate.isbn!) || digits.includes(isbn10);
   }));
   if (byIsbn.length) return authorOf(byIsbn.flatMap(record => record.creator));
  }
  if (!candidate.publisher || !candidate.year) return null;
  const title = normalizeText(candidate.title);
  const publisher = normalizePublisher(candidate.publisher);
  const matches = (await search(`bib.title adj "${candidate.title.replace(/["\\]/g, ' ')}"`)).filter(record =>
   !otherEdition(record, candidate) &&
   normalizeText((record.title[0] ?? '').split(' / ')[0]) === title &&
   record.publisher.some(value => normalizePublisher(value) === publisher) &&
   Math.abs((yearOf(record.date[0]) ?? Infinity) - candidate.year!) <= 1
  );
  return matches.length ? authorOf(matches.flatMap(record => record.creator)) : null;
 };
}
