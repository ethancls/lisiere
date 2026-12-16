import {error, json} from '@sveltejs/kit';
import type {RequestHandler} from './$types';
import {pool} from '#lib/server/postgres/index.ts';
import {listFavoriteBooks, listFavoriteBoxes, setFavorite} from '#lib/server/postgres/favorites.ts';
import {assertTrustedOrigin, parseId, parsePagination} from '#lib/server/api-guards.ts';
import {isFavoriteType} from '#lib/types/favorites.ts';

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

export const POST: RequestHandler = async ({request, url, locals}) => {
 if (!locals.user) error(401, 'Connexion requise.');
 assertTrustedOrigin(request, url);
 const input: unknown = await request.json().catch(() => error(400, 'Formulaire invalide.'));
 if (!input || typeof input !== 'object' || Array.isArray(input)) error(400, 'Formulaire invalide.');
 const {type, id} = input as Record<string, unknown>;
 if (typeof type !== 'string' || !isFavoriteType(type)) error(400, 'Type de favori invalide.');
 const targetId = parseId(id);
 if (targetId === null) error(400, 'Identifiant invalide.');
 const found = await setFavorite(pool, Number(locals.user.id), type, targetId).catch(() => {
  console.error('Favorite insert failed');
  error(503, 'Le favori n’a pas pu être enregistré. Réessayez dans un instant.');
 });
 if (!found) error(404, 'Cet élément n’existe pas.');
 return json({favori: true});
};
