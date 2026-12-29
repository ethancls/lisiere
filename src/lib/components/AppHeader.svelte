<script lang="ts">
 import {Menu,Portal} from '@skeletonlabs/skeleton-svelte';
 import {goto} from '$app/navigation';
 import {page} from '$app/state';
 import Logo from './Logo.svelte';import MainNav from './MainNav.svelte';import ThemeToggle from './ThemeToggle.svelte';import UserAvatar from './UserAvatar.svelte';import AddBox from './AddBox.svelte';import GlobalSearch from './GlobalSearch.svelte';
 import Gear from 'phosphor-svelte/lib/GearIcon';import LogOut from 'phosphor-svelte/lib/SignOutIcon';import Lock from 'phosphor-svelte/lib/LockIcon';
 import {toast} from './ui/toast.svelte.ts';
 import {explorer} from '#lib/explorer.svelte.ts';
 import {emptyBoxFilters,type Box} from '#lib/types/boxes.ts';
 let {user,unread=0}:{user?:{id:string;name:string;firstName?:string|null;lastName?:string|null}|null;unread?:number}=$props();
 const accountLabel=$derived(unread>0?`Menu du compte, ${unread} ${unread>1?'notifications non lues':'notification non lue'}`:'Menu du compte');
 let logoutForm=$state<HTMLFormElement>();
 const settings=$derived(page.url.pathname==='/parametres');
 const signupHref=$derived('/inscription?retour='+encodeURIComponent(page.url.pathname+page.url.search));
 function saved(box:Box){
  explorer.cache(box);explorer.filters={...emptyBoxFilters};explorer.refresh++;
  toast('Boîte ajoutée.');
  void goto('/carte?boite='+box.id.replace(/^pg:/,''));
 }
</script>
<header class="app-header" class:visitor={!user}>
 <div class="header-top">
  <a href="/carte" aria-label="CLAP, Collectif pour la Lecture Accessible et Partagée, carte" class="header-brand"><Logo/><span class="brand-name" aria-hidden="true"><strong>C</strong>ollectif pour la <strong>L</strong>ecture <strong>A</strong>ccessible et <strong>P</strong>artagée</span></a>
  <div class="header-nav"><MainNav signedIn={!!user} {unread}/></div>
  <div class="header-actions">
   <ThemeToggle inline/>
   {#if user}
    <Menu positioning={{placement:'bottom-end',gutter:8}} onSelect={({value})=>{if(value==='settings')void goto('/parametres');if(value==='logout')logoutForm?.requestSubmit();}}>
     <Menu.Trigger class="profile-trigger" aria-label={accountLabel} title="Compte"><UserAvatar {user} size={40}/>{#if unread>0}<span class="unread-dot" aria-hidden="true"></span>{/if}</Menu.Trigger>
     <Portal><Menu.Positioner class="account-menu-positioner"><Menu.Content class="card account-menu" aria-label="Compte">
      <Menu.Item value="settings" class="account-menu-item" aria-current={settings?'page':undefined}><Gear size={18}/><Menu.ItemText>Paramètres</Menu.ItemText></Menu.Item>
      <Menu.Item value="logout" class="account-menu-item account-menu-logout"><LogOut size={18}/><Menu.ItemText>Déconnexion</Menu.ItemText></Menu.Item>
     </Menu.Content></Menu.Positioner></Portal>
    </Menu><form method="POST" action="/deconnexion" bind:this={logoutForm} hidden></form>
   {:else}<a class="hbtn hbtn-secondary" href="/connexion">Se connecter</a><a class="hbtn hbtn-primary signup" href="/inscription">Créer un compte</a>{/if}
  </div>
 </div>
 <div class="header-bottom">
  <div class="header-search"><GlobalSearch/></div>
  <div class="header-add">
   {#if user}<AddBox center={explorer.camera.center} onSaved={saved}/>
   {:else}<a class="hbtn hbtn-secondary header-add-locked" href={signupHref} title="Créez un compte pour ajouter une boîte"><Lock size={18} aria-hidden="true"/><span class="add-label">Ajouter une boîte</span><span class="sr-only"> (compte requis)</span></a>{/if}
  </div>
 </div>
</header>
<style>
 .app-header{display:flex;flex-direction:column;gap:8px;flex-shrink:0;padding:12px 24px;background:var(--page);border-bottom:1px solid var(--border)}
 :root[data-theme=light] .app-header{background:#f6ead4}
 .header-top,.header-bottom{display:grid;align-items:center;column-gap:16px}
 .header-top{grid-template-columns:1fr max-content 1fr}
 .header-bottom{grid-template-columns:minmax(180px,1fr) minmax(0,480px) minmax(180px,1fr)}
 .header-brand{display:flex;align-items:center;justify-self:start;gap:12px;min-width:var(--control-h-md);min-height:var(--control-h-md);border-radius:8px;text-decoration:none}
 .header-brand :global(.brand){width:40px}
 .brand-name{font-size:15px;line-height:20px;font-weight:400;color:#303870;white-space:nowrap}
 .brand-name strong{font-weight:700}
 :root:not([data-theme=light]) .brand-name{color:var(--text)}
 @media(max-width:1439px){.brand-name{font-size:12px;line-height:16px;white-space:normal;width:150px}}
 @media(max-width:1099px){.brand-name{font-size:11px;line-height:14px;width:140px}}
 @media(max-width:1023px){.brand-name{display:none}}
 .header-search{grid-column:2;display:flex;justify-content:center;min-width:0}
 .header-search :global(.gs-field){min-height:var(--control-h-md);height:var(--control-h-md)}
 .header-search :global(.gs-inline){margin-inline:auto}
 .header-search :global(.gs-clear){width:var(--control-h-md);height:var(--control-h-md)}
 .header-actions{display:flex;align-items:center;justify-self:end;gap:8px}
 .header-add{display:flex;justify-self:end}
 .hbtn{display:inline-flex;align-items:center;justify-content:center;gap:8px;box-sizing:border-box;height:var(--control-h-md);min-height:var(--control-h-md);padding:0 16px;border:var(--shape-line) solid transparent;border-radius:var(--shape-radius);font-size:13px;font-weight:500;line-height:20px;text-decoration:none;white-space:nowrap;cursor:pointer;transition:color 160ms ease,background-color 160ms ease,border-color 160ms ease}
 .hbtn-secondary{background:var(--outline-bg);color:var(--outline-text);border-color:var(--outline-line)}
 .hbtn-primary{background:var(--action);color:var(--on-action);border-color:var(--action)}
 @media(hover:hover){
  .hbtn-secondary:hover{background:var(--action);color:var(--on-action);border-color:var(--action)}
  .hbtn-primary:hover{background:transparent;color:var(--action);border-color:var(--action)}
 }
 .hbtn :global(svg){flex-shrink:0}
 .sr-only{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
 .header-actions form{display:flex;margin:0}.header-actions form[hidden]{display:none}
 :global(.profile-trigger){position:relative;display:grid;place-items:center;width:var(--control-h-md);height:var(--control-h-md);padding:0;border:0;border-radius:50%;background:transparent;box-shadow:none;cursor:pointer}
 .unread-dot{position:absolute;top:0;right:0;width:10px;height:10px;border-radius:50%;background:var(--negative);box-shadow:0 0 0 2px var(--page)}
 :global(.profile-trigger:focus-visible){outline:2px solid var(--accent);outline-offset:2px}
 :global(.account-menu-positioner){z-index:60}
 :global(.account-menu){width:200px;max-width:calc(100vw - 24px);padding:4px;background:var(--surface);border:1px solid var(--border);border-radius:var(--panel-radius);box-shadow:var(--popover-shadow);color:var(--text-secondary);outline:none}
 :global(.account-menu-item){display:flex;align-items:center;gap:8px;min-height:var(--control-h-md);padding:8px 12px;cursor:pointer;border:0;background:transparent;font-size:13px;color:var(--text-secondary);border-radius:var(--control-radius);line-height:20px;transition:color 160ms ease,background-color 160ms ease}
 :global(.account-menu-item svg){width:18px;height:18px;flex-shrink:0;transition:color 160ms ease}
 :global(.account-menu-item:hover),:global(.account-menu-item[data-highlighted]){background:var(--accent-surface);color:var(--accent)}
 :global(.account-menu-item:focus-visible){outline:2px solid var(--accent);outline-offset:-2px}
 :global(.account-menu-logout:hover),:global(.account-menu-logout[data-highlighted]){background:var(--negative-surface);color:var(--negative)}
 :global(.account-menu-item:hover svg),:global(.account-menu-item[data-highlighted] svg){color:var(--accent)}
 :global(.account-menu-logout:hover svg),:global(.account-menu-logout[data-highlighted] svg){color:var(--negative)}
 .app-header :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
 @media(max-width:1023px){
  .app-header{padding:12px 16px}
  .header-top{column-gap:12px}
 }
 @media(min-width:701px) and (max-width:759px){
  .visitor .header-top{grid-template-columns:auto 1fr;row-gap:8px}
  .visitor .header-actions{grid-column:2;grid-row:1}
  .visitor .header-nav{grid-column:1/-1;grid-row:2}
 }
 @media(max-width:700px){
  .app-header{gap:4px;padding:6px 8px 8px 12px}
  .header-top{grid-template-columns:auto 1fr}
  .header-nav{display:contents}
  .header-actions{grid-column:2;gap:0}
  .header-bottom{grid-template-columns:minmax(0,1fr) auto;column-gap:8px}
  .header-search{grid-column:1}
  .header-brand{min-width:var(--control-h-lg);min-height:var(--control-h-lg)}
  .hbtn{height:var(--control-h-lg);min-height:var(--control-h-lg);padding:0 12px}
  .add-label{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
  .header-add-locked{width:var(--control-h-lg);padding:0}
  .signup{display:none}
  :global(.profile-trigger){width:var(--control-h-lg);height:var(--control-h-lg)}
  :global(.account-menu-item){min-height:var(--control-h-lg)}
 }
</style>
