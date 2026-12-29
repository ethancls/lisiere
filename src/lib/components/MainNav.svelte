<script lang="ts">
 import {page} from '$app/state';
 import {explorer} from '#lib/explorer.svelte.ts';
 import MapTrifold from 'phosphor-svelte/lib/MapTrifoldIcon';import MapPin from 'phosphor-svelte/lib/MapPinIcon';import BookOpen from 'phosphor-svelte/lib/BookOpenIcon';import Heart from 'phosphor-svelte/lib/HeartIcon';import User from 'phosphor-svelte/lib/UserIcon';import Info from 'phosphor-svelte/lib/InfoIcon';
 let {signedIn,unread=0}:{signedIn:boolean;unread?:number}=$props();
 const items=$derived([
  {path:'/carte',label:'Carte',short:'Carte',icon:MapTrifold},
  {path:'/boites',label:'Boîtes',short:'Boîtes',icon:MapPin},
  {path:'/livres',label:'Livres',short:'Livres',icon:BookOpen},
  signedIn?{path:'/favoris',label:'Favoris',short:'Favoris',icon:Heart,badge:unread}:{path:'/connexion',label:'Compte',short:'Compte',icon:User,account:true},
  {path:'/informations',label:'Qui sommes-nous',short:'Infos',icon:Info}
 ]);
 const current=(path:string)=>page.url.pathname===path||page.url.pathname.startsWith(path+'/');
 const href=(item:{path:string;account?:boolean})=>item.account?item.path:current(item.path)?page.url.pathname+page.url.search:explorer.href(item.path);
</script>
{#each ['top','bottom'] as place (place)}
 <nav class="main-nav {place}" aria-label="Navigation principale">
  {#each items.filter(i=>place==='bottom'||!i.account) as item (item.path)}
   {@const Icon=item.icon}
   <a href={href(item)} aria-current={!item.account&&current(item.path)?'page':undefined}>
    <Icon size={place==='bottom'?22:18} aria-hidden="true"/>
    <span class="nav-label">{place==='bottom'?item.short:item.label}</span>
    {#if item.badge}<span class="dot" aria-hidden="true"></span><span class="sr-only"> ({item.badge} {item.badge>1?'notifications non lues':'notification non lue'})</span>{/if}
   </a>
  {/each}
 </nav>
{/each}
<style>
 .main-nav{display:flex;align-items:stretch}
 .main-nav a{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:8px;color:var(--text-secondary);font-size:13px;font-weight:500;line-height:20px;text-decoration:none;white-space:nowrap}
 .main-nav a:hover{color:var(--accent)}
 .main-nav a[aria-current=page]{color:var(--text)}
 .main-nav a:focus-visible{outline:2px solid var(--accent);outline-offset:-2px;border-radius:8px}
 .dot{position:absolute;width:8px;height:8px;border-radius:50%;background:var(--negative)}
 .sr-only{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
 .main-nav.top{justify-content:center;gap:8px;min-height:52px;padding:8px 24px;border-bottom:1px solid var(--border);flex-shrink:0;overflow-x:auto;scrollbar-width:none}
 .main-nav.top a{min-width:44px;min-height:var(--control-h-md);padding:0 16px;border-radius:999px;background:var(--nav-pill);color:var(--nav-pill-text)}
 .main-nav.top a:hover{background:var(--nav-pill-active);color:var(--nav-pill-text)}
 .main-nav.top a[aria-current=page]{background:var(--nav-pill-active);color:var(--nav-pill-text)}
 .main-nav.top a:focus-visible{outline-offset:2px;border-radius:999px}
 .main-nav.top .dot{top:4px;right:8px}
 .top a :global(svg){display:none}
 .bottom{display:none}
 @media(max-width:1023px){.main-nav.top{padding:8px 12px}}
 @media(max-width:700px){
  .top{display:none}
  .bottom{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));position:fixed;left:0;right:0;bottom:0;z-index:30;height:calc(56px + env(safe-area-inset-bottom));padding-bottom:env(safe-area-inset-bottom);background:var(--surface);border-top:1px solid var(--border)}
  .bottom a{flex-direction:column;gap:2px;min-height:56px;padding:0 2px;font-size:11px;line-height:14px}
  .bottom a[aria-current=page]{color:var(--accent)}
  .bottom a[aria-current=page]::before{content:'';position:absolute;top:0;left:25%;right:25%;height:2px;background:var(--accent);border-radius:0 0 2px 2px}
  .bottom .dot{top:6px;left:calc(50% + 8px)}
 }
</style>
