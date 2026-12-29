<script lang="ts">
 import FunnelSimple from 'phosphor-svelte/lib/FunnelSimpleIcon';
 import {Button,Chip,Combobox,Field,Segmented,Select,Sheet,TextInput} from '#lib/components/ui';
 import NearbyFilter from '#lib/components/NearbyFilter.svelte';
 import {bookGenres,maxBookGenreLength,maxBookTitleLength} from '#lib/types/books.ts';
 import {countBoxFilters,emptyBoxFilters,maxStreetLength,radiusLabel,type BoxFilters,type FilterCommune} from '#lib/types/boxes.ts';

 let {filters,onChange,total=0,compact=false,list=false,open=$bindable(false)}:{filters:BoxFilters;onChange:(filters:BoxFilters)=>void;total?:number;compact?:boolean;list?:boolean;open?:boolean}=$props();
 let options=$state<FilterCommune[]|null>(null),failed=$state(false),retry=$state(0),mobile=$state(false);
 let trigger=$state<HTMLElement>(),panel=$state<HTMLElement>();
 const count=$derived(countBoxFilters(filters));
 const departments=$derived([...new Map((options??[]).flatMap(({department:d})=>d?[[d.id,d] as const]:[])).values()].sort((a,b)=>a.code.localeCompare(b.code,'fr',{numeric:true})));
 const communes=$derived((options??[]).filter(item=>filters.department===null||item.department?.id===filters.department));
 const departmentItems=$derived([{value:'all',label:'Tous les départements'},...departments.map(item=>({value:String(item.id),label:item.code+' · '+item.name}))]);
 const communeItems=$derived([{value:'all',label:'Toutes les communes'},...communes.map(item=>({value:String(item.id),label:item.name+' · '+item.postalCode}))]);
 const genreItems=[{value:'all',label:'Tous les genres'},...bookGenres.map(genre=>({value:genre,label:genre}))];
 const bookItems=[{value:'all',label:'Toutes'},{value:'with',label:'Avec'},{value:'without',label:'Sans'}];
 const chips=$derived.by(()=>{
  const list:{key:string;label:string;clear:Partial<BoxFilters>}[]=[];
  const department=departments.find(item=>item.id===filters.department),commune=options?.find(item=>item.id===filters.commune);
  if(filters.department!==null)list.push({key:'department',label:department?department.name+' ('+department.code+')':'Département',clear:{department:null,commune:null}});
  if(filters.commune!==null)list.push({key:'commune',label:commune?.name??'Commune',clear:{commune:null}});
  if(filters.street.trim())list.push({key:'street',label:'Rue : '+filters.street.trim(),clear:{street:''}});
  if(filters.title.trim())list.push({key:'title',label:'Titre : '+filters.title.trim(),clear:{title:''}});
  if(filters.genre.trim())list.push({key:'genre',label:filters.genre.trim(),clear:{genre:''}});
  if(filters.books!=='all')list.push({key:'books',label:filters.books==='with'?'Avec des livres':'Sans livre',clear:{books:'all'}});
  if(filters.nearby)list.push({key:'nearby',label:'À moins de '+radiusLabel(filters.nearby.radius),clear:{nearby:null}});
  return list;
 });

 $effect(()=>{
  const query=matchMedia('(max-width:700px)');
  const sync=()=>mobile=query.matches;
  sync();query.addEventListener('change',sync);
  return()=>query.removeEventListener('change',sync);
 });
 $effect(()=>{
  if(options||(!open&&filters.department===null&&filters.commune===null))return;
  void retry;
  const controller=new AbortController();
  failed=false;
  void fetch('/api/communes',{signal:controller.signal}).then(async response=>{
   if(!response.ok)throw new Error();
   const data:FilterCommune[]=await response.json();
   if(!controller.signal.aborted)options=data;
  }).catch(()=>{if(!controller.signal.aborted)failed=true;});
  return()=>controller.abort();
 });
 $effect(()=>{
  if(!open||mobile)return;
  const onKey=(event:KeyboardEvent)=>{
   if(event.key!=='Escape'||document.querySelector('.kit-select-content,.kit-combobox-content'))return;
   open=false;trigger?.querySelector('button')?.focus();
  };
  const onPointer=(event:PointerEvent)=>{
   const target=event.target as HTMLElement;
   if(panel?.contains(target)||trigger?.contains(target)||target.closest('.kit-select-content,.kit-combobox-content'))return;
   open=false;
  };
  window.addEventListener('keydown',onKey);window.addEventListener('pointerdown',onPointer);
  return()=>{window.removeEventListener('keydown',onKey);window.removeEventListener('pointerdown',onPointer);};
 });

 function changeDepartment(value:string|undefined){
  const department=value&&value!=='all'?Number(value):null;
  const commune=department!==null&&options?.find(item=>item.id===filters.commune)?.department?.id!==department?null:filters.commune;
  onChange({...filters,department,commune});
 }
 const pick=(value:string|undefined)=>value&&value!=='all'?Number(value):null;
</script>

{#snippet fields()}
 <div class="fields">
  <Field label="Département">{#snippet children()}<Select label="Département" size="lg" disabled={!options} value={filters.department===null?'all':String(filters.department)} items={departmentItems} onValueChange={changeDepartment}/>{/snippet}</Field>
  <Field label="Commune">{#snippet children()}<Combobox label="Commune" size="lg" disabled={!options} placeholder="Rechercher une commune" value={filters.commune===null?'all':String(filters.commune)} items={communeItems} emptyText="Aucune commune" onValueChange={value=>onChange({...filters,commune:pick(value)})}/>{/snippet}</Field>
  {#if !list}<Field label="Nom de rue">{#snippet children({id})}<TextInput {id} value={filters.street} maxlength={maxStreetLength} placeholder="Ex. République" oninput={event=>onChange({...filters,street:event.currentTarget.value})}/>{/snippet}</Field>{/if}
  <Field label="Livres dans les boîtes">{#snippet children()}<Segmented label="Livres dans les boîtes" value={filters.books} items={bookItems} onValueChange={value=>onChange({...filters,books:value as BoxFilters['books']})}/>{/snippet}</Field>
  {#if !list}<Field label="Titre du livre">{#snippet children({id})}<TextInput {id} value={filters.title} maxlength={maxBookTitleLength} placeholder="Ex. Le Petit Prince" oninput={event=>onChange({...filters,title:event.currentTarget.value})}/>{/snippet}</Field>
  <Field label="Genre du livre">{#snippet children()}<Select label="Genre du livre" size="lg" value={filters.genre.trim()||'all'} items={genreItems} onValueChange={value=>onChange({...filters,genre:value&&value!=='all'?value.slice(0,maxBookGenreLength):''})}/>{/snippet}</Field>
  {#if filters.books==='without'&&(filters.title.trim()||filters.genre.trim())}<p class="note" role="status">Une boîte sans livre ne peut pas correspondre à un titre ou à un genre.</p>{/if}
  <NearbyFilter part="settings" nearby={filters.nearby} onChange={nearby=>onChange({...filters,nearby})}/>{/if}
  {#if failed}<p class="note" role="alert">Les communes et départements n’ont pas pu être chargés. <button type="button" class="link" onclick={()=>retry++}>Réessayer</button></p>
  {:else if !options}<p class="note" role="status">Chargement des communes et départements…</p>{/if}
 </div>
{/snippet}

{#snippet reset()}<Button disabled={!count} onclick={()=>onChange({...emptyBoxFilters})}>Réinitialiser</Button>{/snippet}

<div class="filter-trigger" class:list bind:this={trigger}>
 <Button variant="primary" size={list?'lg':'md'} data-boxes-filters={list?'':undefined} aria-haspopup="dialog" aria-expanded={open} onclick={()=>open=!open}><FunnelSimple/>Filtres{#if count}<span class="badge" aria-label={count+(count===1?' filtre actif':' filtres actifs')}>{count}</span>{/if}</Button>
</div>
{#if !list}<NearbyFilter part="button" nearby={filters.nearby} onChange={nearby=>onChange({...filters,nearby})}/>{/if}

{#if chips.length&&!(open&&!mobile)}
 <ul class="chips" class:compact class:list aria-label="Filtres actifs">
  {#each chips as chip (chip.key)}<li><Chip label={chip.label} onRemove={()=>onChange({...filters,...chip.clear})}/></li>{/each}
 </ul>
{/if}

{#if mobile}
 <Sheet bind:open title="Filtres" description={list?'Affinez la liste des boîtes.':'Affinez les boîtes affichées sur la carte.'}>
  {@render fields()}
  {#snippet footer()}{@render reset()}<Button variant="primary" onclick={()=>open=false}>Voir {total} boîte{total===1?'':'s'}</Button>{/snippet}
 </Sheet>
{:else if open}
 <div class="filter-panel" class:list role="dialog" aria-label={list?'Filtres des boîtes':'Filtres de la carte'} bind:this={panel}>
  <div class="panel-scroll">{@render fields()}</div>
  <div class="panel-foot">{@render reset()}<Button onclick={()=>{open=false;trigger?.querySelector('button')?.focus();}}>Fermer</Button></div>
 </div>
{/if}

<style>
 .filter-trigger{position:absolute;z-index:3;top:10px;right:calc(12px + var(--map-zoom) + 8px)}
 .badge{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 6px;border-radius:99px;background:var(--on-action);color:var(--action);font-size:12px;line-height:1;font-variant-numeric:tabular-nums}
 @media(hover:hover){
  .filter-trigger:not(.list) :global(.kit-button[data-variant]:hover:not(:disabled)){background:var(--page)}
  :global(.kit-button:hover:not(:disabled)) .badge{background:var(--action);color:var(--on-action)}
 }
 .chips{position:absolute;z-index:3;top:calc(10px + var(--map-zoom) + 8px);right:calc(12px + var(--map-zoom) + 8px);display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px;max-width:calc(100% - 20px - var(--map-zoom) - 8px - 340px);margin:0;padding:0;list-style:none}
 .chips li{max-width:100%;min-width:0}
 .chips :global(.chip){background:var(--surface);border-color:var(--card-line)}
 .filter-panel{position:absolute;z-index:5;top:calc(10px + var(--map-zoom) + 8px);right:calc(12px + var(--map-zoom) + 8px);display:flex;flex-direction:column;width:360px;max-width:calc(100% - 32px);max-height:calc(100% - var(--map-zoom) - 40px);background:var(--surface);border:1px solid var(--border);border-radius:var(--panel-radius);box-shadow:var(--popover-shadow)}
 .panel-scroll{flex:1;min-height:0;overflow:auto;padding:16px}
 .panel-foot{display:flex;justify-content:space-between;gap:8px;padding:12px 16px;border-top:1px solid var(--border);background:var(--surface);border-radius:0 0 var(--panel-radius) var(--panel-radius)}
 .fields{display:grid;gap:16px}
 .fields :global(.kit-select-trigger){width:100%}
 .fields :global(.segmented button){height:var(--control-h-md)}
 .note{margin:0;font-size:12px;line-height:1.5;color:var(--text-secondary)}
 .link{color:var(--accent);text-decoration:underline;min-height:24px}
 :global(body:has(.kit-sheet-shell) .kit-select-content),:global(body:has(.kit-sheet-shell) .kit-combobox-content){z-index:100}
 .filter-trigger.list{position:static}
 .chips.list{position:static;justify-content:flex-start;max-width:100%}
 .filter-panel.list{top:calc(100% + 8px);left:0;right:auto;max-width:100%;max-height:min(440px,60svh)}
 @media(max-width:700px){.fields :global(.segmented button){height:var(--control-h-lg)}.chips{max-width:calc(100% - 20px - var(--map-zoom) - 8px);flex-wrap:nowrap;justify-content:flex-start;overflow-x:auto;padding-bottom:2px}.chips li{flex-shrink:0}}
 @media(max-width:1100px) and (min-width:701px){.chips{max-width:calc(100% - 20px - var(--map-zoom) - 8px - 300px)}}
</style>
