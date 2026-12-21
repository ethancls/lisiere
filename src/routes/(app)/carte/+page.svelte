<script lang="ts">
 import BoxBooks from '#lib/components/BoxBooks.svelte';
 import AppHeader from '#lib/components/AppHeader.svelte';
 import LoadingSkeleton from '#lib/components/LoadingSkeleton.svelte';
 import {onMount,untrack} from 'svelte';
 import {page as route} from '$app/state';import {goto} from '$app/navigation';
 import {explorer,filtersFromUrl,filtersToParams} from '#lib/explorer.svelte.ts';
  import Map from '#lib/components/Map.svelte';import AddBox from '#lib/components/AddBox.svelte';import BookShelf from '#lib/components/BookShelf.svelte';import AboutPanel from '#lib/components/AboutPanel.svelte';
 import PageSizeSelect from '#lib/components/PageSizeSelect.svelte';
 import FavoritesPanel from '#lib/components/FavoritesPanel.svelte';
 import FavoriteButton from '#lib/components/FavoriteButton.svelte';
 import MapFilters from '#lib/components/MapFilters.svelte';
 import CaretLeft from 'phosphor-svelte/lib/CaretLeftIcon';import CaretRight from 'phosphor-svelte/lib/CaretRightIcon';
 import {countBoxFilters,emptyBoxFilters,formatDistance,radiusLabel,type Box,type BoxFilters,type BoxPage,type Bounds} from '#lib/types/boxes.ts';
 import MapPin from 'phosphor-svelte/lib/MapPinIcon';import X from 'phosphor-svelte/lib/XIcon';import ArrowUpRight from 'phosphor-svelte/lib/ArrowUpRightIcon';import ArrowsDownUp from 'phosphor-svelte/lib/ArrowsDownUpIcon';import Lock from 'phosphor-svelte/lib/LockIcon';
 let {data}=$props();let mounted=$state(false),search=$state(''),focusRequest=$state(0);
 const view=$derived(route.url.pathname==='/carte'?'map':route.url.pathname==='/boites'?'table':route.url.pathname==='/livres'?'books':route.url.pathname==='/favoris'?'favorites':'about');
 let bounds=$state<Bounds>();let resultsPanel=$state<HTMLElement>();let camera=$state({...explorer.camera});
 let urlSearch=$state(route.url.search);
 let sort=$state<'name'|'city'|'address'>('name'),ascending=$state(true),page=$state(1),pageSize=$state(25),refresh=$state(0);
 let mapData=$state<BoxPage>({items:[],total:0,totalAll:0,page:1,pages:1,pageSize:1000,truncated:false});
 let tableData=$state<BoxPage>({items:[],total:0,totalAll:0,page:1,pages:1,pageSize:25,truncated:false});
 let loading=$state(true),loadError=$state(''),booksTotal=$state<number|null>(null);
 $effect(()=>{explorer.remember(route.url.pathname,view==='map'?urlSearch:route.url.search);});
 const tabs=$derived([{value:'map',label:'Carte',path:'/carte'},{value:'table',label:'Boîtes',path:'/boites'},{value:'books',label:'Livres',path:'/livres'},...(data.user?[{value:'favorites',label:'Favoris',path:'/favoris'}]:[]),{value:'about',label:'Qui sommes nous',path:'/informations'}]);
 const hrefFor=$derived((tab:{value:string;path:string})=>tab.value===view?route.url.pathname+(urlSearch?'?'+urlSearch:''):explorer.href(tab.path));
 let unread=$derived(explorer.unread??data.unread);
 const filters=$derived(explorer.filters);let appliedKey=$state(''),fitRequest=$state(0),depositNotice=$state(''),addedBoxId=$state<string|null>(null);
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
  explorer.selectedBox=box;focusRequest++;
  if(view==='map')changeSearch({boite:box.id.replace(/^pg:/,'')});
 }
 function closeSelected(){explorer.selectedBox=null;if(view==='map')changeSearch({boite:null});}
 function changeSearch(changes:Record<string,string|null>){
  const params=new URLSearchParams(urlSearch);
  for(const [key,value] of Object.entries(changes)){if(value===null||value==='')params.delete(key);else params.set(key,value);}
  urlSearch=params.toString();
 }
 onMount(()=>{
  mounted=true;
  if(view==='map')explorer.filters={...filtersFromUrl(new URLSearchParams(urlSearch)),nearby:explorer.filters.nearby};
  if(data.user)void fetch('/api/notifications?pageSize=1').then(response=>response.ok?response.json():null).then(result=>{if(result)explorer.unread=result.unread;}).catch(()=>{});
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
  const sortKey=mode==='table'?sort:'name',direction=mode==='table'&&!ascending?'desc':'asc',revision=refresh;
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
<svelte:head><title>CLAP | {view==='map'?'Carte':view==='table'?'Boîtes':view==='books'?'Livres':view==='favorites'?'Favoris':'Qui sommes nous'}</title></svelte:head>
<main class="home">
{#if !data.user}<div class="visitor-announce" role="note"><p><strong>Mode visiteur.</strong> Vous consultez la carte et les boîtes à livres. Créez un compte ou connectez-vous pour ajouter une boîte.</p><div class="visitor-announce-actions"><a class="visitor-announce-link" href="/connexion">Se connecter</a><a class="visitor-announce-cta" href="/inscription">Créer un compte</a></div></div>{/if}
 <AppHeader user={data.user} showSearch={view==='table'} bind:search onSearch={()=>page=1}>{#snippet actions()}{#if data.user}<AddBox center={camera.center} onSaved={box=>{addedBoxId=box.id;changeFilters({...emptyBoxFilters});search='';refresh++;locate(box);}}/>{:else}<a class="locked-add" href="/inscription" title="Créez un compte pour ajouter une boîte"><Lock size={18}/><span>Ajouter une boîte</span></a>{/if}{/snippet}</AppHeader>
 <div class="home-toolbar"><div class="home-context"><h1>Boîtes à livres</h1><span>{#if view==='about'||view==='favorites'}{:else if view==='books'}{booksTotal===null?'':number.format(booksTotal)+(booksTotal===1?' livre':' livres')+' dans les boîtes'}{:else if loading&&active.items.length===0}<LoadingSkeleton variant="count" label="Chargement du nombre de lieux"/>{:else if loadError&&active.items.length===0}Résultats indisponibles{:else if view==='map'&&filtered}{number.format(active.total)} boîte{active.total===1?'':'s'} correspondante{active.total===1?'':'s'}{#if active.truncated} · {number.format(active.items.length)} affichées{/if}{:else}{number.format(active.items.length)} lieu{active.items.length!==1?'x':''} affiché{active.items.length!==1?'s':''} sur {number.format(active.totalAll)}{/if}</span></div><nav class="view-control" aria-label="Navigation principale">{#each tabs as tab}<a href={hrefFor(tab)} aria-current={view===tab.value?'page':undefined} class:chosen={view===tab.value}>{tab.label}{#if tab.value==='favorites'&&unread>0}<span class="tab-count" aria-hidden="true">{unread}</span><span class="sr-only"> ({unread} non lues)</span>{/if}</a>{/each}</nav></div>
 {#if view==='map'}<MapFilters filters={explorer.filters} onChange={changeFilters}/>{/if}
 {#if current&&addedBoxId===current.id}<div class="home-success" role="status">Boîte ajoutée.</div>{/if}

 {#if view==='map'&&depositNotice&&!current}<div class="home-success" role="status">{depositNotice}</div>{/if}
 <div class="home-content" class:table-view={view==='table'}>
 {#if view==='map'}
  <Map boxes={visibleBoxes} active={loadError?null:current} onSelect={locate} {focusRequest} fitRequest={filtered?fitRequest:0} panel={resultsPanel} bind:camera onBounds={value=>bounds=value}/>
  <section class="map-results" class:has-selection={!!current} aria-label="Résultats" bind:this={resultsPanel}><div class="results-heading"><h2>{filtered?'Boîtes filtrées':'Dans cette zone'}</h2><span aria-live="polite">{#if loading&&mapData.items.length===0}<LoadingSkeleton variant="count" label="Chargement des lieux"/>{:else if loadError}—{:else}{number.format(mapData.total)}{/if}</span></div><div class="results-scroll" aria-busy={loading}>{#if loading&&visibleBoxes.length===0}<div aria-hidden="true">{#each Array(5) as _}<LoadingSkeleton variant="list" announce={false}/>{/each}</div>{:else if loadError}<div class="empty-results" role="alert">{loadError} <button onclick={()=>refresh++}>Réessayer</button></div>{:else}{#each visibleBoxes as b}<button class="result-row" class:chosen={current?.id===b.id} aria-pressed={current?.id===b.id} onclick={()=>locate(b)}><span class="result-pin"><MapPin size={19}/></span><span class="result-text"><strong>{b.name}</strong><span>{b.address} · {b.city}</span>{#if b.distance!=null}<span class="result-distance">À {formatDistance(b.distance)}</span>{/if}</span><ArrowUpRight size={15}/></button>{:else}<p class="empty-results">{filters.nearby?'Aucune boîte dans un rayon de '+radiusLabel(filters.nearby.radius)+' autour de votre position'+(countBoxFilters(filters)>1?' avec ces filtres.':'.'):filtered?'Aucune boîte ne correspond à ces filtres.':'Aucune boîte dans cette zone. Déplacez la carte.'}</p>{/each}{#if mapData.truncated}<p class="empty-results">Affichage limité à 1 000 boîtes. {filtered?'Précisez les filtres pour réduire les résultats.':'Zoomez pour réduire la zone.'}</p>{/if}{/if}</div>
  {#if current}<div class="result-detail"><div><strong>{current.name}</strong><button aria-label="Fermer la fiche" onclick={closeSelected}><X size={16}/></button></div>{#if current.description}<p>{current.description}</p>{/if}<p class="detail-address">{current.address}<br/>{current.postalCode} {current.city}</p>{#if current.distance!=null}<p class="detail-distance">À {formatDistance(current.distance)} de votre position</p>{/if}{#if current.department}<p class="detail-department">{current.department}{current.departmentCode?' · '+current.departmentCode:''}</p>{/if}<button class="btn detail-recenter" onclick={()=>locate(current)}><MapPin size={16}/>Recentrer sur la boîte</button><a target="_blank" rel="noopener noreferrer" href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(current.latitude+','+current.longitude)}>Ouvrir avec Google Maps <ArrowUpRight size={16}/></a>{#if data.user}{#key current.id}<FavoriteButton type="boite" cible={current.id.replace(/^pg:/,'')} label={current.name}/>{/key}{/if}{#key current.id}<BoxBooks boxId={current.id} canFavorite={!!data.user} onDeposited={()=>{depositedBoxId=current.id;refresh++;}}/>{/key}</div>{/if}
  </section>
 {:else if view==='table'}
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
 .home{height:100svh;min-height:520px;display:flex;flex-direction:column;background:var(--page);color:var(--text);padding:0}





 .home-toolbar{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:16px;padding:8px 24px 20px}.home-toolbar .home-context{justify-self:start;min-width:0}.home-toolbar .view-control{justify-self:center}.home-context{display:flex;align-items:baseline;gap:16px}.home-context h1{font-size:20px;font-weight:500;letter-spacing:-.4px;margin:0}.home-context>span{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
 .view-control{display:flex;align-items:center;gap:32px}.view-control a{display:inline-flex;align-items:center;justify-content:center;min-width:88px;min-height:44px;padding:8px 4px;text-align:center;border-radius:4px;font-size:13px;font-weight:500;line-height:20px;color:var(--accent);background:none;text-decoration:none;text-underline-offset:8px}:root[data-theme=light] .view-control a{color:#1d2330}.view-control a.chosen{text-decoration:underline;text-decoration-thickness:2px}:root[data-theme=light] .view-control a.chosen{text-decoration-color:#baddea;text-decoration-thickness:3px}.view-control a:focus-visible{outline:2px solid var(--accent);outline-offset:4px}
 .home-content{position:relative;flex:1;min-height:0;border:0;border-top:1px solid var(--border);border-radius:0;overflow:hidden;background:var(--surface)}
 .map-results{position:absolute;z-index:4;top:20px;left:20px;width:308px;max-height:calc(100% - 40px);display:flex;flex-direction:column;background:var(--surface);border:1px solid var(--border);border-radius:var(--panel-radius);box-shadow:var(--popover-shadow);overflow:hidden}
 .results-heading{display:flex;align-items:center;justify-content:space-between;padding:16px;border-bottom:1px solid var(--border)}.results-heading h2{font-size:13px;font-weight:500;letter-spacing:0}.results-heading>span{font-size:12px;color:var(--muted)}.results-scroll{overflow:auto;flex:1;min-height:0}.result-row{display:flex;align-items:center;gap:12px;text-align:left;width:100%;padding:16px;border-bottom:1px solid var(--border)}.result-row:last-child{border-bottom:0}.result-row.chosen{background:var(--surface-raised)}.result-row:hover :global(svg){color:var(--accent)}.result-pin{display:grid;place-items:center;color:var(--muted)}.result-row.chosen .result-pin{color:#ed9b55}.result-text{flex:1;min-width:0}.result-text strong{display:block;font-size:12px;font-weight:500;line-height:1.5;color:var(--text)}.result-text>span{display:block;font-size:12px;color:var(--text-secondary);line-height:1.5;margin-top:4px}
.result-text>.result-distance{color:var(--accent);font-weight:500}.result-row>:global(svg){color:var(--muted);flex-shrink:0}.empty-results{font-size:13px;color:var(--text-secondary);padding:8px 16px}
 .detail-recenter{display:inline-flex;align-items:center;gap:8px;min-height:36px;background:transparent;color:var(--text-secondary);font-size:12px;font-weight:400}.detail-recenter:hover :global(svg){color:var(--accent)}.result-detail .detail-address{line-height:1.6;margin:12px 0 8px}.result-detail .detail-department{color:var(--muted);margin:0 0 8px}
 .result-detail{flex-shrink:1;min-height:0;overflow:auto;padding:16px;border-top:1px solid var(--border)}.result-detail>div{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:13px}.result-detail button{display:flex;padding:4px}.result-detail p{font-size:12px;color:var(--text-secondary);margin:12px 0}.result-detail a{display:inline-flex;align-items:center;gap:8px;color:var(--accent);font-size:12px;text-decoration:none;margin-top:8px}
 .home-success{padding:8px 24px 16px;font-size:13px;color:var(--positive)}.visitor-announce{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px 16px;flex-shrink:0;padding:10px 24px;background:var(--accent);color:var(--on-accent);font-size:13px;line-height:20px;text-align:center}.visitor-announce p{margin:0}.visitor-announce-actions{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.visitor-announce a{display:inline-flex;align-items:center;justify-content:center;height:32px;padding:0 14px;border:1px solid currentColor;border-radius:8px;font-size:13px;font-weight:500;text-decoration:none;white-space:nowrap;color:inherit}.visitor-announce a:hover{opacity:.8}.visitor-announce a:focus-visible{outline-color:var(--on-accent)}.visitor-announce .visitor-announce-cta{background:var(--on-accent);border-color:var(--on-accent);color:var(--accent)}.locked-add{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:40px;padding:0 16px;border:1px solid var(--field-border);border-radius:8px;background:var(--surface);color:var(--muted);font-size:13px;font-weight:500;line-height:20px;text-decoration:none;white-space:nowrap}.locked-add:hover{border-color:var(--accent);color:var(--accent)}.locked-add :global(svg){flex-shrink:0}
 .table-view{display:flex;flex-direction:column}.home-table-scroll{flex:1;min-height:0;overflow:auto}.home-table{width:100%;border-collapse:collapse;white-space:nowrap;text-align:left}.home-table th{position:sticky;top:0;background:var(--surface);z-index:1;padding:0 20px;height:52px;border-bottom:1px solid var(--border);color:var(--text-secondary);font-size:12px;font-weight:400;text-transform:none;letter-spacing:0}.home-table th button{display:flex;align-items:center;gap:12px;padding:12px 0;color:inherit}.home-table th[aria-sort=ascending],.home-table th[aria-sort=descending]{color:var(--text)}.home-table td{height:72px;padding:16px 20px;border-bottom:1px solid var(--border);font-size:13px;color:var(--text-secondary)}.home-table td strong{font-weight:500;color:var(--text)}.home-table th button:hover :global(svg){color:var(--accent)}.row-number{display:inline-block;color:var(--muted);font-size:12px;font-variant-numeric:tabular-nums;margin-right:20px;min-width:16px}.table-map-link{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--text-secondary);padding:8px}.table-map-link:hover :global(svg){color:var(--accent)}.home-table .table-empty{height:160px;text-align:center}
 .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}.home :focus-visible{outline:2px solid var(--accent);outline-offset:3px}
 @media(max-width:1000px){.home-toolbar{padding-left:16px;padding-right:16px}.map-results{width:280px;left:16px;top:16px}}
 @media(max-width:700px){.home{padding:0;min-height:600px}.home-toolbar{grid-template-columns:1fr;justify-items:center;padding:0 12px 12px}.home-toolbar .home-context{justify-self:center;flex-direction:column;align-items:center;text-align:center;gap:4px}.home-context h1{font-size:16px}.home-context>span{display:block;font-size:11px}.view-control a{padding:8px 10px}.map-results{top:auto;bottom:12px;left:12px;width:calc(100% - 24px);max-height:40%}.results-heading{padding:12px 16px}.result-row{padding:12px 16px}.home-table th,.home-table td{padding-left:16px;padding-right:16px}.home-table td{height:64px}.row-number{margin-right:12px}}

 .table-pagination{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px 24px;border-top:1px solid var(--border);font-size:12px;color:var(--text-secondary);font-variant-numeric:tabular-nums}
 .page-size-control,.page-navigation{display:flex;align-items:center;gap:12px;margin:0}.page-range{white-space:nowrap}.page-navigation>span{min-width:48px;text-align:center}.page-navigation button{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:40px;padding:8px 12px;border:1px solid var(--border);border-radius:var(--control-radius);background:transparent;font-size:12px;font-weight:400;line-height:20px;color:var(--text-secondary);box-shadow:none}.page-navigation button:hover:not(:disabled) :global(svg){color:var(--accent)}.page-navigation button:disabled{cursor:default;opacity:.4}

 .tab-count{display:inline-grid;place-items:center;min-width:18px;height:18px;margin-left:6px;padding:0 5px;border-radius:9px;background:var(--accent);color:var(--on-accent);font-size:11px;line-height:1;font-variant-numeric:tabular-nums}
 .empty-results button,.table-empty button{color:var(--accent);text-decoration:underline;padding:8px}.home-content{isolation:isolate}.books-panel{position:absolute;inset:0;overflow:auto;padding:0 16px;background:var(--surface)}
 @media(max-width:700px){.table-pagination{flex-wrap:wrap;padding:12px;gap:12px}.page-navigation{width:100%;justify-content:space-between}.page-size-control{gap:8px}.page-range{margin-left:auto}}
 @media(max-width:380px){.view-control{width:100%;gap:8px}.view-control a{min-width:0;flex:1 1 0;white-space:normal;padding:8px 4px}.home-toolbar{gap:12px}.page-navigation{gap:8px}.page-navigation button{padding:8px}}
 @media(max-width:760px){.locked-add{width:40px;min-width:40px;height:40px;padding:0;gap:0;justify-content:center;font-size:0;border-radius:8px}.locked-add :global(svg){width:20px;height:20px}}
@media(max-width:700px){.visitor-announce{padding:8px 12px;font-size:12px;gap:8px}.visitor-announce a{height:30px;padding:0 10px;font-size:12px}}
 @media(max-width:700px){.map-results.has-selection{max-height:55%}.has-selection .results-heading,.has-selection .results-scroll{display:none}.has-selection .result-detail{border-top:0;overflow:auto;min-height:0;flex-shrink:1}}
 @media(min-width:701px){.has-selection .result-detail{flex-shrink:0;max-height:75vh}}
 @media(max-width:700px){.map-results.has-selection:has(:global(.box-books form)){max-height:90%}}
 :root[data-theme=light] .home-toolbar,:root[data-theme=light] .home :global(.app-header){background:#f6ead4}
</style>
