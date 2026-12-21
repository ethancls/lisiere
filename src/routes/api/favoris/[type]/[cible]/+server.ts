import {error, json} from '@sveltejs/kit';
import type {RequestHandler} from './$types';
import {pool} from '#lib/server/postgres/index.ts';
import {isFavorite, removeFavorite} from '#lib/server/postgres/favorites.ts';
import {assertTrustedOrigin, parseId} from '#lib/server/api-guards.ts';
import {isBookReference, isFavoriteType, type FavoriteType} from '#lib/types/favorites.ts';

function target(type: string, cible: string): {type: FavoriteType; cible: string} {
 if (!isFavoriteType(type)) error(400, 'Type de favori invalide.');
 if (type === 'boite') {
  const boxId = parseId(cible);
  if (boxId === null) error(400, 'Identifiant invalide.');
  return {type, cible: String(boxId)};
 }
 if (!isBookReference(cible)) error(400, 'Référence de livre invalide.');
 return {type, cible};
}

export const GET: RequestHandler = async ({params, locals}) => {
 if (!locals.user) error(401, 'Connexion requise.');
 const key = target(params.type, params.cible);
 const favori = await isFavorite(pool, Number(locals.user.id), key.type, key.cible).catch(() => error(503, 'Le favori n’est pas disponible pour le moment.'));
 return json({favori}, {headers: {'Cache-Control': 'private, no-store'}});
};

export const DELETE: RequestHandler = async ({params, request, url, locals}) => {
 if (!locals.user) error(401, 'Connexion requise.');
 assertTrustedOrigin(request, url);
 const key = target(params.type, params.cible);
 await removeFavorite(pool, Number(locals.user.id), key.type, key.cible).catch(() => error(503, 'Le favori n’a pas pu être retiré. Réessayez dans un instant.'));
 return json({favori: false});
};
