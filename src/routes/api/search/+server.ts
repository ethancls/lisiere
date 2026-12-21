import {json,error} from '@sveltejs/kit';import type {RequestHandler} from './$types';
import {pool} from '#lib/server/postgres/index.ts';
import {searchAll} from '#lib/server/postgres/search.ts';
import {minSearchLength,maxSearchLength} from '#lib/types/search.ts';
export const GET:RequestHandler=async({url})=>{
 const query=(url.searchParams.get('q')??'').trim();
 if([...query].length<minSearchLength||[...query].length>maxSearchLength||query.includes('\0'))error(400,'La recherche demande entre 2 et 120 caractères.');
 try{return json(await searchAll(pool,query),{headers:{'Cache-Control':'private, no-store'}});}
 catch{error(503,'La recherche est momentanément indisponible.');}
};
