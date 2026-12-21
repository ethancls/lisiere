<script lang="ts">
 import LoadingSkeleton from '#lib/components/LoadingSkeleton.svelte';
 import {onMount,tick,untrack} from 'svelte';
 import {page as route} from '$app/state';import {goto} from '$app/navigation';
 import {explorer,filtersFromUrl,filtersToParams} from '#lib/explorer.svelte.ts';
  import Map from '#lib/components/Map.svelte';import AddBox from '#lib/components/AddBox.svelte';import BookShelf from '#lib/components/BookShelf.svelte';import AboutPanel from '#lib/components/AboutPanel.svelte';
 import PageSizeSelect from '#lib/components/PageSizeSelect.svelte';
 import FavoritesPanel from '#lib/components/FavoritesPanel.svelte';
 import BoxDetail from '#lib/components/BoxDetail.svelte';
 import MapResults,{type Snap} from '#lib/components/MapResults.svelte';
 import MapFilters from '#lib/components/MapFilters.svelte';
 import CaretLeft from 'phosphor-svelte/lib/CaretLeftIcon';import CaretRight from 'phosphor-svelte/lib/CaretRightIcon';
 import {countBoxFilters,emptyBoxFilters,formatDistance,radiusLabel,type Box,type BoxFilters,type BoxPage,type Bounds} from '#lib/types/boxes.ts';
 import MapPin from 'phosphor-svelte/lib/MapPinIcon';import X from 'phosphor-svelte/lib/XIcon';import ArrowUpRight from 'phosphor-svelte/lib/ArrowUpRightIcon';import ArrowsDownUp from 'phosphor-svelte/lib/ArrowsDownUpIcon';
 let {data}=$props();let mounted=$state(false),search=$state(''),focusRequest=$state(0);
 const view=$derived(route.url.pathname==='/carte'?'map':route.url.pathname==='/boites'?'table':route.url.pathname==='/livres'?'books':route.url.pathname==='/favoris'?'favorites':'about');
 let filtersOpen=$state(false),snap=$state<Snap>('half');
 let bounds=$state<Bounds>();let resultsPanel=$state<HTMLElement>();let camera=$state({...explorer.camera});
 let urlSearch=$state(route.url.search);
 let sort=$state<'name'|'city'|'address'>('name'),ascending=$state(true),page=$state(1),pageSize=$state(25),refresh=$state(0);
 let mapData=$state<BoxPage>({items:[],total:0,totalAll:0,page:1,pages:1,pageSize:1000,truncated:false});
 let tableData=$state<BoxPage>({items:[],total:0,totalAll:0,page:1,pages:1,pageSize:25,truncated:false});
 const title=$derived(view==='map'?'Carte':view==='table'?'Boîtes':view==='books'?'Livres':view==='favorites'?'Favoris':'Qui sommes-nous');
 let loading=$state(true),loadError=$state(''),booksTotal=$state<number|null>(null);
 $effect(()=>{explorer.camera={center:camera.center,zoom:camera.zoom};});
 $effect(()=>{const incoming=route.url.search.replace(/^\?/,'');untrack(()=>{if(view==='map'&&incoming!==urlSearch)urlSearch=incoming;});});
 $effect(()=>{explorer.remember(route.url.pathname,view==='map'?urlSearch:route.url.search);});
 const filters=$derived(explorer.filters);let appliedKey=$state(''),fitRequest=$state(0),depositNotice=$state('');
 let lastFitKey='',depositedBoxId:string|null=null;
 const filtered=$derived(countBoxFilters(filters)>0);
 const filterKey=$derived.by(()=>{
  const params=new URLSearchParams();
  if(filters.commune!==null)params.set('commune',String(filters.commune));
  if(filters.department!==null)params.set('department',String(filters.department));
  if(filters.street.trim())params.set('street',filters.street.trim());
  if(filters.books!=='all')params.set('books',filters.books);
  if(filters.title.trim())params.set('title',filters.title.trim());
  if(filters.genre.trim())params.set('genre',filters.genre.trim());
  return params.toString();
 });
 const number=new Intl.NumberFormat('fr-FR');
 const active=$derived(view==='map'?mapData:tableData);
 const current=$derived(explorer.selectedBox);
 const queryKey=$derived(countBoxFilters(filters)?filterKey+'|'+(explorer.filters.nearby?[explorer.filters.nearby.latitude,explorer.filters.nearby.longitude,explorer.filters.nearby.radius].join(','):''):'');
 const visibleBoxes=$derived(appliedKey===queryKey&&!loadError?mapData.items:[]);
 function changeFilters(next:BoxFilters){
  explorer.filters=next;explorer.selectedBox=null;depositNotice='';depositedBoxId=null;
  if(!countBoxFilters(next)){lastFitKey='';fitRequest=0;}
 }
 function order(key:'name'|'city'|'address'){if(sort===key)ascending=!ascending;else{sort=key;ascending=true;}page=1;}
 function locate(box:Box){
  explorer.cache(box);
  if(view==='table'){changeFilters({...emptyBoxFilters});void goto('/carte?boite='+box.id.replace(/^pg:/,''));return;}
  explorer.selectedBox=box;focusRequest++;if(snap==='peek'||snap==='full')snap='half';
  if(view==='map')changeSearch({boite:box.id.replace(/^pg:/,'')});
 }
 async function closeSelected(){
  const id=explorer.selectedBox?.id;
  snap='half';explorer.selectedBox=null;if(view==='map')changeSearch({boite:null});
  await tick();
  if(document.activeElement===document.body)resultsPanel?.querySelector<HTMLElement>(`[data-box="${id}"]`)?.focus();
 }
 function changeSearch(changes:Record<string,string|null>){
  const params=new URLSearchParams(urlSearch);
  for(const [key,value] of Object.entries(changes)){if(value===null||value==='')params.delete(key);else params.set(key,value);}
  urlSearch=params.toString();
 }
 onMount(()=>{
  mounted=true;if(matchMedia('(max-width:700px)').matches&&!explorer.selectedBox&&!new URLSearchParams(urlSearch).get('boite'))snap='peek';
  if(view==='map')explorer.filters={...filtersFromUrl(new URLSearchParams(urlSearch)),nearby:explorer.filters.nearby};
 });
 $effect(()=>{
  if(!mounted||view!=='map')return;
  const params=new URLSearchParams(urlSearch);
  const search=filtersToParams(explorer.filters,params).toString();
  if(search!==urlSearch)urlSearch=search;
 });
 $effect(()=>{
  if(!mounted||view!=='map')return;
  const target=route.url.pathname+(urlSearch?'?'+urlSearch:'');
  void goto(target,{replace:true,shallow:true});
 });
 $effect(()=>{
  if(!mounted||view!=='map')return;
  const id=new URLSearchParams(urlSearch).get('boite');
  if(!id)return;
  const cached=explorer.boxes[id];
  if(cached){explorer.selectedBox=cached;return;}
  if(!/^\d+$/.test(id))return;
  const controller=new AbortController();
  void fetch('/api/boxes/'+id,{signal:controller.signal}).then(async response=>{
   if(!response.ok)return;
   const box:Box=await response.json();
   explorer.cache(box);explorer.selectedBox=box;
  }).catch(()=>{});
  return()=>controller.abort();
 });
 $effect(()=>{
  if(!mounted)return;
  if(view==='books'||view==='favorites'||view==='about')return;
  const mode=view,key=mode==='map'?queryKey:'',nearby=mode==='map'?explorer.filters.nearby:null,region=mode==='map'&&!key?bounds:undefined;
  const q=mode==='table'?search.trim():'',requestedPage=mode==='table'?page:1,size=mode==='table'?pageSize:25;
  const sortKey=mode==='table'?sort:'name',direction=mode==='table'&&!ascending?'desc':'asc',revision=refresh+explorer.refresh;
  void revision;
  if(mode==='map'&&!key&&!region){loading=true;return;}
  const controller=new AbortController();loading=true;loadError='';
  const timer=setTimeout(async()=>{
   const params=new URLSearchParams({mode,q,page:String(requestedPage),pageSize:String(size),sort:sortKey,direction});
   for(const [name,value]of new URLSearchParams(mode==='map'?filterKey:''))params.set(name,value);
   if(mode==='map'&&region)for(const [key,value]of Object.entries(region))params.set(key,String(value));
   try{
    const response=await (nearby
     ?fetch('/api/boxes/nearby?'+params,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({latitude:nearby.latitude,longitude:nearby.longitude,radius:nearby.radius}),signal:controller.signal})
     :fetch('/api/boxes?'+params,{signal:controller.signal}));
    if(controller.signal.aborted)return;
    if(response.status===401){location.href='/connexion?retour='+encodeURIComponent(route.url.pathname+(urlSearch?'?'+urlSearch:''));return;}
    if(!response.ok)throw new Error('Les lieux n’ont pas pu être chargés.');
    const result:BoxPage=await response.json();if(controller.signal.aborted)return;
    if(mode==='map'){
     mapData=result;appliedKey=key;
     if(key&&key!==lastFitKey){lastFitKey=key;if(result.items.length)fitRequest++;}
     if(key&&explorer.selectedBox&&!result.items.some(box=>box.id===explorer.selectedBox?.id)){
      if(depositedBoxId===explorer.selectedBox.id)depositNotice='Livre ajouté. Cette boîte ne correspond plus aux filtres.';
      explorer.selectedBox=null;
     }
     depositedBoxId=null;
    }else tableData=result;
   }catch(e){if(!controller.signal.aborted)loadError=e instanceof Error?e.message:'Chargement indisponible.';}
   finally{if(!controller.signal.aborted)loading=false;}
  },200);
  return()=>{clearTimeout(timer);controller.abort();};
 });
</script>
<svelte:head><title>CLAP | {title}</title></svelte:head>
<main class="home">
<h1 class="sr-only">{title}</h1>
 {#if view==='map'&&depositNotice&&!current}<div class="home-success" role="status">{depositNotice}</div>{/if}
 <div class="home-content" class:table-view={view==='table'}>
 {#if view==='map'}
  <Map boxes={visibleBoxes} active={loadError?null:current} onSelect={locate} {focusRequest} fitRequest={filtered?fitRequest:0} panel={resultsPanel} bind:camera onBounds={value=>bounds=value}/>
  <MapFilters filters={explorer.filters} onChange={changeFilters} total={mapData.total} bind:open={filtersOpen}/>
  <MapResults bind:element={resultsPanel} bind:snap boxes={loadError?[]:mapData.items} total={mapData.total} {loading} error={loadError} truncated={mapData.truncated} {filters} {filtered} filterCount={countBoxFilters(filters)} selectedId={current?.id??null} compactFilters={filtersOpen} onSelect={locate} onRetry={()=>refresh++}>
   {#snippet detail()}{#if current}<BoxDetail box={current} signedIn={!!data.user} compact={snap==='peek'} onClose={closeSelected} onRecenter={()=>locate(current)} onDeposited={()=>{depositedBoxId=current.id;refresh++;}}/>{/if}{/snippet}
  </MapResults>
 {:else if view==='table'}
  <div class="table-tools"><input type="search" aria-label="Filtrer les boîtes du tableau" placeholder="Filtrer par nom, adresse ou ville" bind:value={search} oninput={()=>page=1}/></div>
  <div class="home-table-scroll"><table class="home-table"><caption class="sr-only">Boîtes à livres</caption><thead><tr>{#each [{key:'name',label:'Nom'},{key:'address',label:'Adresse'},{key:'city',label:'Ville'}] as column}<th scope="col" aria-sort={sort===column.key?(ascending?'ascending':'descending'):'none'}><button onclick={()=>order(column.key as 'name'|'city'|'address')}>{column.label}<ArrowsDownUp size={14}/></button></th>{/each}<th scope="col"><span class="sr-only">Action</span></th></tr></thead><tbody aria-busy={loading}>{#if loading}{#each Array(6) as _}<tr aria-hidden="true"><td><LoadingSkeleton variant="table-name" announce={false}/></td><td><LoadingSkeleton variant="table-address" announce={false}/></td><td><LoadingSkeleton variant="table-city" announce={false}/></td><td><LoadingSkeleton variant="table-action" announce={false}/></td></tr>{/each}<tr class="sr-only"><td colspan="4"><span role="status">Chargement des lieux…</span></td></tr>{:else if loadError}<tr><td colspan="4" class="table-empty"><div role="alert">{loadError} <button onclick={()=>refresh++}>Réessayer</button></div></td></tr>{:else}{#each tableData.items as b,i}<tr><td><span class="row-number">{number.format((tableData.page-1)*tableData.pageSize+i+1)}</span><strong>{b.name}</strong></td><td>{b.address}</td><td>{b.city}</td><td><button class="table-map-link" aria-label={'Localiser '+b.name} onclick={()=>locate(b)}><MapPin size={18}/><span>Localiser</span></button></td></tr>{:else}<tr><td colspan="4" class="table-empty">Aucun résultat. Essayez une autre recherche.</td></tr>{/each}{/if}</tbody></table></div>
  <div class="table-pagination"><div class="page-size-control"><span>Lignes par page</span><PageSizeSelect value={pageSize} disabled={loading} onChange={value=>{pageSize=value;page=1;}}/></div><span class="page-range" aria-live="polite">{tableData.total===0?'0 résultat':`${number.format((tableData.page-1)*tableData.pageSize+1)}–${number.format(Math.min(tableData.page*tableData.pageSize,tableData.total))} sur ${number.format(tableData.total)}`}</span><nav class="page-navigation" aria-label="Pagination du tableau"><button class="btn" disabled={loading||tableData.page<=1} onclick={()=>page=tableData.page-1}><CaretLeft size={16}/><span>Précédent</span></button><span>{number.format(tableData.page)} / {number.format(tableData.pages)}</span><button class="btn" disabled={loading||tableData.page>=tableData.pages} onclick={()=>page=tableData.page+1}><span>Suivant</span><CaretRight size={16}/></button></nav></div>
 {:else if view==='books'}
  <section class="books-panel" aria-label="Livres des boîtes"><BookShelf bind:total={booksTotal} canFavorite={!!data.user}/></section>
 {:else if view==='favorites'}
  <FavoritesPanel onUnread={count=>explorer.unread=count}/>
 {:else}
  <AboutPanel/>
 {/if}
 </div>

</main>
<style>
 .table-tools{padding:12px 24px;border-bottom:1px solid var(--border)}.table-tools input{width:100%;max-width:420px;height:var(--control-h-md);padding:0 12px;border:1px solid var(--field-border);border-radius:var(--control-radius);background:var(--field);color:var(--text);font:inherit;font-size:14px}.table-tools input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
 @media(max-width:700px){.table-tools{padding:12px}.table-tools input{height:var(--control-h-lg);max-width:none;font-size:16px}}
 .home{flex:1;min-height:0;display:flex;flex-direction:column;background:var(--page);color:var(--text);padding:0}





 .home-content{--map-zoom:40px;position:relative;flex:1;min-height:0;border:0;border-top:1px solid var(--border);border-radius:0;overflow:hidden;background:var(--surface)}
 .home-success{padding:8px 24px 16px;font-size:13px;color:var(--positive)}
 .table-view{display:flex;flex-direction:column}.home-table-scroll{flex:1;min-height:0;overflow:auto}.home-table{width:100%;border-collapse:collapse;white-space:nowrap;text-align:left}.home-table th{position:sticky;top:0;background:var(--surface);z-index:1;padding:0 20px;height:52px;border-bottom:1px solid var(--border);color:var(--text-secondary);font-size:12px;font-weight:400;text-transform:none;letter-spacing:0}.home-table th button{display:flex;align-items:center;gap:12px;padding:12px 0;color:inherit}.home-table th[aria-sort=ascending],.home-table th[aria-sort=descending]{color:var(--text)}.home-table td{height:72px;padding:16px 20px;border-bottom:1px solid var(--border);font-size:13px;color:var(--text-secondary)}.home-table td strong{font-weight:500;color:var(--text)}.home-table th button:hover :global(svg){color:var(--accent)}.row-number{display:inline-block;color:var(--muted);font-size:12px;font-variant-numeric:tabular-nums;margin-right:20px;min-width:16px}.table-map-link{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--text-secondary);padding:8px}.table-map-link:hover :global(svg){color:var(--accent)}.home-table .table-empty{height:160px;text-align:center}
 .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}.home :focus-visible{outline:2px solid var(--accent);outline-offset:3px}
  @media(max-width:700px){.home-content{--map-zoom:44px}.home-table th,.home-table td{padding-left:16px;padding-right:16px}.home-table td{height:64px}.row-number{margin-right:12px}}

 .table-pagination{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px 24px;border-top:1px solid var(--border);font-size:12px;color:var(--text-secondary);font-variant-numeric:tabular-nums}
 .page-size-control,.page-navigation{display:flex;align-items:center;gap:12px;margin:0}.page-range{white-space:nowrap}.page-navigation>span{min-width:48px;text-align:center}.page-navigation button{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:40px;padding:8px 12px;border:1px solid var(--border);border-radius:var(--control-radius);background:transparent;font-size:12px;font-weight:400;line-height:20px;color:var(--text-secondary);box-shadow:none}.page-navigation button:hover:not(:disabled) :global(svg){color:var(--accent)}.page-navigation button:disabled{cursor:default;opacity:.4}

 .table-empty button{color:var(--accent);text-decoration:underline;padding:8px}.home-content{isolation:isolate}.books-panel{position:absolute;inset:0;overflow:auto;padding:0 16px;background:var(--surface)}
 @media(max-width:700px){.table-pagination{flex-wrap:wrap;padding:12px;gap:12px}.page-navigation{width:100%;justify-content:space-between}.page-size-control{gap:8px}.page-range{margin-left:auto}}
 @media(max-width:380px){.page-navigation{gap:8px}.page-navigation button{padding:8px}}
</style>
