<script lang="ts">
 import ArrowUpRight from 'phosphor-svelte/lib/ArrowUpRightIcon';
 import MapPin from 'phosphor-svelte/lib/MapPinIcon';
 import LoadingSkeleton from '#lib/components/LoadingSkeleton.svelte';
 import {Button} from '#lib/components/ui';
 import {formatDistance,radiusLabel,type Box,type BoxFilters} from '#lib/types/boxes.ts';
 import type {Snippet} from 'svelte';

 export type Snap='peek'|'half'|'full';
 let {boxes,total,loading,error,truncated,filters,filtered,filterCount,selectedId=null,snap=$bindable('half' as Snap),element=$bindable(),compactFilters=false,onSelect,onRetry,detail}:{
  boxes:Box[];total:number;loading:boolean;error:string;truncated:boolean;filters:BoxFilters;filtered:boolean;filterCount:number;selectedId?:string|null;snap?:Snap;element?:HTMLElement;compactFilters?:boolean;onSelect:(box:Box)=>void;onRetry:()=>void;detail?:Snippet
 }=$props();
 const number=new Intl.NumberFormat('fr-FR');
 const next:Record<Snap,Snap>={peek:'half',half:'full',full:'peek'};
 const labels:Record<Snap,string>={peek:'Agrandir la liste',half:'Afficher la liste en plein',full:'Réduire la liste'};
</script>

<section class="map-results" class:has-selection={!!selectedId} class:compact={compactFilters} data-snap={snap} aria-label="Résultats" bind:this={element}>
 <button type="button" class="grab" aria-label={labels[snap]} onclick={()=>snap=next[snap]}><span aria-hidden="true"></span></button>
 <div class="results-heading">
  <h2>{filtered?'Boîtes filtrées':'Dans cette zone'}</h2>
  <span class="count" aria-live="polite">{#if loading&&boxes.length===0}<LoadingSkeleton variant="count" label="Chargement des lieux"/>{:else if error}—{:else}{number.format(total)}{/if}</span>
 </div>
 <div class="results-scroll" aria-busy={loading}>
  {#if loading&&boxes.length===0&&!error}<div aria-hidden="true">{#each Array(5) as _}<LoadingSkeleton variant="list" announce={false}/>{/each}</div>
  {:else if error}<div class="empty-results" role="alert"><p>{error}</p><Button onclick={onRetry}>Réessayer</Button></div>
  {:else}
   {#each boxes as b (b.id)}
    <button class="result-row" data-box={b.id} class:chosen={selectedId===b.id} aria-pressed={selectedId===b.id} onclick={()=>onSelect(b)}>
     <span class="result-pin"><MapPin size={19}/></span>
     <span class="result-text"><strong>{b.name}</strong><span>{b.address} · {b.city}</span>{#if b.distance!=null}<span class="result-distance">À {formatDistance(b.distance)}</span>{/if}</span>
     <ArrowUpRight size={15}/>
    </button>
   {:else}
    <p class="empty-results">{filters.nearby?'Aucune boîte dans un rayon de '+radiusLabel(filters.nearby.radius)+' autour de votre position'+(filterCount>1?' avec ces filtres.':'.'):filtered?'Aucune boîte ne correspond à ces filtres.':'Aucune boîte dans cette zone. Déplacez la carte.'}</p>
   {/each}
   {#if truncated}<p class="empty-results">Affichage limité à 1 000 boîtes. {filtered?'Précisez les filtres pour réduire les résultats.':'Zoomez pour réduire la zone.'}</p>{/if}
  {/if}
 </div>
 {#if detail}{@render detail()}{/if}
</section>

<style>
 .map-results{position:absolute;z-index:4;top:20px;left:20px;width:308px;max-height:calc(100% - 40px);display:flex;flex-direction:column;background:var(--surface);border:1px solid var(--border);border-radius:var(--panel-radius);box-shadow:var(--popover-shadow);overflow:hidden}
 .results-heading{display:flex;align-items:center;gap:8px;padding:16px;border-bottom:1px solid var(--border);flex-shrink:0}
 h2{margin:0;font-size:13px;font-weight:500;letter-spacing:0;flex:1}
 .count{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
 .grab{display:none}
 .results-scroll{overflow:auto;flex:1;min-height:0}
 .map-results.has-selection{width:420px;height:calc(100% - 40px);background:var(--surface-raised)}
 .has-selection .results-heading,.has-selection .results-scroll{display:none}
 .result-row{display:flex;align-items:center;gap:12px;text-align:left;width:100%;min-height:56px;padding:12px 16px;border-bottom:1px solid var(--border)}
 .result-row:last-child{border-bottom:0}
 .result-row.chosen{background:var(--surface-raised)}
 .result-row:hover :global(svg){color:var(--accent)}
 .result-row:focus-visible{outline:var(--focus-ring);outline-offset:-2px}
 .result-pin{display:grid;place-items:center;color:var(--muted)}
 .result-row.chosen .result-pin{color:#ed9b55}
 .result-text{flex:1;min-width:0}
 .result-text strong{display:block;font-size:13px;font-weight:500;line-height:1.5;color:var(--text)}
 .result-text>span{display:block;font-size:12px;color:var(--text-secondary);line-height:1.5;margin-top:2px}
 .result-text>.result-distance{color:var(--accent);font-weight:500}
 .result-row>:global(svg){color:var(--muted);flex-shrink:0}
 .empty-results{display:grid;justify-items:start;gap:8px;margin:0;padding:12px 16px;font-size:13px;color:var(--text-secondary)}
 .empty-results p{margin:0}
 @media(min-width:701px) and (max-width:1100px){.map-results{width:280px;left:16px;top:16px}.map-results.has-selection{width:380px;height:calc(100% - 32px);max-height:calc(100% - 32px)}.map-results.compact .results-scroll{display:none}.map-results.compact .results-heading{border-bottom:0}}
 @media(max-width:700px){
  .map-results{top:auto;bottom:0;left:0;width:100%;max-height:none;height:min(48%,420px);border-width:1px 0 0;border-radius:var(--panel-radius) var(--panel-radius) 0 0;box-shadow:0 -4px 16px #0003;transition:height 200ms ease}
  .map-results.has-selection{width:100%;height:75%}
  .map-results[data-snap='peek']{height:auto}
  .map-results.has-selection[data-snap='peek']{height:auto}
  .map-results.has-selection[data-snap='full']{height:calc(100% - 64px)}
  .map-results[data-snap='full']{height:calc(100% - 64px)}
  .map-results[data-snap='peek'] .results-scroll{display:none}
  .map-results[data-snap='peek'] .results-heading{border-bottom:0}
  .results-heading{padding:4px 16px 12px}
  .grab{display:grid;place-items:center;width:100%;height:44px;flex-shrink:0;padding:0}
  .grab span{width:40px;height:4px;border-radius:99px;background:var(--border)}
  .grab:hover span{background:var(--accent)}
  .grab:focus-visible{outline:var(--focus-ring);outline-offset:-4px;border-radius:var(--panel-radius)}
  .has-selection[data-snap='peek'] :global(.result-detail){flex:0 0 auto}
 }
 @media(prefers-reduced-motion:reduce){.map-results{transition:none}}
</style>
