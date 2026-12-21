<script lang="ts">
 import {onMount,tick,untrack} from 'svelte';
 import {page as route} from '$app/state';import {goto} from '$app/navigation';
 import {explorer,filtersFromUrl,filtersToParams} from '#lib/explorer.svelte.ts';
  import Map from '#lib/components/Map.svelte';import AboutPanel from '#lib/components/AboutPanel.svelte';
 import BoxDetail from '#lib/components/BoxDetail.svelte';
 import MapResults,{type Snap} from '#lib/components/MapResults.svelte';
 import MapFilters from '#lib/components/MapFilters.svelte';
 import {countBoxFilters,emptyBoxFilters,type Box,type BoxFilters,type BoxPage,type Bounds} from '#lib/types/boxes.ts';
  let {data}=$props();let mounted=$state(false),focusRequest=$state(0);
 const view=$derived(route.url.pathname==='/carte'?'map':'about');
 let filtersOpen=$state(false),snap=$state<Snap>('half');
 let bounds=$state<Bounds>();let resultsPanel=$state<HTMLElement>();let camera=$state({...explorer.camera});
 let urlSearch=$state(route.url.search);
 let refresh=$state(0);
 let mapData=$state<BoxPage>({items:[],total:0,totalAll:0,page:1,pages:1,pageSize:1000,truncated:false});
 const title=$derived(view==='map'?'Carte':'Qui sommes-nous');
 let loading=$state(true),loadError=$state('');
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
 const current=$derived(explorer.selectedBox);
 const queryKey=$derived(countBoxFilters(filters)?filterKey+'|'+(explorer.filters.nearby?[explorer.filters.nearby.latitude,explorer.filters.nearby.longitude,explorer.filters.nearby.radius].join(','):''):'');
 const visibleBoxes=$derived(appliedKey===queryKey&&!loadError?mapData.items:[]);
 function changeFilters(next:BoxFilters){
  explorer.filters=next;explorer.selectedBox=null;depositNotice='';depositedBoxId=null;
  if(!countBoxFilters(next)){lastFitKey='';fitRequest=0;}
 }
 function locate(box:Box){
  explorer.cache(box);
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
  if(view!=='map')return;
  const key=queryKey,nearby=explorer.filters.nearby,region=!key?bounds:undefined;
  const revision=refresh+explorer.refresh;
  void revision;
  if(!key&&!region){loading=true;return;}
  const controller=new AbortController();loading=true;loadError='';
  const timer=setTimeout(async()=>{
   const params=new URLSearchParams({mode:'map',q:'',page:'1',pageSize:'25',sort:'name',direction:'asc'});
   for(const [name,value]of new URLSearchParams(filterKey))params.set(name,value);
   if(region)for(const [key,value]of Object.entries(region))params.set(key,String(value));
   try{
    const response=await (nearby
     ?fetch('/api/boxes/nearby?'+params,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({latitude:nearby.latitude,longitude:nearby.longitude,radius:nearby.radius}),signal:controller.signal})
     :fetch('/api/boxes?'+params,{signal:controller.signal}));
    if(controller.signal.aborted)return;
    if(response.status===401){location.href='/connexion?retour='+encodeURIComponent(route.url.pathname+(urlSearch?'?'+urlSearch:''));return;}
    if(!response.ok)throw new Error('Les lieux n’ont pas pu être chargés.');
    const result:BoxPage=await response.json();if(controller.signal.aborted)return;
    mapData=result;appliedKey=key;
    if(key&&key!==lastFitKey){lastFitKey=key;if(result.items.length)fitRequest++;}
    if(key&&explorer.selectedBox&&!result.items.some(box=>box.id===explorer.selectedBox?.id)){
     if(depositedBoxId===explorer.selectedBox.id)depositNotice='Livre ajouté. Cette boîte ne correspond plus aux filtres.';
     explorer.selectedBox=null;
    }
    depositedBoxId=null;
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
 <div class="home-content">
 {#if view==='map'}
  <Map boxes={visibleBoxes} active={loadError?null:current} onSelect={locate} {focusRequest} fitRequest={filtered?fitRequest:0} panel={resultsPanel} bind:camera onBounds={value=>bounds=value}/>
  <MapFilters filters={explorer.filters} onChange={changeFilters} total={mapData.total} bind:open={filtersOpen}/>
  <MapResults bind:element={resultsPanel} bind:snap boxes={loadError?[]:mapData.items} total={mapData.total} {loading} error={loadError} truncated={mapData.truncated} {filters} {filtered} filterCount={countBoxFilters(filters)} selectedId={current?.id??null} compactFilters={filtersOpen} onSelect={locate} onRetry={()=>refresh++}>
   {#snippet detail()}{#if current}<BoxDetail box={current} signedIn={!!data.user} compact={snap==='peek'} onClose={closeSelected} onRecenter={()=>locate(current)} onDeposited={()=>{depositedBoxId=current.id;refresh++;}}/>{/if}{/snippet}
  </MapResults>
 {:else}
  <AboutPanel/>
 {/if}
 </div>

</main>
<style>
 .home{flex:1;min-height:0;display:flex;flex-direction:column;background:var(--page);color:var(--text);padding:0}
 .home-content{--map-zoom:40px;position:relative;isolation:isolate;flex:1;min-height:0;border:0;border-top:1px solid var(--border);border-radius:0;overflow:hidden;background:var(--surface)}
 .home-success{padding:8px 24px 16px;font-size:13px;color:var(--positive)}
 .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}.home :focus-visible{outline:2px solid var(--accent);outline-offset:3px}
 @media(max-width:700px){.home-content{--map-zoom:44px}}
</style>
