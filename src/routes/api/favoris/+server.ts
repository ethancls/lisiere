import {error, json} from '@sveltejs/kit';
import type {RequestHandler} from './$types';
import {pool} from '#lib/server/postgres/index.ts';
import {listFavoriteBooks, listFavoriteBoxes, setFavoriteBook, setFavoriteBox} from '#lib/server/postgres/favorites.ts';
import {assertTrustedOrigin, parseId, parsePagination} from '#lib/server/api-guards.ts';
import {isBookReference, isFavoriteType, maxFavoriteAuthorLength, maxFavoriteTitleLength} from '#lib/types/favorites.ts';

export const GET: RequestHandler = async ({url, locals}) => {
 if (!locals.user) error(401, 'Connexion requise.');
 const type = url.searchParams.get('type') ?? '';
 if (!isFavoriteType(type)) error(400, 'Type de favori invalide.');
 const {page, pageSize} = parsePagination(url);
 const userId = Number(locals.user.id);
 const result = await (type === 'boite' ? listFavoriteBoxes(pool, userId, page, pageSize) : listFavoriteBooks(pool, userId, page, pageSize))
  .catch(() => {
   console.error('Favorites query failed');
   error(503, 'Les favoris ne sont pas disponibles pour le moment.');
  });
 return json(result, {headers: {'Cache-Control': 'private, no-store'}});
};

function text(value: unknown, max: number, label: string) {
 if (typeof value !== 'string' || value.includes('\0')) error(400, `${label} : valeur invalide.`);
 const trimmed = value.trim();
 if ([...trimmed].length > max) error(400, `${label} : ${max} caractères maximum.`);
 return trimmed;
}

export const POST: RequestHandler = async ({request, url, locals}) => {
 if (!locals.user) error(401, 'Connexion requise.');
 assertTrustedOrigin(request, url);
 const input: unknown = await request.json().catch(() => error(400, 'Formulaire invalide.'));
 if (!input || typeof input !== 'object' || Array.isArray(input)) error(400, 'Formulaire invalide.');
 const body = input as Record<string, unknown>;
 if (typeof body.type !== 'string' || !isFavoriteType(body.type)) error(400, 'Type de favori invalide.');
 const userId = Number(locals.user.id);
 if (body.type === 'boite') {
  const boxId = parseId(body.id);
  if (boxId === null) error(400, 'Identifiant invalide.');
  const found = await setFavoriteBox(pool, userId, boxId).catch(() => {
   console.error('Favorite insert failed');
   error(503, 'Le favori n’a pas pu être enregistré. Réessayez dans un instant.');
  });
  if (!found) error(404, 'Cette boîte n’existe pas.');
  return json({favori: true});
 }
 if (typeof body.reference !== 'string' || !isBookReference(body.reference)) error(400, 'Référence de livre invalide.');
 const title = text(body.title, maxFavoriteTitleLength, 'Titre');
 if (!title) error(400, 'Titre : champ obligatoire.');
 const author = body.author === undefined || body.author === null ? '' : text(body.author, maxFavoriteAuthorLength, 'Auteur');
 await setFavoriteBook(pool, userId, body.reference, title, author || null).catch(() => {
  console.error('Favorite insert failed');
  error(503, 'Le favori n’a pas pu être enregistré. Réessayez dans un instant.');
 });
 return json({favori: true});
};
