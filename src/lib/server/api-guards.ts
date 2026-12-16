import {error} from '@sveltejs/kit';
import {transitionOrigins} from '#lib/transition-origins.ts';
import {defaultFavoritePageSize, maxFavoritePageSize} from '#lib/types/favorites.ts';

export function assertTrustedOrigin(request: Request, url: URL) {
 const origin = request.headers.get('origin');
 if (!origin || (origin !== url.origin && !transitionOrigins.some(trusted => trusted === origin))) {
  error(403, 'Origine de la demande non autorisée.');
 }
}

export function parsePagination(url: URL) {
 const pageValue = url.searchParams.get('page') ?? '1';
 const sizeValue = url.searchParams.get('pageSize') ?? String(defaultFavoritePageSize);
 if (!/^\d+$/.test(pageValue) || Number(pageValue) < 1 || Number(pageValue) > 10000) error(400, 'Page invalide.');
 if (!/^\d+$/.test(sizeValue) || Number(sizeValue) < 1 || Number(sizeValue) > maxFavoritePageSize) error(400, 'Taille de page invalide.');
 return {page: Number(pageValue), pageSize: Number(sizeValue)};
}

export function parseId(value: unknown) {
 if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 2147483647) return value;
 if (typeof value === 'string' && /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 2147483647) return Number(value);
 return null;
}
