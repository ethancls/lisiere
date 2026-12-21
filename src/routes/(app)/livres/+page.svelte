<script lang="ts">
 import BookShelf from '#lib/components/BookShelf.svelte';
 let {data} = $props();
 let total = $state<number | null>(null);
 const number = new Intl.NumberFormat('fr-FR');
</script>

<svelte:head><title>CLAP | Livres</title></svelte:head>
<main class="books-page">
 <div class="books-head">
  <h1>Livres</h1>
  <span aria-live="polite">{total === null ? '' : `${number.format(total)} ${total === 1 ? 'livre' : 'livres'}`}</span>
 </div>
 <BookShelf bind:total canFavorite={!!data.user}/>
</main>

<style>
 .books-page{width:100%;max-width:1272px;margin:0 auto;padding:16px 16px 0;box-sizing:border-box}
 .books-head{display:flex;align-items:baseline;gap:12px}
 .books-head h1{margin:0;font-size:20px;font-weight:500;letter-spacing:-.4px}
 .books-head span{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
 @media(min-width:1001px){.books-page{padding:24px 24px 0}}
</style>
