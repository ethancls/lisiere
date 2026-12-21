<script lang="ts">
 import {onMount} from 'svelte';
 import AppHeader from '#lib/components/AppHeader.svelte';
 import MainNav from '#lib/components/MainNav.svelte';
 import {Toast} from '#lib/components/ui';
 import {explorer} from '#lib/explorer.svelte.ts';
 let {data,children}=$props();
 const unread=$derived(explorer.unread??data.unread);
 onMount(()=>{
  if(data.user)void fetch('/api/notifications?pageSize=1').then(response=>response.ok?response.json():null).then(result=>{if(result)explorer.unread=result.unread;}).catch(()=>{});
 });
</script>
<div class="shell">
 {#if !data.user}<div class="visitor-announce" role="note"><p><strong>Mode visiteur.</strong> <span class="long">Créez un compte ou connectez-vous pour ajouter une boîte.</span><span class="short">Compte requis pour ajouter une boîte.</span></p></div>{/if}
 <AppHeader user={data.user} unread={data.user?unread:0}/>
 <MainNav signedIn={!!data.user} {unread}/>
 <div class="shell-content">{@render children()}</div>
 <Toast/>
</div>
<style>
 .shell{height:100svh;min-height:520px;display:flex;flex-direction:column;background:var(--page);color:var(--text)}
 .shell-content{flex:1;min-height:0;display:flex;flex-direction:column;overflow-y:auto}
 .visitor-announce{display:flex;align-items:center;justify-content:center;gap:8px 16px;flex-shrink:0;min-height:40px;padding:0 24px;background:var(--accent);color:var(--on-accent);font-size:13px;line-height:20px;text-align:center}
 .visitor-announce p{margin:0}
 .visitor-announce .short{display:none}
 @media(max-width:700px){
  .shell{min-height:0}
  .shell-content{padding-bottom:calc(56px + env(safe-area-inset-bottom))}
  .visitor-announce{min-height:36px;padding:0 12px;font-size:12px}
  .visitor-announce .long{display:none}
  .visitor-announce .short{display:inline}
 }
 @media(max-width:360px){.visitor-announce{padding:0 4px;font-size:11px}}
</style>
