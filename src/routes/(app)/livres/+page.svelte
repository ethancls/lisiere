<script lang="ts">
 import BookShelf from '#lib/components/BookShelf.svelte';
 import ListPage from '#lib/components/ListPage.svelte';
 let {data} = $props();
 let total = $state<number | null>(null);
 const number = new Intl.NumberFormat('fr-FR');
</script>

<svelte:head><title>CLAP | Livres</title></svelte:head>
<ListPage title="Livres" count={total === null ? '' : `${number.format(total)} ${total === 1 ? 'livre' : 'livres'}`}>
 <BookShelf bind:total canFavorite={!!data.user}/>
</ListPage>
