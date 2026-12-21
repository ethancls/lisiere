import {error, json} from '@sveltejs/kit';
import type {RequestHandler} from './$types';
import {pool} from '#lib/server/postgres/index.ts';
import {markAllNotificationsRead, markNotificationsRead} from '#lib/server/postgres/favorites.ts';
import {assertTrustedOrigin, parseId} from '#lib/server/api-guards.ts';

const maxIds = 100;

export const POST: RequestHandler = async ({request, url, locals}) => {
 if (!locals.user) error(401, 'Connexion requise.');
 assertTrustedOrigin(request, url);
 const input: unknown = await request.json().catch(() => error(400, 'Formulaire invalide.'));
 if (!input || typeof input !== 'object' || Array.isArray(input)) error(400, 'Demande invalide.');
 const {all, ids} = input as Record<string, unknown>;
 const userId = Number(locals.user.id);
 const failed = () => error(503, 'Les notifications n’ont pas pu être mises à jour.');
 if (all === true && ids === undefined) {
  await markAllNotificationsRead(pool, userId).catch(failed);
  return json({unread: 0});
 }
 if (all !== undefined || !Array.isArray(ids) || ids.length < 1 || ids.length > maxIds) error(400, 'Demande invalide.');
 const parsed = ids.map(parseId);
 if (parsed.some(id => id === null)) error(400, 'Identifiant invalide.');
 const unread = await markNotificationsRead(pool, userId, [...new Set(parsed as number[])]).catch(failed);
 return json({unread});
};
