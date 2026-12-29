<script lang="ts">
 import {onMount,tick} from 'svelte';
 import {goto} from '$app/navigation';
 import {page} from '$app/state';
 import MagnifyingGlass from 'phosphor-svelte/lib/MagnifyingGlassIcon';
 import X from 'phosphor-svelte/lib/XIcon';
 import MapPin from 'phosphor-svelte/lib/MapPinIcon';
 import Buildings from 'phosphor-svelte/lib/BuildingsIcon';
 import BookOpen from 'phosphor-svelte/lib/BookOpenIcon';
 import ArrowRight from 'phosphor-svelte/lib/ArrowRightIcon';
 import {minSearchLength,maxSearchLength,type SearchResults} from '#lib/types/search.ts';

 type Option={key:string;group:'here'|'boxes'|'communes'|'books'|'all';title:string;detail:string;href:string};
 const labels={boxes:'Boîtes',communes:'Communes',books:'Livres',here:'',all:''} as const;
 const uid=$props.id();
 let query=$state(''),results=$state<SearchResults|null>(null),status=$state<'idle'|'loading'|'ready'|'error'>('idle');
 let open=$state(false),active=$state(0),compact=$state(false),panel=$state(false),retry=$state(0);
 let input=$state<HTMLInputElement>(),trigger=$state<HTMLButtonElement>();
 const term=$derived(query.trim()),valid=$derived([...term].length>=minSearchLength);
 function pageLink(path:'/boites'|'/livres',group:'here'|'all'):Option{
  const params=new URLSearchParams(page.url.pathname===path?page.url.search:'');
  params.set('q',term);
  return {key:path,group,title:`Voir ${path==='/boites'?'toutes les boîtes':'tous les livres'} pour « ${term} »`,detail:'',href:path+'?'+params};
 }
 const options=$derived.by<Option[]>(()=>{
  if(!valid)return [];
  const paths=['/boites','/livres'] as const;
  return [
   ...paths.filter(path=>path===page.url.pathname).map(path=>pageLink(path,'here')),
   ...(results?.boxes??[]).map(b=>({key:'b'+b.id,group:'boxes' as const,title:b.name,detail:`${b.address}, ${b.postalCode} ${b.city}`,href:`/carte?boite=${b.id}`})),
   ...(results?.communes??[]).map(c=>({key:'c'+c.id,group:'communes' as const,title:c.name,detail:`${c.postalCode}${c.department?' · '+c.department:''} · ${c.boxCount} ${c.boxCount>1?'boîtes':'boîte'}`,href:`/carte?commune=${c.id}`})),
   ...(results?.books??[]).map(b=>({key:'l'+b.id,group:'books' as const,title:b.title,detail:`${b.author?b.author+' · ':''}${b.boxName}, ${b.city}`,href:`/carte?boite=${b.boxId}`})),
   ...paths.filter(path=>path!==page.url.pathname).map(path=>pageLink(path,'all'))
  ];
 });
 const empty=$derived(!options.some(o=>o.group!=='here'&&o.group!=='all'));
 const groups=$derived((['here','boxes','communes','books','all'] as const).map(id=>({id,items:options.filter(o=>o.group===id)})).filter(g=>g.items.length));
 const showList=$derived(open&&valid&&(!compact||panel));
 const optionId=(index:number)=>`${uid}-option-${index}`;

 onMount(()=>{
  const media=matchMedia('(max-width:700px)');
  const sync=()=>{compact=media.matches;if(!compact)panel=false;};
  sync();media.addEventListener('change',sync);
  const shortcut=(event:KeyboardEvent)=>{
   const target=event.target as HTMLElement|null;
   if(event.key!=='/'||event.metaKey||event.ctrlKey||event.altKey||target?.closest('input,textarea,select,[contenteditable=""],[contenteditable=true]'))return;
   event.preventDefault();focusField();
  };
  addEventListener('keydown',shortcut);
  return()=>{media.removeEventListener('change',sync);removeEventListener('keydown',shortcut);};
 });

 $effect(()=>{
  const q=term;void retry;
  active=0;
  if([...q].length<minSearchLength){results=null;status='idle';return;}
  status='loading';
  const controller=new AbortController();
  const timer=setTimeout(()=>{
   fetch('/api/search?q='+encodeURIComponent(q),{signal:controller.signal}).then(async response=>{
    if(!response.ok)throw new Error();
    const data:SearchResults=await response.json();
    if(!controller.signal.aborted){results=data;status='ready';}
   }).catch(()=>{if(!controller.signal.aborted){results=null;status='error';}});
  },250);
  return()=>{clearTimeout(timer);controller.abort();};
 });

 async function focusField(){
  if(compact)panel=true;
  await tick();
  input?.focus();input?.select();open=true;
 }
 function close(){open=false;if(panel){panel=false;trigger?.focus();}}
 function choose(option:Option){
  open=false;panel=false;query='';results=null;status='idle';
  void goto(option.href);
 }
 function onKeydown(event:KeyboardEvent){
  if(event.key==='Escape'){
   if(query&&open&&!panel){query='';event.preventDefault();return;}
   if(open||panel){event.preventDefault();close();}
   return;
  }
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){
   if(!options.length)return;
   event.preventDefault();open=true;
   active=(active+(event.key==='ArrowDown'?1:-1)+options.length)%options.length;
   void tick().then(()=>document.getElementById(optionId(active))?.scrollIntoView({block:'nearest'}));
  }else if(event.key==='Enter'&&showList&&options[active]){event.preventDefault();choose(options[active]);}
 }
 function onFocusOut(event:FocusEvent){
  const next=event.relatedTarget as Node|null;
  if(!next||!(event.currentTarget as HTMLElement).contains(next))open=false;
 }
</script>

{#snippet field()}
 <div class="gs-field">
  <MagnifyingGlass size={18} aria-hidden="true"/>
  <input bind:this={input} bind:value={query} type="search" role="combobox" autocomplete="off" spellcheck="false" enterkeyhint="search" maxlength={maxSearchLength}
   placeholder="Rechercher une boîte, un livre, une commune" aria-label="Rechercher partout" aria-autocomplete="list" aria-expanded={showList} aria-controls="{uid}-list"
   aria-activedescendant={showList&&options[active]?optionId(active):undefined} onfocus={()=>open=true} oninput={()=>open=true} onkeydown={onKeydown}/>
  {#if query}<button type="button" class="gs-clear" aria-label="Effacer la recherche" onclick={()=>{query='';input?.focus();}}><X size={16}/></button>{:else if !compact}<kbd aria-hidden="true">/</kbd>{/if}
 </div>
{/snippet}
{#snippet list()}
 <div class="gs-list" id="{uid}-list" role="listbox" aria-label="Résultats de recherche" hidden={!showList}>
  {#if status==='loading'&&!results}
   <p class="gs-note" role="status">Recherche…</p>
  {:else if status==='error'}
   <p class="gs-note" role="alert">La recherche est indisponible.</p>
   <button type="button" class="gs-retry" onmousedown={event=>event.preventDefault()} onclick={()=>retry++}>Réessayer</button>
  {:else if status==='ready'&&empty}
   <p class="gs-note" role="status">Aucun résultat direct pour « {term} ».</p>
  {/if}
   {#each groups as group (group.id)}
    <div role="group" aria-label={labels[group.id]||'Voir toutes les réponses'} class="gs-group">
     {#if labels[group.id]}<div class="gs-heading" aria-hidden="true">{labels[group.id]}</div>{/if}
     {#each group.items as option (option.key)}
      {@const index=options.indexOf(option)}
      <div id={optionId(index)} role="option" tabindex="-1" aria-selected={index===active} data-href={option.href} class="gs-option" class:active={index===active} class:all={option.group==='all'||option.group==='here'}
       onmousedown={event=>event.preventDefault()} onmousemove={()=>active=index} onclick={()=>choose(option)} onkeydown={()=>{}}>
       <span class="gs-icon" aria-hidden="true">{#if option.group==='boxes'}<MapPin size={18}/>{:else if option.group==='communes'}<Buildings size={18}/>{:else if option.group==='books'}<BookOpen size={18}/>{:else}<ArrowRight size={18}/>{/if}</span>
       <span class="gs-text"><span class="gs-title">{option.title}</span>{#if option.detail}<span class="gs-detail">{option.detail}</span>{/if}</span>
      </div>
     {/each}
    </div>
   {/each}
   {#if status==='loading'&&results}<p class="gs-note" role="status">Recherche…</p>{/if}
 </div>
{/snippet}

<div class="gs" class:compact role="search" onfocusout={onFocusOut}>
 {#if compact}
  <button bind:this={trigger} type="button" class="gs-trigger" aria-haspopup="dialog" aria-expanded={panel} onclick={focusField}><MagnifyingGlass size={18} aria-hidden="true"/><span>Rechercher une boîte, un livre, une commune</span></button>
  {#if panel}
   <div class="gs-panel" role="dialog" aria-modal="true" aria-label="Recherche">
    <div class="gs-bar">{@render field()}<button type="button" class="gs-close" onclick={close}>Fermer</button></div>
    {@render list()}
   </div>
  {/if}
 {:else}
  <div class="gs-inline">{@render field()}{@render list()}</div>
 {/if}
</div>

<style>
 .gs{position:relative;min-width:0;width:100%}
 .gs-inline{position:relative;width:100%;max-width:480px}
 .gs-field{display:flex;align-items:center;gap:4px;min-height:44px;padding:0 6px 0 12px;border:var(--shape-line) solid var(--field-border);border-radius:var(--shape-radius);background:var(--field);color:var(--muted)}
 .gs-field:focus-within{outline:2px solid var(--accent);outline-offset:2px;border-color:var(--accent)}
 .gs-field :global(svg){flex:none}
 input{flex:1;align-self:stretch;min-width:0;width:auto;margin:0;padding:0;border:0;background:none;color:var(--text);font-size:14px;line-height:20px;outline:none;-webkit-appearance:none;appearance:none}
 input::placeholder{color:var(--muted);opacity:1}
 input::-webkit-search-cancel-button{display:none}
 kbd{display:grid;place-items:center;flex:none;width:22px;height:22px;margin-right:8px;border:1px solid var(--border);border-radius:4px;font:inherit;font-size:12px;color:var(--muted)}
 .gs-clear{display:grid;place-items:center;flex:none;width:44px;height:44px;border-radius:var(--control-radius);color:var(--muted);cursor:pointer}
 .gs-trigger{display:flex;align-items:center;gap:8px;width:100%;min-width:0;height:44px;padding:0 12px;border:var(--shape-line) solid var(--field-border);border-radius:var(--shape-radius);background:var(--field);color:var(--muted);text-align:left;cursor:pointer}
 .gs-trigger :global(svg){flex:none}
 .gs-trigger span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 .gs-clear:hover,.gs-trigger:hover{color:var(--accent)}
 .gs-clear:focus-visible,.gs-trigger:focus-visible,.gs-retry:focus-visible,.gs-close:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
 .gs-list{position:absolute;z-index:70;top:calc(100% + 8px);left:0;right:0;max-height:min(420px,70svh);padding:4px;overflow:auto;overscroll-behavior:contain;background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:var(--panel-radius);box-shadow:var(--popover-shadow)}
 .gs-list[hidden]{display:none}
 .gs-heading{padding:8px 12px 4px;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--muted)}
 .gs-option{display:flex;align-items:center;gap:12px;min-height:44px;padding:8px 12px;border-radius:var(--control-radius);cursor:pointer}
 .gs-option.active{background:var(--surface-raised)}
 .gs-option.all{margin-top:4px;border-top:1px solid var(--border);border-radius:0 0 var(--control-radius) var(--control-radius);color:var(--accent);font-weight:500}
 .gs-icon{display:grid;place-items:center;flex:none;color:var(--accent)}
 .gs-text{display:grid;min-width:0}
 .gs-title,.gs-detail{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 .gs-title{font-size:14px;line-height:20px}
 .gs-detail{font-size:12px;line-height:18px;color:var(--muted)}
 .gs-note{margin:0;padding:12px;font-size:13px;line-height:20px;color:var(--text-secondary)}
 .gs-retry{margin:0 12px 8px;min-height:40px;padding:0 16px;border:1px solid var(--border);border-radius:var(--control-radius);color:var(--accent);font-size:13px;font-weight:500}
 .gs-panel{position:fixed;inset:0;z-index:80;display:block;padding:12px;background:var(--page)}
 .gs-bar{display:flex;align-items:center;gap:8px}
 .gs-bar .gs-field{flex:1;min-width:0}
 .gs-bar input{font-size:16px}
 .gs-close{min-height:44px;padding:0 8px;color:var(--accent);font-size:14px;font-weight:500}
 .gs-panel .gs-list{position:static;max-height:none;margin-top:12px;height:calc(100svh - 92px);border-radius:var(--panel-radius)}
 .gs-panel .gs-list[hidden]{display:none}
 @media(prefers-reduced-motion:reduce){*{transition:none!important}}
</style>
