import {error,json} from '@sveltejs/kit';import type {RequestHandler} from './$types';
import {parseId} from '#lib/server/api-guards.ts';
import {queryBoxes} from '#lib/server/postgres/boxes.ts';
import {emptyBoxFilters} from '#lib/types/boxes.ts';
export const GET:RequestHandler=async({params})=>{
 const id=parseId(params.id);
 if(id===null)error(400,'Identifiant de boîte invalide.');
 const page=await queryBoxes({mode:'table',search:'',page:1,pageSize:1,sort:'name',ascending:true,filters:emptyBoxFilters,id}).catch(()=>{console.error('Box API query failed');error(503,'Les boîtes ne sont pas disponibles pour le moment.');});
 if(!page.items.length)error(404,'Boîte introuvable.');
 return json(page.items[0],{headers:{'Cache-Control':'private, no-store'}});
};
