<script lang="ts">
 import ArrowUpRight from 'phosphor-svelte/lib/ArrowUpRightIcon';
 import MapPin from 'phosphor-svelte/lib/MapPinIcon';
 import X from 'phosphor-svelte/lib/XIcon';
 import BoxBooks from '#lib/components/BoxBooks.svelte';
 import FavoriteButton from '#lib/components/FavoriteButton.svelte';
 import {Button,IconButton} from '#lib/components/ui';
 import {formatDistance,streetOf,type Box} from '#lib/types/boxes.ts';

 let {box,signedIn,compact=false,onClose,onRecenter,onDeposited}:{box:Box;signedIn:boolean;compact?:boolean;onClose:()=>void;onRecenter:()=>void;onDeposited:()=>void}=$props();
 const street=$derived(streetOf(box));
 $effect(()=>{
  const onKey=(event:KeyboardEvent)=>{
   if(event.key!=='Escape'||event.defaultPrevented)return;
   if((event.target as HTMLElement).closest?.('input,textarea,select,[role=combobox]'))return;
   if([...document.querySelectorAll('[role=dialog],[role=alertdialog],[role=menu],.kit-select-content,.kit-combobox-content')].some(layer=>layer.checkVisibility({visibilityProperty:true})))return;
   onClose();
  };
  window.addEventListener('keydown',onKey,true);
  return()=>window.removeEventListener('keydown',onKey,true);
 });
 const itinerary=$derived('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(box.latitude+','+box.longitude));
</script>

<article class="result-detail" aria-label={'Fiche : '+box.name}>
 <header><div class="title"><p class="eyebrow">Détail de la boîte</p><h2>{box.name}</h2></div><IconButton variant="ghost" aria-label="Fermer la fiche" onclick={onClose}><X/></IconButton></header>
 {#if !compact}
  <div class="detail-body">
   {#if box.description}<p class="description">{box.description}</p>{/if}
   <address class="detail-address">{street}<br/>{box.postalCode} {box.city}</address>
   {#if box.department}<p class="meta">{box.department}{box.departmentCode?' · '+box.departmentCode:''}</p>{/if}
   {#if box.distance!=null}<p class="meta distance">À {formatDistance(box.distance)} de votre position</p>{/if}
   <div class="actions">
    <Button href={itinerary} target="_blank" rel="noopener noreferrer"><ArrowUpRight/>Itinéraire</Button>
    <Button onclick={onRecenter}><MapPin/>Recentrer</Button>
    {#if signedIn}{#key box.id}<FavoriteButton type="boite" cible={box.id.replace(/^pg:/,'')} label={box.name}/>{/key}{/if}
   </div>
   {#key box.id}<BoxBooks boxId={box.id} boxName={box.name} canFavorite={signedIn} {onDeposited} onRemoved={onDeposited}/>{/key}
  </div>
 {/if}
</article>

<style>
 .result-detail{display:flex;flex-direction:column;min-height:0;flex:1}
 .result-detail{background:var(--surface-raised);border-top:3px solid var(--accent)}
 header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:16px 12px 12px 20px;flex-shrink:0}
 .title{min-width:0}
 header .eyebrow{margin:0 0 4px;color:var(--accent);font-size:11px;line-height:16px;letter-spacing:1px;text-transform:uppercase}
 h2{margin:0;font-size:18px;font-weight:600;line-height:1.35;letter-spacing:-.2px;overflow-wrap:anywhere}
 .detail-body{flex:1;min-height:0;overflow:auto;padding:0 20px 20px}
 .detail-body :global(.box-books){border:1px solid var(--border);border-radius:var(--panel-radius);background:var(--surface);padding:16px}
 p,address{margin:0 0 8px;font-size:13px;line-height:1.6;color:var(--text-secondary);font-style:normal}
 .detail-address{color:var(--text)}
 .meta{color:var(--muted);font-size:12px}
 .distance{color:var(--accent);font-weight:500}
 .actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:12px 0 16px}
 .actions :global(.favorite-control){margin:0}
 .actions :global(.favorite-button){min-height:var(--control-h-md)}
 @media(max-width:700px){.actions :global(.favorite-button){min-height:var(--control-h-lg)}}
</style>
