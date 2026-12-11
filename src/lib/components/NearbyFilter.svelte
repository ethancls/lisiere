<script lang="ts">
 import CrosshairSimple from 'phosphor-svelte/lib/CrosshairSimpleIcon';
 import {nearbyRadiusOptions,radiusLabel,type Nearby,type NearbyRadius} from '#lib/types/boxes.ts';

 let {nearby,onChange}:{nearby:Nearby|null;onChange:(nearby:Nearby|null)=>void}=$props();
 let radius=$state<NearbyRadius>(1000),locating=$state(false),message=$state('');
 const selected=$derived(nearby?.radius??radius);
 const round=(value:number)=>Math.round(value*1e5)/1e5;

 function choose(value:string){
  const next=Number(value) as NearbyRadius;
  radius=next;
  if(nearby)onChange({...nearby,radius:next});
 }

 function locate(){
  if(!navigator.geolocation){
   message='La géolocalisation n’est pas disponible sur cet appareil. Le filtre reste désactivé.';
   if(nearby)onChange(null);
   return;
  }
  locating=true;message='';
  navigator.geolocation.getCurrentPosition(
   position=>{
    locating=false;
    onChange({latitude:round(position.coords.latitude),longitude:round(position.coords.longitude),radius:selected});
   },
   error=>{
    locating=false;
    message=error.code===1
     ?'Localisation refusée par le navigateur. Le filtre reste désactivé ; vous pouvez autoriser la localisation dans les réglages du site.'
     :error.code===3?'La localisation a dépassé le délai. Réessayez.':'Position indisponible. Le filtre reste désactivé.';
    if(nearby)onChange(null);
   },
   {enableHighAccuracy:false,timeout:15000,maximumAge:60000}
  );
 }

 function clear(){message='';onChange(null);}
</script>

<section class="nearby" aria-labelledby="nearby-title">
 <h3 id="nearby-title">Autour de moi</h3>
 <div class="nearby-row">
  <label class="radius">Rayon
   <select class="input" value={String(selected)} onchange={event=>choose(event.currentTarget.value)}>
    {#each nearbyRadiusOptions as option (option)}<option value={String(option)}>{radiusLabel(option)}</option>{/each}
   </select>
  </label>
  <button class="btn" type="button" disabled={locating} onclick={locate}><CrosshairSimple size={18}/>{nearby?'Actualiser ma position':'Me localiser'}</button>
  {#if nearby}<button class="btn" type="button" onclick={clear}>Désactiver</button>{/if}
 </div>
 {#if locating}<p role="status">Localisation en cours…</p>{:else if nearby}<p role="status">Boîtes dans un rayon de {radiusLabel(nearby.radius)}. Votre position sert à cette recherche et n’est ni enregistrée ni partagée.</p>{/if}
 {#if message}<p class="nearby-note" role="alert">{message}</p>{/if}
</section>

<style>
 .nearby{display:grid;gap:8px;padding:12px;border-top:1px solid var(--border)}
 h3{margin:0;font-size:12px;font-weight:500;color:var(--text-secondary)}
 .nearby-row{display:flex;flex-wrap:wrap;align-items:end;gap:8px}
 .radius{display:grid;gap:4px;min-width:0;font-size:12px;color:var(--text-secondary)}
 .input,.btn{min-height:44px;padding:6px 10px;font-size:13px}
 .btn{display:inline-flex;align-items:center;gap:6px}
 .input{border:1px solid var(--field-border)}
 p{margin:0;font-size:12px;color:var(--text-secondary)}
 .nearby-note{color:var(--negative)}
 @media(max-width:700px){.input{font-size:16px}.nearby-row{flex-direction:column;align-items:stretch}.radius{width:100%}.radius select{width:100%}.nearby-row .btn{justify-content:center}}
</style>
