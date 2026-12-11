import {error} from '@sveltejs/kit';import type {RequestHandler} from './$types';
import {boxList} from '#lib/server/box-list.ts';
import {nearbyRadiusOptions,type Nearby,type NearbyRadius} from '#lib/types/boxes.ts';
import {parseCoordinates} from '#lib/types/coordinates.ts';
const text=(value:unknown)=>typeof value==='number'||typeof value==='string'?String(value):null;
export const POST:RequestHandler=async({request,url})=>{
 if(['lat','lon','radius'].some(key=>url.searchParams.has(key))||url.searchParams.get('mode')!=='map')error(400,'Filtre de distance invalide.');
 const body:unknown=await request.json().catch(()=>null);
 if(!body||typeof body!=='object'||Array.isArray(body))error(400,'Position ou rayon invalide.');
 const {latitude,longitude,radius}=body as Record<string,unknown>;
 const coordinates=parseCoordinates(text(latitude),text(longitude)),value=typeof radius==='number'||(typeof radius==='string'&&/^\d+$/.test(radius))?Number(radius):NaN;
 if(!coordinates||!(nearbyRadiusOptions as readonly number[]).includes(value))error(400,'Position ou rayon invalide.');
 return boxList(url,{...coordinates,radius:value as NearbyRadius} satisfies Nearby);
};
