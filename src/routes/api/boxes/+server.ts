import {error} from '@sveltejs/kit';import type {RequestHandler} from './$types';
import {boxList} from '#lib/server/box-list.ts';
export const GET:RequestHandler=async({url})=>{
 if(['lat','lon','radius'].some(key=>url.searchParams.has(key)))error(400,'La position se transmet en POST, jamais dans l’URL.');
 return boxList(url,null);
};
