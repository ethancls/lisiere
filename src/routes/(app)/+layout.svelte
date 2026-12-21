<script lang="ts">
 import {onMount} from 'svelte';
 import {page} from '$app/state';
 import AppHeader from '#lib/components/AppHeader.svelte';
 import MainNav from '#lib/components/MainNav.svelte';
 import {explorer} from '#lib/explorer.svelte.ts';
 let {data,children}=$props();
 const unread=$derived(explorer.unread??data.unread);
 const signupHref=$derived('/inscription?retour='+encodeURIComponent(page.url.pathname+page.url.search));
 onMount(()=>{
  if(data.user)void fetch('/api/notifications?pageSize=1').then(response=>response.ok?response.json():null).then(result=>{if(result)explorer.unread=result.unread;}).catch(()=>{});
 });
</script>
<div class="shell">
 {#if !data.user}<div class="visitor-announce" role="note"><p><strong>Mode visiteur.</strong>{' '}<span class="long">Créez un compte pour ajouter une boîte.</span></p><a href={signupHref}>Créer un compte</a></div>{/if}
 <AppHeader user={data.user}/>
 <MainNav signedIn={!!data.user} {unread}/>
 <div class="shell-content">{@render children()}</div>
</div>
<style>
 .shell{height:100svh;min-height:520px;display:flex;flex-direction:column;background:var(--page);color:var(--text)}
 .shell-content{flex:1;min-height:0;display:flex;flex-direction:column;overflow-y:auto}
 .visitor-announce{display:flex;align-items:center;justify-content:center;gap:8px 16px;flex-shrink:0;min-height:40px;padding:0 24px;background:var(--accent);color:var(--on-accent);font-size:13px;line-height:20px;text-align:center}
 .visitor-announce p{margin:0}
 .visitor-announce a{display:inline-flex;align-items:center;min-height:40px;color:inherit;font-weight:600;text-decoration:underline;text-underline-offset:3px;white-space:nowrap;border-radius:8px}
 .visitor-announce a:hover{text-decoration-thickness:2px}
 .visitor-announce a:focus-visible{outline:2px solid var(--on-accent);outline-offset:-2px}
 @media(max-width:700px){
  .shell{min-height:0}
  .shell-content{padding-bottom:calc(56px + env(safe-area-inset-bottom))}
  .visitor-announce{min-height:44px;padding:0 12px;font-size:12px;justify-content:space-between}
  .visitor-announce .long{display:none}
  .visitor-announce a{min-height:44px}
 }
</style>
