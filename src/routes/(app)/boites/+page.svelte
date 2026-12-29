<script lang="ts">
 import ListPage from '#lib/components/ListPage.svelte';
 import LoadingSkeleton from '#lib/components/LoadingSkeleton.svelte';
 import {Button,Chip,Select} from '#lib/components/ui';
 import MapFilters from '#lib/components/MapFilters.svelte';
 import {explorer,filtersFromUrl} from '#lib/explorer.svelte.ts';
 import {page as route} from '$app/state';
 import {goto} from '$app/navigation';
 import MapPin from 'phosphor-svelte/lib/MapPinIcon';
 import {countBoxFilters,emptyBoxFilters,streetOf,type Box,type BoxFilters,type BoxPage} from '#lib/types/boxes.ts';

 const sorts:Record<string,{label:string;sort:'name'|'city'|'address';direction:'asc'|'desc'}>={
  'nom:asc':{label:'Nom (A → Z)',sort:'name',direction:'asc'},'nom:desc':{label:'Nom (Z → A)',sort:'name',direction:'desc'},
  'commune:asc':{label:'Commune (A → Z)',sort:'city',direction:'asc'},'commune:desc':{label:'Commune (Z → A)',sort:'city',direction:'desc'},
  'adresse:asc':{label:'Adresse (A → Z)',sort:'address',direction:'asc'},'adresse:desc':{label:'Adresse (Z → A)',sort:'address',direction:'desc'}
 };
 const sortItems=Object.entries(sorts).map(([value,{label}])=>({value,label}));
 const number=new Intl.NumberFormat('fr-FR');
 const params=$derived(route.url.searchParams);
 const q=$derived((params.get('q')??'').trim().slice(0,120));
 const sortValue=$derived.by(()=>{
  const value=(params.get('tri')??'nom')+':'+(params.get('ordre')==='desc'?'desc':'asc');
  return value in sorts?value:'nom:asc';
 });

 const filters=$derived.by(()=>{
  const {commune,department,books}=filtersFromUrl(params);
  return {...emptyBoxFilters,commune,department,books};
 });
 const filtered=$derived(countBoxFilters(filters)>0);
 const filterQuery=$derived.by(()=>{
  const query=new URLSearchParams();
  if(filters.commune!==null)query.set('commune',String(filters.commune));
  if(filters.department!==null)query.set('department',String(filters.department));
  if(filters.books!=='all')query.set('books',filters.books);
  return query.toString();
 });
 let filtersOpen=$state(false);

 let items=$state<Box[]>([]),total=$state<number|null>(null),page=$state(0),hasMore=$state(false);
 let loading=$state(true),loadingMore=$state(false),error=$state(''),moreError=$state(''),retry=$state(0);

 async function fetchPage(target:number,signal?:AbortSignal):Promise<BoxPage>{
  const {sort,direction}=sorts[sortValue];
  const query=new URLSearchParams(filterQuery);
  for(const [key,value] of Object.entries({mode:'table',filters:'1',q,page:String(target),pageSize:'25',sort,direction}))query.set(key,value);
  const response=await fetch('/api/boxes?'+query,{signal});
  if(!response.ok)throw new Error('Les boîtes n’ont pas pu être chargées.');
  return response.json();
 }

 $effect(()=>{explorer.remember('/boites',route.url.search);});
 $effect(()=>{
  void retry;void q;void sortValue;void filterQuery;
  const controller=new AbortController();
  loading=true;error='';moreError='';
  fetchPage(1,controller.signal).then(result=>{
   items=result.items;total=result.total;page=result.page;hasMore=result.page<result.pages;loading=false;
  }).catch(e=>{
   if(controller.signal.aborted)return;
   error=e instanceof Error?e.message:'Chargement indisponible.';total=null;loading=false;
  });
  return()=>controller.abort();
 });

 async function loadMore(){
  const query=q+'|'+sortValue+'|'+filterQuery;
  loadingMore=true;moreError='';
  try{
   const result=await fetchPage(page+1);
   if(query!==q+'|'+sortValue+'|'+filterQuery)return;
   const known=new Set(items.map(box=>box.id));
   items=[...items,...result.items.filter(box=>!known.has(box.id))];
   total=result.total;page=result.page;hasMore=result.page<result.pages;
  }catch(e){moreError=e instanceof Error?e.message:'Chargement indisponible.';}
  finally{loadingMore=false;}
 }

 function change(changes:Record<string,string|null>){
  const next=new URLSearchParams(route.url.search);
  for(const [key,value] of Object.entries(changes)){if(value===null)next.delete(key);else next.set(key,value);}
  const search=next.toString();
  void goto(route.url.pathname+(search?'?'+search:''),{replace:true,reset:false});
 }
 function sortBy(value:string){
  const [tri,ordre]=value.split(':');
  change({tri:tri==='nom'?null:tri,ordre:ordre==='desc'?'desc':null});
 }
 function changeFilters(next:BoxFilters){
  change({commune:next.commune===null?null:String(next.commune),departement:next.department===null?null:String(next.department),livres:next.books==='all'?null:next.books});
 }
 const href=(box:Box)=>'/carte?boite='+box.id.replace(/^pg:/,'');
</script>

<svelte:head><title>CLAP | Boîtes</title></svelte:head>
<ListPage title="Boîtes" count={total===null?'':`${number.format(total)} ${total>1?'boîtes':'boîte'}`}>
 <div class="list-toolbar">
  <div class="sort"><Select label="Trier par" items={sortItems} value={sortValue} size="lg" variant="fill" onValueChange={value=>{if(value)sortBy(value);}}/></div>
  <MapFilters list {filters} onChange={changeFilters} total={total??0} bind:open={filtersOpen}/>
  {#if q}<div class="filter-chips" aria-label="Filtres actifs"><Chip label={`Recherche : ${q}`} onRemove={()=>change({q:null})}/></div>{/if}
 </div>

 {#if loading}
  <ul class="tile-grid" aria-hidden="true">{#each Array(8) as _}<li class="tile skeleton"><LoadingSkeleton variant="list" announce={false}/></li>{/each}</ul>
  <p class="sr-only" role="status">Chargement des boîtes…</p>
 {:else if error}
  <div class="list-state" role="alert"><p>{error}</p><Button onclick={()=>retry++}>Réessayer</Button></div>
 {:else if items.length===0}
  <div class="list-state">
   {#if q||filtered}<p>{filtered?'Aucune boîte ne correspond à ces filtres.':`Aucune boîte ne correspond à « ${q} ».`}</p><Button onclick={()=>change({q:null,commune:null,departement:null,livres:null})}>Réinitialiser</Button>
   {:else}<p>Aucune boîte à afficher.</p><Button href="/carte">Voir la carte</Button>{/if}
  </div>
 {:else}
  <ul class="tile-grid" aria-label="Boîtes à livres">
   {#each items as box (box.id)}
    <li class="tile">
     <div class="tile-text">
      <strong class="tile-title">{box.name}</strong>
      <span class="tile-line">{streetOf(box)}</span>
      <span class="tile-meta">{[box.postalCode,box.city].filter(Boolean).join(' ')}</span>
     </div>
     <div class="tile-actions"><span class="tile-primary"><Button href={href(box)} aria-label={'Voir sur la carte : '+box.name}><MapPin size={18}/>Voir sur la carte</Button></span></div>
    </li>
   {/each}
  </ul>
  {#if hasMore}
   <div class="list-more">
    <Button size="lg" disabled={loadingMore} onclick={loadMore}>Voir plus</Button>
    {#if loadingMore}<span role="status">Chargement des boîtes…</span>{/if}
    {#if moreError}<span role="alert">{moreError}</span>{/if}
   </div>
  {/if}
  <p class="list-count" aria-live="polite">{number.format(items.length)} {items.length===1?'boîte affichée':'boîtes affichées'} sur {number.format(total??0)}</p>
 {/if}
</ListPage>

<style>
 .list-toolbar{position:relative}
 .sort{display:grid;min-width:220px}
 .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
 @media(max-width:700px){.sort{flex:1 1 160px;min-width:0}}
</style>
