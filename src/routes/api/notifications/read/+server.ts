import {error, json} from '@sveltejs/kit';
import type {RequestHandler} from './$types';
import {pool} from '#lib/server/postgres/index.ts';
import {markAllNotificationsRead} from '#lib/server/postgres/favorites.ts';
import {assertTrustedOrigin} from '#lib/server/api-guards.ts';

export const POST: RequestHandler = async ({request, url, locals}) => {
 if (!locals.user) error(401, 'Connexion requise.');
 assertTrustedOrigin(request, url);
 const input: unknown = await request.json().catch(() => error(400, 'Formulaire invalide.'));
 if (!input || typeof input !== 'object' || (input as Record<string, unknown>).all !== true) error(400, 'Demande invalide.');
 const userId = Number(locals.user.id);
 await markAllNotificationsRead(pool, userId).catch(() => error(503, 'Les notifications n’ont pas pu être mises à jour.'));
 return json({unread: 0});
};
