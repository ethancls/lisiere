import {error,json} from '@sveltejs/kit';import type {RequestHandler} from './$types';
import {sql} from 'drizzle-orm';
import {boxList} from '#lib/server/box-list.ts';
import {assertTrustedOrigin} from '#lib/server/api-guards.ts';
import {postgres} from '#lib/server/postgres/index.ts';
import {boites} from '#lib/server/postgres/schema.ts';
import {boxCommune} from '#lib/server/postgres/box-commune.ts';
import {parseCoordinates} from '#lib/types/coordinates.ts';
export const GET:RequestHandler=async({url})=>{
 if(['lat','lon','radius'].some(key=>url.searchParams.has(key)))error(400,'La position se transmet en POST, jamais dans l’URL.');
 return boxList(url,null);
};
const reply=(status:number,message:string)=>json({error:message},{status});
export const POST:RequestHandler=async({request,url,locals})=>{
 assertTrustedOrigin(request,url);
 if(!locals.user)return reply(401,'Connexion requise.');
 const body:unknown=await request.json().catch(()=>null);
 if(!body||typeof body!=='object'||Array.isArray(body))return reply(400,'Requête invalide.');
 const f=body as Record<string,unknown>,text=(value:unknown)=>typeof value==='string'||typeof value==='number'?String(value):'';
 const address=text(f.address).trim(),reference=text(f.reference).trim();
 const point=parseCoordinates(text(f.latitude),text(f.longitude));
 if(!address||address.length>120)return reply(400,'Saisissez une adresse de 120 caractères maximum.');
 if(reference.length>50)return reply(400,'La référence ne doit pas dépasser 50 caractères.');
 if(!point)return reply(400,'Saisissez des coordonnées GPS valides.');
 const {latitude,longitude}=point;
 let city;
 try{city=await boxCommune(point);}
 catch{return reply(503,'La commune n’a pas pu être vérifiée. Réessayez dans un instant.');}
 if(!city)return reply(400,'Aucune commune du catalogue pour ce point. Déplacez le repère.');
 try{
  const [created]=await postgres.insert(boites).values({address,refSource:reference||null,communeId:city.id,geom:sql`public.ST_Transform(public.ST_SetSRID(public.ST_MakePoint(${longitude},${latitude}),4326),2154)`}).returning({id:boites.id});
  return json({box:{id:'pg:'+created.id,name:reference||`Boîte #${created.id} — ${city.name}`,address,city:city.name,postalCode:city.postalCode,inseeCode:city.inseeCode,department:city.department,departmentCode:city.departmentCode,latitude,longitude,description:''}},{status:201});
 }catch(e){
  const cause=e instanceof Error&&'cause' in e?e.cause:e;
  if(cause&&typeof cause==='object'&&'code' in cause&&cause.code==='23505')return reply(409,'Une boîte utilise déjà cette référence.');
  console.error('PostgreSQL box insert failed');return reply(503,'La boîte n’a pas pu être enregistrée. Réessayez dans un instant.');
 }
};
