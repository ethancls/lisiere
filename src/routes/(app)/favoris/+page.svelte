<script lang="ts">
 import FavoritesPanel from '#lib/components/FavoritesPanel.svelte';
 import {explorer} from '#lib/explorer.svelte.ts';
 import {page} from '$app/state';
 $effect(()=>{explorer.remember('/favoris',page.url.search);});
</script>

<svelte:head><title>CLAP | Favoris</title></svelte:head>
<FavoritesPanel onUnread={count=>explorer.unread=count}/>
