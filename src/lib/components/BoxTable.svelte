<script lang="ts">
 import LoadingSkeleton from './LoadingSkeleton.svelte';
 import MapPin from 'phosphor-svelte/lib/MapPinIcon';
 import ArrowUp from 'phosphor-svelte/lib/ArrowUpIcon';
 import ArrowDown from 'phosphor-svelte/lib/ArrowDownIcon';
 import ArrowsDownUp from 'phosphor-svelte/lib/ArrowsDownUpIcon';
 import {streetOf,type Box} from '#lib/types/boxes.ts';

 export type BoxSort = 'name'|'address'|'city';
 interface Props {
  items: Box[];
  offset: number;
  loading: boolean;
  error: string;
  query: string;
  sort: BoxSort;
  ascending: boolean;
  onSort: (key:BoxSort)=>void;
  onRetry: ()=>void;
 }
 let {items,offset,loading,error,query,sort,ascending,onSort,onRetry}: Props = $props();
 const number=new Intl.NumberFormat('fr-FR');
 const columns:{key:BoxSort;label:string}[]=[{key:'name',label:'Nom'},{key:'address',label:'Adresse'},{key:'city',label:'Commune'}];
 const href=(box:Box)=>'/carte?boite='+box.id.replace(/^pg:/,'');
 const place=(box:Box)=>[box.postalCode,box.city].filter(Boolean).join(' ');
 const emptyText=$derived(query?`Aucune boîte ne correspond à « ${query} ».`:'Aucune boîte à afficher.');
</script>

<div class="box-table" aria-busy={loading}>
 <div class="table-wrap">
  <table>
   <caption class="sr-only">Boîtes à livres</caption>
   <thead><tr>
    {#each columns as column}
     <th scope="col" aria-sort={sort===column.key?(ascending?'ascending':'descending'):'none'}>
      <button type="button" onclick={()=>onSort(column.key)}>{column.label}{#if sort===column.key}{#if ascending}<ArrowUp size={14}/>{:else}<ArrowDown size={14}/>{/if}{:else}<ArrowsDownUp size={14}/>{/if}</button>
     </th>
    {/each}
    <th scope="col" class="action-col"><span class="sr-only">Action</span></th>
   </tr></thead>
   <tbody>
    {#if loading&&items.length===0}
     {#each Array(6) as _}<tr aria-hidden="true"><td><LoadingSkeleton variant="table-name" announce={false}/></td><td><LoadingSkeleton variant="table-address" announce={false}/></td><td><LoadingSkeleton variant="table-city" announce={false}/></td><td><LoadingSkeleton variant="table-action" announce={false}/></td></tr>{/each}
     <tr class="sr-only"><td colspan="4"><span role="status">Chargement des boîtes…</span></td></tr>
    {:else if error}
     <tr><td colspan="4" class="state"><div role="alert">{error} <button type="button" onclick={onRetry}>Réessayer</button></div></td></tr>
    {:else if items.length===0}
     <tr><td colspan="4" class="state">{emptyText}</td></tr>
    {:else}
     {#each items as box,i (box.id)}
      <tr>
       <td><div class="name-cell"><span class="row-number">{number.format(offset+i+1)}</span><strong>{box.name}</strong></div></td>
       <td>{streetOf(box)}</td>
       <td>{place(box)}</td>
       <td class="action-col"><a class="map-link" href={href(box)} aria-label={'Voir '+box.name+' sur la carte'}><MapPin size={18}/><span>Voir sur la carte</span></a></td>
      </tr>
     {/each}
    {/if}
   </tbody>
  </table>
 </div>

 <ul class="cards">
  {#if loading&&items.length===0}
   {#each Array(5) as _}<li class="card-skeleton" aria-hidden="true"><LoadingSkeleton variant="list" announce={false}/></li>{/each}
   <li class="sr-only"><span role="status">Chargement des boîtes…</span></li>
  {:else if error}
   <li class="state" role="alert">{error} <button type="button" onclick={onRetry}>Réessayer</button></li>
  {:else if items.length===0}
   <li class="state">{emptyText}</li>
  {:else}
   {#each items as box (box.id)}
    <li class="box-card">
     <div class="card-text"><strong>{box.name}</strong><span>{streetOf(box)}</span><span>{place(box)}</span></div>
     <a class="map-link" href={href(box)} aria-label={'Voir '+box.name+' sur la carte'}><MapPin size={18}/><span>Voir sur la carte</span></a>
    </li>
   {/each}
  {/if}
 </ul>
</div>

<style>
 .box-table{min-width:0}
 .table-wrap{overflow-x:auto}
 table{width:100%;border-collapse:collapse;text-align:left}
 th{position:sticky;top:0;z-index:1;background:var(--surface);padding:0 20px;height:52px;border-bottom:1px solid var(--border);color:var(--text-secondary);font-size:12px;font-weight:400}
 th button{display:flex;align-items:center;gap:8px;min-height:40px;padding:0;color:inherit;background:none;border:0;font:inherit;cursor:pointer}
 th[aria-sort=ascending],th[aria-sort=descending]{color:var(--text)}
 th button:hover :global(svg){color:var(--accent)}
 td{height:64px;padding:12px 20px;border-bottom:1px solid var(--border);font-size:13px;color:var(--text-secondary);overflow-wrap:anywhere}
 td strong{font-weight:500;color:var(--text)}
 .name-cell{display:flex;align-items:baseline;gap:12px}.name-cell strong{min-width:104px}
 .row-number{flex:none;min-width:32px;color:var(--muted);font-size:12px;font-variant-numeric:tabular-nums}
 .action-col{width:1%;white-space:nowrap}
 .map-link{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:40px;padding:0 12px;border-radius:var(--control-radius);color:var(--text-secondary);font-size:12px;text-decoration:none;white-space:nowrap}
 .map-link:hover{color:var(--accent)}
 .map-link:focus-visible,th button:focus-visible,.state button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
 .state{padding:48px 16px;text-align:center;color:var(--text-secondary);font-size:13px}
 .state button{min-height:40px;padding:0 12px;color:var(--accent);text-decoration:underline;background:none;border:0;font:inherit;cursor:pointer}
 .cards{display:none;list-style:none;margin:0;padding:0}
 .box-card{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px;border-bottom:1px solid var(--border)}
 .card-text{display:flex;flex-direction:column;gap:4px;min-width:0;font-size:13px;line-height:1.5;color:var(--text-secondary);overflow-wrap:anywhere}
 .card-text strong{font-weight:500;color:var(--text)}
 .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
 @media(max-width:767px){
  .table-wrap{display:none}.cards{display:block}
  .box-card{flex-wrap:wrap}
  .map-link{min-height:44px;border:1px solid var(--border)}
  .cards .state{padding:40px 16px}
 }
 @media(prefers-reduced-motion:reduce){*{transition:none!important}}
</style>
