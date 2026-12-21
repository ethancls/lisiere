import {error} from '@sveltejs/kit';
import type {RequestHandler} from './$types';
import {coverClient, coverResponse} from '#lib/server/book-lookup/covers.ts';

export const GET: RequestHandler = async ({params}) => {
 if (!/^[1-9]\d{0,9}$/.test(params.coverId)) error(400, 'Identifiant de couverture invalide.');
 return coverResponse(await coverClient.byId(Number(params.coverId)));
};
