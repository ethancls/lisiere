export type BookCandidate = {
 title: string;
 author: string | null;
 publisher: string | null;
 year: number | null;
 isbn: string | null;
};

export const bookLookupSource = 'Open Library (Internet Archive, CC0) et Bibliothèque nationale de France (Licence Ouverte 2.0)';
export const minTitleQueryLength = 3;
export const maxTitleQueryLength = 120;
export const titleSuggestionDelay = 300;

export function normalizeIsbn(value: string) {
 const compact = value.replace(/[\s-]/g, '').toUpperCase();
 if (/^\d{9}[\dX]$/.test(compact)) {
  const digits = [...compact].map(char => char === 'X' ? 10 : Number(char));
  if (digits.reduce((sum, digit, index) => sum + digit * (10 - index), 0) % 11 !== 0) return null;
  return withCheckDigit(`978${compact.slice(0, 9)}`);
 }
 if (/^(978|979)\d{10}$/.test(compact)) {
  return withCheckDigit(compact.slice(0, 12)) === compact ? compact : null;
 }
 return null;
}

function withCheckDigit(twelve: string) {
 let sum = 0;
 for (let index = 0; index < 12; index++) sum += Number(twelve[index]) * (index % 2 ? 3 : 1);
 return twelve + String((10 - (sum % 10)) % 10);
}
