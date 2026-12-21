<script lang="ts">
 import AppHeader from '#lib/components/AppHeader.svelte';
 import AddBox from '#lib/components/AddBox.svelte';
 import BoxTable,{type BoxSort} from '#lib/components/BoxTable.svelte';
 import {Select,TextInput} from '#lib/components/ui';
 import {explorer} from '#lib/explorer.svelte.ts';
 import {page as route} from '$app/state';
 import {goto} from '$app/navigation';
 import {onDestroy} from 'svelte';
 import CaretLeft from 'phosphor-svelte/lib/CaretLeftIcon';
 import CaretRight from 'phosphor-svelte/lib/CaretRightIcon';
 import MagnifyingGlass from 'phosphor-svelte/lib/MagnifyingGlassIcon';
 import X from 'phosphor-svelte/lib/XIcon';
 import Lock from 'phosphor-svelte/lib/LockIcon';
 import type {BoxPage} from '#lib/types/boxes.ts';
 let {data}=$props();

 const sizes=[25,50,100],sortParam:Record<BoxSort,string>={name:'nom',address:'adresse',city:'commune'};
 const sortFromParam=Object.fromEntries(Object.entries(sortParam).map(([key,value])=>[value,key])) as Record<string,BoxSort>;
 const number=new Intl.NumberFormat('fr-FR');
 const params=$derived(route.url.searchParams);
 const q=$derived((params.get('q')??'').slice(0,120));
 const sort=$derived<BoxSort>(sortFromParam[params.get('tri')??'']??'name');
 const ascending=$derived(params.get('ordre')!=='desc');
 const pageNumber=$derived(Math.max(1,Math.floor(Number(params.get('page')))||1));
 const pageSize=$derived(sizes.includes(Number(params.get('taille')))?Number(params.get('taille')):25);
 const sortItems=[
  {value:'name:asc',label:'Nom (A → Z)'},{value:'name:desc',label:'Nom (Z → A)'},
  {value:'city:asc',label:'Commune (A → Z)'},{value:'city:desc',label:'Commune (Z → A)'},
  {value:'address:asc',label:'Adresse (A → Z)'},{value:'address:desc',label:'Adresse (Z → A)'}
 ];
 const sizeItems=sizes.map(size=>({value:String(size),label:String(size)}));

 const initialQ=route.url.searchParams.get('q')?.slice(0,120)??'';
 let draft=$state(initialQ),refresh=$state(0),loading=$state(true),loadError=$state('');
 let result=$state<BoxPage>({items:[],total:0,totalAll:0,page:1,pages:1,pageSize:25,truncated:false});
 let typing:ReturnType<typeof setTimeout>|undefined;
 let lastQ=initialQ;
 $effect(()=>{if(q!==lastQ){lastQ=q;draft=q;}});
 onDestroy(()=>clearTimeout(typing));

 function update(changes:Record<string,string|null>){
  const next=new URLSearchParams(route.url.search);
  for(const [key,value] of Object.entries(changes)){if(value===null||value==='')next.delete(key);else next.set(key,value);}
  const search=next.toString();
  void goto(route.url.pathname+(search?'?'+search:''),{replace:true});
 }
 function onInput(){
  clearTimeout(typing);
  typing=setTimeout(()=>{lastQ=draft.trim();update({q:draft.trim()||null,page:null});},250);
 }
 function clear(){clearTimeout(typing);draft='';lastQ='';update({q:null,page:null});}
 function setSort(key:BoxSort,asc?:boolean){
  const direction=asc??(sort===key?!ascending:true);
  update({tri:key==='name'?null:sortParam[key],ordre:direction?null:'desc',page:null});
 }
 $effect(()=>{explorer.remember('/boites',route.url.search);});

 $effect(()=>{
  const query=q,requested=pageNumber,size=pageSize,key=sort,direction=ascending?'asc':'desc';
  void refresh;
  const controller=new AbortController();
  loading=true;loadError='';
  void (async()=>{
   try{
    const response=await fetch('/api/boxes?'+new URLSearchParams({mode:'table',q:query,page:String(requested),pageSize:String(size),sort:key,direction}),{signal:controller.signal});
    if(controller.signal.aborted)return;
    if(!response.ok)throw new Error('Les boîtes n’ont pas pu être chargées.');
    const next:BoxPage=await response.json();
    if(controller.signal.aborted)return;
    if(next.pages>0&&requested>next.pages){update({page:next.pages>1?String(next.pages):null});return;}
    result=next;
   }catch(e){if(!controller.signal.aborted)loadError=e instanceof Error?e.message:'Chargement indisponible.';}
   finally{if(!controller.signal.aborted)loading=false;}
  })();
  return()=>controller.abort();
 });
 const first=$derived((result.page-1)*result.pageSize+1);
 const range=$derived(result.total===0?'0 résultat':`${number.format(first)}–${number.format(Math.min(result.page*result.pageSize,result.total))} sur ${number.format(result.total)}`);
 const tabs=$derived([{label:'Carte',path:'/carte'},{label:'Boîtes',path:'/boites'},{label:'Livres',path:'/livres'},...(data.user?[{label:'Favoris',path:'/favoris'}]:[]),{label:'Qui sommes nous',path:'/informations'}]);
</script>
<svelte:head><title>CLAP | Boîtes</title></svelte:head>
<main class="boxes-page">
 {#if !data.user}<div class="visitor-announce" role="note"><p><strong>Mode visiteur.</strong> Vous consultez la carte et les boîtes à livres. Créez un compte ou connectez-vous pour ajouter une boîte.</p><div class="visitor-announce-actions"><a href="/connexion">Se connecter</a><a class="visitor-announce-cta" href="/inscription">Créer un compte</a></div></div>{/if}
 <AppHeader user={data.user} showSearch={false}>{#snippet actions()}{#if data.user}<AddBox center={explorer.camera.center} onSaved={box=>{explorer.cache(box);void goto('/carte?boite='+box.id.replace(/^pg:/,''));}}/>{:else}<a class="locked-add" href="/inscription" title="Créez un compte pour ajouter une boîte"><Lock size={18}/><span>Ajouter une boîte</span></a>{/if}{/snippet}</AppHeader>
 <div class="toolbar"><div class="context"><h1>Boîtes à livres</h1><span>{#if loadError&&result.items.length===0}Résultats indisponibles{:else if loading&&result.items.length===0}Chargement…{:else}{number.format(result.total)} boîte{result.total>1?'s':''}{#if q} correspondante{result.total>1?'s':''}{/if}{/if}</span></div><nav class="view-control" aria-label="Navigation principale">{#each tabs as tab}<a href={explorer.href(tab.path)} aria-current={tab.path==='/boites'?'page':undefined} class:chosen={tab.path==='/boites'}>{tab.label}</a>{/each}</nav></div>
 <div class="content">
  <div class="controls" role="search">
   <div class="search-field"><MagnifyingGlass size={18}/><TextInput type="search" aria-label="Rechercher une boîte" placeholder="Nom, adresse ou commune" maxlength={120} autocomplete="off" bind:value={draft} oninput={onInput}/>{#if draft}<button type="button" class="clear" aria-label="Effacer la recherche" onclick={clear}><X size={16}/></button>{/if}</div>
   <div class="sort-select"><Select label="Trier par" items={sortItems} value={sort+':'+(ascending?'asc':'desc')} size="lg" onValueChange={value=>{if(value){const [key,dir]=value.split(':');setSort(key as BoxSort,dir==='asc');}}}/></div>
  </div>
  <div class="scroll"><BoxTable items={result.items} offset={(result.page-1)*result.pageSize} {loading} error={loadError} query={q} {sort} {ascending} onSort={key=>setSort(key)} onRetry={()=>refresh++}/></div>
  <div class="pagination">
   <div class="page-size"><span>Lignes par page</span><Select label="Lignes par page" items={sizeItems} value={String(pageSize)} disabled={loading} onValueChange={value=>{if(value)update({taille:value==='25'?null:value,page:null});}}/></div>
   <span class="page-range" aria-live="polite">{range}</span>
   <nav class="page-nav" aria-label="Pagination du tableau"><button type="button" disabled={loading||result.page<=1} onclick={()=>update({page:result.page-1>1?String(result.page-1):null})}><CaretLeft size={16}/><span>Précédent</span></button><span>{number.format(result.page)} / {number.format(result.pages)}</span><button type="button" disabled={loading||result.page>=result.pages} onclick={()=>update({page:String(result.page+1)})}><span>Suivant</span><CaretRight size={16}/></button></nav>
  </div>
 </div>
</main>
<style>
 .boxes-page{height:100svh;min-height:520px;display:flex;flex-direction:column;background:var(--page);color:var(--text);overflow:hidden}
 .toolbar{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:16px;padding:8px 24px 20px}
 .context{display:flex;align-items:baseline;gap:16px;min-width:0}.context h1{font-size:20px;font-weight:500;letter-spacing:-.4px;margin:0}.context>span{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
 .view-control{display:flex;align-items:center;gap:32px;justify-self:center}.view-control a{display:inline-flex;align-items:center;justify-content:center;min-width:88px;min-height:44px;padding:8px 4px;border-radius:4px;font-size:13px;font-weight:500;line-height:20px;color:var(--accent);text-decoration:none;text-underline-offset:8px}:root[data-theme=light] .view-control a{color:#1d2330}.view-control a.chosen{text-decoration:underline;text-decoration-thickness:2px}:root[data-theme=light] .view-control a.chosen{text-decoration-color:#baddea;text-decoration-thickness:3px}.view-control a:focus-visible{outline:2px solid var(--accent);outline-offset:4px}
 .content{flex:1;min-height:0;display:flex;flex-direction:column;border-top:1px solid var(--border);background:var(--surface)}
 .controls{display:flex;align-items:center;gap:12px;padding:16px 24px;border-bottom:1px solid var(--border)}
 .search-field{position:relative;flex:1;max-width:480px;min-width:0}.search-field>:global(svg){position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--muted);pointer-events:none;z-index:1}.search-field :global(.kit-input){padding-left:40px;padding-right:44px}
 .clear{position:absolute;right:2px;top:50%;transform:translateY(-50%);display:grid;place-items:center;width:40px;height:40px;color:var(--muted);background:none;border:0;cursor:pointer;border-radius:var(--control-radius)}.clear:hover{color:var(--accent)}.clear:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
 .sort-select{display:none}
 .scroll{flex:1;min-height:0;overflow:auto}
 .pagination{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px 24px;border-top:1px solid var(--border);font-size:12px;color:var(--text-secondary);font-variant-numeric:tabular-nums}
 .page-size,.page-nav{display:flex;align-items:center;gap:12px}.page-range{white-space:nowrap}.page-nav>span{min-width:48px;text-align:center}
 .page-nav button{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:40px;padding:0 12px;border:1px solid var(--border);border-radius:var(--control-radius);background:transparent;font:inherit;font-size:12px;color:var(--text-secondary);cursor:pointer}.page-nav button:hover:not(:disabled) :global(svg){color:var(--accent)}.page-nav button:disabled{cursor:default;opacity:.4}.page-nav button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
 .visitor-announce{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px 16px;flex-shrink:0;padding:10px 24px;background:var(--accent);color:var(--on-accent);font-size:13px;line-height:20px;text-align:center}.visitor-announce p{margin:0}.visitor-announce-actions{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.visitor-announce a{display:inline-flex;align-items:center;justify-content:center;height:32px;padding:0 14px;border:1px solid currentColor;border-radius:8px;font-size:13px;font-weight:500;text-decoration:none;white-space:nowrap;color:inherit}.visitor-announce a:hover{opacity:.8}.visitor-announce a:focus-visible{outline:2px solid var(--on-accent);outline-offset:2px}.visitor-announce .visitor-announce-cta{background:var(--on-accent);border-color:var(--on-accent);color:var(--accent)}
 .locked-add{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:40px;padding:0 16px;border:1px solid var(--field-border);border-radius:8px;background:var(--surface);color:var(--muted);font-size:13px;font-weight:500;line-height:20px;text-decoration:none;white-space:nowrap}.locked-add:hover{border-color:var(--accent);color:var(--accent)}.locked-add :global(svg){flex-shrink:0}
 :root[data-theme=light] .toolbar,:root[data-theme=light] .boxes-page :global(.app-header){background:#f6ead4}
 @media(max-width:1000px){.toolbar{padding-left:16px;padding-right:16px}}
 @media(max-width:767px){.sort-select{display:block;flex-shrink:0}.sort-select :global(.kit-select-trigger){min-width:0;width:100%}}
 @media(max-width:700px){
  .toolbar{grid-template-columns:1fr;justify-items:center;padding:0 12px 12px}.context{flex-direction:column;align-items:center;text-align:center;gap:4px}.context h1{font-size:16px}.context>span{font-size:11px}
  .view-control a{padding:8px 10px}
  .controls{flex-direction:column;align-items:stretch;padding:12px}.search-field{max-width:none}.sort-select :global(.kit-select-trigger){width:100%}
  .pagination{flex-wrap:wrap;padding:12px;gap:12px}.page-nav{width:100%;justify-content:space-between}.page-nav button{min-height:44px;flex:1;max-width:140px}.page-range{margin-left:auto}
  .visitor-announce{padding:8px 12px;font-size:12px}.visitor-announce a{height:30px;padding:0 10px;font-size:12px}
 }
 @media(max-width:760px){.locked-add{width:40px;min-width:40px;padding:0;gap:0;font-size:0}.locked-add :global(svg){width:20px;height:20px}}
 @media(max-width:380px){.view-control{width:100%;gap:8px}.view-control a{min-width:0;flex:1 1 0;white-space:normal;padding:8px 4px}.toolbar{gap:12px}}
</style>
