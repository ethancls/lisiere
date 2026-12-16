<script lang="ts">
 import LoadingSkeleton from '#lib/components/LoadingSkeleton.svelte';
 import FavoriteButton from '#lib/components/FavoriteButton.svelte';
 import type {BookCopy, BookCopyPage} from '#lib/types/books.ts';

 let {total = $bindable<number | null>(null), canFavorite = false}: {total?: number | null; canFavorite?: boolean} = $props();
 let items = $state<BookCopy[]>([]), page = $state(0), hasMore = $state(false);
 let loading = $state(true), loadingMore = $state(false), error = $state(''), moreError = $state(''), retry = $state(0);
 const number = new Intl.NumberFormat('fr-FR');

 async function fetchPage(target: number, signal?: AbortSignal): Promise<BookCopyPage> {
  const response = await fetch('/api/books?page=' + target, {signal});
  if (!response.ok) throw new Error('Les livres n’ont pas pu être chargés.');
  return response.json();
 }

 $effect(() => {
  void retry;
  const controller = new AbortController();
  loading = true;
  error = '';
  fetchPage(1, controller.signal)
   .then(result => {
    items = result.items;
    page = result.page;
    hasMore = result.hasMore;
    total = result.total;
   })
   .catch(e => {
    if (!controller.signal.aborted) error = e instanceof Error ? e.message : 'Chargement indisponible.';
   })
   .finally(() => {
    if (!controller.signal.aborted) loading = false;
   });
  return () => controller.abort();
 });

 async function loadMore() {
  loadingMore = true;
  moreError = '';
  try {
   const result = await fetchPage(page + 1);
   items = [...items, ...result.items];
   page = result.page;
   hasMore = result.hasMore;
   total = result.total;
  } catch (e) {
   moreError = e instanceof Error ? e.message : 'Chargement indisponible.';
  } finally {
   loadingMore = false;
  }
 }

 function boxLabel(book: BookCopy) {
  const place = [book.boxAddress ?? 'Adresse non renseignée', `${book.postalCode} ${book.commune}`];
  return {name: book.boxReference ?? `Boîte #${book.boxId}`, place: place.join(' · ')};
 }
</script>

<div class="book-shelf">
 {#if loading}
  <div aria-hidden="true">{#each Array(5) as _}<LoadingSkeleton variant="list" announce={false}/>{/each}</div>
  <p class="sr-only" role="status">Chargement des livres…</p>
 {:else if error}
  <div class="book-state" role="alert">{error} <button type="button" onclick={() => retry++}>Réessayer</button></div>
 {:else if items.length === 0}
  <p class="book-state">Aucun livre n’est encore déposé dans les boîtes.</p>
 {:else}
  <ul class="book-list" aria-label="Livres déposés dans les boîtes">
   {#each items as book (book.id + '-' + book.boxId)}
    {@const box = boxLabel(book)}
    <li class="book-item">
     <strong class="book-title">{book.title}</strong>
     {#if book.author}<span class="book-author">{book.author}</span>{/if}
     {#if book.genre || book.publisher}<span class="book-meta">{[book.genre, book.publisher].filter(Boolean).join(' · ')}</span>{/if}
     <span class="book-box"><span class="sr-only">Dans la boîte : </span>{box.name}<br/>{box.place}</span>
     {#if canFavorite}{#if book.reference}<FavoriteButton type="livre" cible={book.reference} title={book.title} author={book.author} initial={book.favorite} label={book.title}/>{/if}{/if}
    </li>
   {/each}
  </ul>
  {#if hasMore}
   <div class="book-more">
    <button type="button" class="book-more-button" disabled={loadingMore} onclick={loadMore}>Voir plus</button>
    {#if loadingMore}<span role="status">Chargement des livres…</span>{/if}
    {#if moreError}<span role="alert">{moreError}</span>{/if}
   </div>
  {/if}
  <p class="book-count" aria-live="polite">{number.format(items.length)} affichés sur {number.format(total ?? 0)} {total === 1 ? 'livre' : 'livres'}</p>
 {/if}
</div>

<style>
 .book-shelf{max-width:720px;margin:0 auto;padding:8px 0 24px}
 .book-list{list-style:none;margin:0;padding:0}
 .book-item{display:flex;flex-direction:column;gap:4px;padding:16px;border-bottom:1px solid var(--border)}
 .book-title{font-size:14px;font-weight:500;line-height:1.5;color:var(--text);overflow-wrap:anywhere}
 .book-author{font-size:13px;color:var(--text-secondary);overflow-wrap:anywhere}
 .book-meta{font-size:12px;color:var(--muted);overflow-wrap:anywhere}
 .book-box{margin-top:4px;font-size:12px;line-height:1.5;color:var(--text-secondary);overflow-wrap:anywhere}
 .book-state{padding:16px;font-size:13px;color:var(--text-secondary)}
 .book-state button,.book-more-button{color:var(--accent);text-decoration:underline;padding:8px}
 .book-more{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;padding:16px;font-size:13px;color:var(--text-secondary)}
 .book-more-button{min-height:44px;padding:8px 20px;border:1px solid var(--border);border-radius:var(--control-radius);text-decoration:none;color:var(--text)}
 .book-more-button:disabled{opacity:.5;cursor:default}
 .book-count{padding:0 16px;font-size:12px;color:var(--muted);text-align:center;font-variant-numeric:tabular-nums}
 .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
</style>
