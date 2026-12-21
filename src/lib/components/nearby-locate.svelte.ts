import {toast} from '#lib/components/ui';
 import type {Nearby,NearbyRadius} from '#lib/types/boxes.ts';

 export const nearbyState=$state({locating:false,message:''});
 const round=(value:number)=>Math.round(value*1e5)/1e5;

 export function locateNearby(radius:NearbyRadius,onChange:(nearby:Nearby|null)=>void,active:boolean){
  const fail=(text:string)=>{nearbyState.locating=false;nearbyState.message=text;toast(text);if(active)onChange(null);};
  if(!navigator.geolocation){fail('La géolocalisation n’est pas disponible sur cet appareil. Le filtre reste désactivé.');return;}
  nearbyState.locating=true;nearbyState.message='';
  navigator.geolocation.getCurrentPosition(
   position=>{nearbyState.locating=false;onChange({latitude:round(position.coords.latitude),longitude:round(position.coords.longitude),radius});},
   error=>fail(error.code===1
    ?'Localisation refusée par le navigateur. Vous pouvez l’autoriser dans les réglages du site.'
    :error.code===3?'La localisation a dépassé le délai. Réessayez.':'Position indisponible. Le filtre reste désactivé.'),
   {enableHighAccuracy:false,timeout:15000,maximumAge:60000}
  );
 }
