import {error, json} from '@sveltejs/kit';
import type {RequestHandler} from './$types';
import {pool} from '#lib/server/postgres/index.ts';
import {deleteBookCopy} from '#lib/server/postgres/books.ts';
import {assertTrustedOrigin, parseId} from '#lib/server/api-guards.ts';

export const DELETE: RequestHandler = async ({params, request, url, locals}) => {
 if (!locals.user) error(401, 'Connexion requise.');
 assertTrustedOrigin(request, url);
 const id = parseId(params.id);
 if (id === null) error(400, 'Identifiant invalide.');
 const result = await deleteBookCopy(pool, id, Number(locals.user.id)).catch(() => {
  console.error('Book deletion failed');
  error(503, 'La suppression n’a pas pu aboutir. Réessayez dans un instant.');
 });
 if (result === 'not_found') error(404, 'Cet exemplaire n’existe pas.');
 if (result === 'forbidden') error(403, 'Seule la personne qui a déposé ce livre peut le supprimer.');
 return json({supprime: true});
};
