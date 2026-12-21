<script lang="ts">
 import CrosshairSimple from 'phosphor-svelte/lib/CrosshairSimpleIcon';
 import {Button,IconButton,Select} from '#lib/components/ui';
 import {nearbyRadiusOptions,radiusLabel,type Nearby,type NearbyRadius} from '#lib/types/boxes.ts';
 import {locateNearby,nearbyState as shared} from '#lib/components/nearby-locate.svelte.ts';

 let {part,nearby,onChange}:{part:'button'|'settings';nearby:Nearby|null;onChange:(nearby:Nearby|null)=>void}=$props();
 let radius=$state<NearbyRadius>(1000);
 const selected=$derived(nearby?.radius??radius);
 const items=nearbyRadiusOptions.map(option=>({value:String(option),label:radiusLabel(option)}));

 function choose(value:string|undefined){
  if(!value)return;
  const next=Number(value) as NearbyRadius;
  radius=next;
  if(nearby)onChange({...nearby,radius:next});
 }
 const run=()=>locateNearby(selected,onChange,!!nearby);
</script>

{#if part==='button'}
 <div class="locate"><IconButton aria-label={nearby?'Actualiser ma position':'Me localiser'} aria-pressed={nearby?'true':'false'} disabled={shared.locating} onclick={run}><CrosshairSimple weight={nearby?'fill':'regular'}/></IconButton></div>
{:else}
 <section class="nearby" aria-labelledby="nearby-title">
  <h3 id="nearby-title">Autour de moi</h3>
  <div class="nearby-row">
   <div class="radius"><Select label="Rayon" value={String(selected)} {items} onValueChange={choose}/></div>
   <Button disabled={shared.locating} onclick={run}><CrosshairSimple/>{nearby?'Actualiser':'Me localiser'}</Button>
   {#if nearby}<Button variant="ghost" onclick={()=>{shared.message='';onChange(null);}}>Désactiver</Button>{/if}
  </div>
  {#if shared.locating}<p role="status">Localisation en cours…</p>
  {:else if nearby}<p role="status">Boîtes dans un rayon de {radiusLabel(nearby.radius)}. Votre position sert à cette recherche et n’est ni enregistrée ni partagée.</p>
  {:else}<p>Votre position sert uniquement à cette recherche : elle n’est ni enregistrée ni partagée.</p>{/if}
  {#if shared.message}<p class="nearby-note" role="alert">{shared.message}</p>{/if}
 </section>
{/if}

<style>
 .locate{position:absolute;z-index:3;top:calc(10px + 2 * var(--map-zoom) + 10px);right:11px}
 .locate :global(.kit-button){background:var(--surface)}
 .locate :global(.kit-button[aria-pressed='true']){border-color:var(--accent);color:var(--accent)}
 .nearby{display:grid;gap:12px;padding-top:16px;border-top:1px solid var(--border)}
 h3{margin:0;font-size:13px;font-weight:500;color:var(--text)}
 .nearby-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
 .radius{min-width:112px}
 .radius :global(.kit-select-trigger){width:100%}
 p{margin:0;font-size:12px;line-height:1.5;color:var(--text-secondary)}
 .nearby-note{color:var(--negative)}
</style>
