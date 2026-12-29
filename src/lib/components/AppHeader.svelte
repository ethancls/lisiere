<script lang="ts">
 import {Menu,Portal} from '@skeletonlabs/skeleton-svelte';
 import {goto} from '$app/navigation';
 import {page} from '$app/state';
 import Logo from './Logo.svelte';import ThemeToggle from './ThemeToggle.svelte';import UserAvatar from './UserAvatar.svelte';import AddBox from './AddBox.svelte';import GlobalSearch from './GlobalSearch.svelte';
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
<header class="app-header">
 <a href="/carte" aria-label="CLAP, Collectif pour la Lecture Accessible et Partagée, carte" class="header-brand"><Logo/><span class="brand-name" aria-hidden="true"><strong>C</strong>ollectif pour la <strong>L</strong>ecture <strong>A</strong>ccessible et <strong>P</strong>artagée</span></a>
 <div class="header-search"><GlobalSearch/></div>
 <div class="header-actions">
  {#if user}<div class="header-add"><AddBox center={explorer.camera.center} onSaved={saved}/></div>
  {:else}<a class="hbtn hbtn-secondary header-add-locked" href={signupHref} title="Créez un compte pour ajouter une boîte"><Lock size={18} aria-hidden="true"/><span class="add-label">Ajouter une boîte</span><span class="sr-only"> (compte requis)</span></a>{/if}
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
</header>
<style>
 .app-header{display:grid;grid-template-columns:auto minmax(240px,480px) auto;justify-content:space-between;align-items:center;gap:24px;flex-shrink:0;padding:12px 24px;box-sizing:border-box;background:var(--page)}
 :root[data-theme=light] .app-header{background:#f6ead4}
 .header-brand{display:flex;align-items:center;justify-content:flex-start;gap:12px;min-width:var(--control-h-md);min-height:var(--control-h-md);border-radius:8px;text-decoration:none}
 .header-brand :global(.brand){width:40px}
 .brand-name{font-size:15px;line-height:20px;font-weight:400;color:#303870;white-space:nowrap}
 .brand-name strong{font-weight:700}
 :root:not([data-theme=light]) .brand-name{color:var(--text)}
 @media(max-width:1279px){.app-header{grid-template-columns:auto minmax(200px,320px) auto}}
 @media(max-width:1439px){.brand-name{font-size:12px;line-height:16px;white-space:normal;max-width:160px}}
 @media(max-width:1099px){.brand-name{font-size:11px;line-height:14px}}
 @media(max-width:1023px){.brand-name{display:none}}
 .header-search{min-width:0}
 .header-search :global(.gs-field){min-height:var(--control-h-md);height:var(--control-h-md)}
 .header-search :global(.gs-clear){width:var(--control-h-md);height:var(--control-h-md)}
 .header-actions{display:flex;align-items:center;gap:8px;flex-shrink:0}
 .header-add{display:flex}
 .hbtn,.header-add :global(.primary){display:inline-flex;align-items:center;justify-content:center;gap:8px;box-sizing:border-box;height:var(--control-h-md);min-height:var(--control-h-md);padding:0 16px;border:var(--shape-line) solid transparent;border-radius:var(--shape-radius);font-size:13px;font-weight:500;line-height:20px;text-decoration:none;white-space:nowrap;cursor:pointer}
 .hbtn-secondary{background:var(--outline-bg);color:var(--outline-text);border-color:var(--outline-line)}
 .hbtn-secondary:hover{background:var(--outline-hover);border-color:var(--accent);color:var(--accent)}
 .hbtn-primary,.header-add :global(.primary){background:var(--action);color:var(--on-action);border-color:var(--action)}
 .hbtn-primary:hover,.header-add :global(.primary:hover){background:color-mix(in srgb,var(--action) 90%,var(--action-shade))}
 .hbtn :global(svg),.header-add :global(.primary svg){flex-shrink:0}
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
  .app-header{grid-template-columns:auto minmax(0,1fr) auto;gap:16px;padding:12px 16px}
  .header-search{justify-self:end;width:auto}
  .header-search :global(.gs-trigger){width:var(--control-h-md);height:var(--control-h-md)}
  .add-label{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
  .header-add-locked{width:var(--control-h-md);padding:0}
  .header-add :global(.primary){width:var(--control-h-md);padding:0;font-size:0;gap:0}
  .header-add :global(.primary svg){width:18px;height:18px}
 }
 @media(max-width:700px){
  .app-header{grid-template-columns:auto 1fr auto;gap:0;height:56px;padding:0 8px 0 12px}
  .header-brand :global(.brand){width:40px}
  .header-brand{min-width:var(--control-h-lg);min-height:var(--control-h-lg)}
  .header-search :global(.gs-trigger){width:var(--control-h-lg);height:var(--control-h-lg)}
  .header-actions{gap:0}
  .hbtn,.header-add :global(.primary){height:var(--control-h-lg);min-height:var(--control-h-lg)}
  .header-add-locked,.header-add :global(.primary){width:var(--control-h-lg)}
  .hbtn{padding:0 12px}
  .signup{display:none}
  :global(.profile-trigger){width:var(--control-h-lg);height:var(--control-h-lg)}
  :global(.account-menu-item){min-height:var(--control-h-lg)}
 }
</style>
