import {error, json} from '@sveltejs/kit';
import type {RequestHandler} from './$types';
import {pool} from '#lib/server/postgres/index.ts';
import {isFavorite, removeFavorite} from '#lib/server/postgres/favorites.ts';
import {assertTrustedOrigin, parseId} from '#lib/server/api-guards.ts';
import {isFavoriteType} from '#lib/types/favorites.ts';

function target(type: string, id: string) {
 if (!isFavoriteType(type)) error(400, 'Type de favori invalide.');
 const targetId = parseId(id);
 if (targetId === null) error(400, 'Identifiant invalide.');
 return {type, id: targetId};
}

export const GET: RequestHandler = async ({params, locals}) => {
 if (!locals.user) error(401, 'Connexion requise.');
 const {type, id} = target(params.type, params.id);
 const favori = await isFavorite(pool, Number(locals.user.id), type, id).catch(() => error(503, 'Le favori n’est pas disponible pour le moment.'));
 return json({favori}, {headers: {'Cache-Control': 'private, no-store'}});
};

export const DELETE: RequestHandler = async ({params, request, url, locals}) => {
 if (!locals.user) error(401, 'Connexion requise.');
 assertTrustedOrigin(request, url);
 const {type, id} = target(params.type, params.id);
 await removeFavorite(pool, Number(locals.user.id), type, id).catch(() => error(503, 'Le favori n’a pas pu être retiré. Réessayez dans un instant.'));
 return json({favori: false});
};
