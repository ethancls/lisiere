import {json,error} from '@sveltejs/kit';import type {RequestHandler} from './$types';
const searchUrl='https://api-adresse.data.gouv.fr/search/',reverseUrl='https://api-adresse.data.gouv.fr/reverse/';
const search=async(url:URL)=>{const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),6000);
 try{const response=await fetch(url,{signal:controller.signal,headers:{accept:'application/json'}});if(!response.ok)throw Error();return await response.json();}
 finally{clearTimeout(timer);}};
export const GET:RequestHandler=async({locals,url:origin,fetch})=>{
 if(!locals.user)error(401,'Connexion requise.');
 const q=(origin.searchParams.get('q')??'').trim(),cityCode=(origin.searchParams.get('cityCode')??'').trim(),lat=Number(origin.searchParams.get('lat')),lon=Number(origin.searchParams.get('lon'));
 if(q.length>200)error(400,'Recherche d’adresse trop longue.');
 const url=new URL(q?searchUrl:reverseUrl);
 if(q)url.searchParams.set('q',q);
 else if(Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=85.051128&&Math.abs(lon)<=180){url.searchParams.set('lat',String(lat));url.searchParams.set('lon',String(lon));}
 else error(400,'Saisissez une adresse à rechercher.');
 if(q&&/^[0-9A-Za-z]{5}$/.test(cityCode))url.searchParams.set('citycode',cityCode);
 url.searchParams.set('limit','5');
 try{
  const data=await search(url);
  const items=(Array.isArray(data?.features)?data.features:[]).map((feature:any)=>{const properties=feature?.properties,coordinates=feature?.geometry?.coordinates;return {label:String(properties?.label??''),name:String(properties?.name??''),latitude:Number(coordinates?.[1]),longitude:Number(coordinates?.[0])};}).filter((item:any)=>item.label&&item.name&&Number.isFinite(item.latitude)&&Number.isFinite(item.longitude));
  return json(items,{headers:{'Cache-Control':'private, max-age=60'}});
 }catch{error(502,'Suggestion d’adresse indisponible.');}
};
