<script lang="ts">
 import type {BoxBook} from '#lib/types/books.ts';
 import BookCover from '#lib/components/ui/BookCover.svelte';
 import {Button,Dialog,IconButton,toast} from '#lib/components/ui';
 import AddBookDialog from '#lib/components/AddBookDialog.svelte';
 import Plus from 'phosphor-svelte/lib/PlusIcon';
 import Star from 'phosphor-svelte/lib/StarIcon';
 import Trash from 'phosphor-svelte/lib/TrashIcon';

 let {boxId,boxName = '',onDeposited,onRemoved,canFavorite = false}: {boxId: string;boxName?: string;onDeposited: ()=>void;onRemoved?: ()=>void;canFavorite?: boolean} = $props();
 const numericId = $derived(boxId.replace(/^pg:/, ''));
 const endpoint = $derived('/api/boxes/' + encodeURIComponent(numericId) + '/books');
 const loginHref = $derived('/connexion?retour=' + encodeURIComponent('/carte?boite=' + numericId));
 let books = $state<BoxBook[]>([]);
 let loading = $state(true), listError = $state(''), retry = $state(0);
 let addOpen = $state(false);
 let toDelete = $state<BoxBook | null>(null), deleting = $state(false), deleteError = $state('');
 let favoritePending = $state<number | null>(null);

 $effect(() => {
  void retry;
  const controller = new AbortController();
  loading = true;
  listError = '';
  void fetch(endpoint, {signal: controller.signal}).then(async response => {
   const data = await response.json();
   if (!response.ok) throw new Error(data.message);
   if (!controller.signal.aborted) books = data.books;
  }).catch(() => {
   if (!controller.signal.aborted) listError = 'Les livres n’ont pas pu être chargés.';
  }).finally(() => {
   if (!controller.signal.aborted) loading = false;
  });
  return () => controller.abort();
 });

 async function toggleFavorite(book: BoxBook) {
  if (!book.reference || favoritePending !== null) return;
  const next = !book.favorite;
  favoritePending = book.id;
  try {
   const response = await fetch(next ? '/api/favoris' : '/api/favoris/livre/' + encodeURIComponent(book.reference), next
    ? {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({type: 'livre', reference: book.reference, title: book.title, author: book.author})}
    : {method: 'DELETE'});
   const data = await response.json().catch(() => null);
   if (!response.ok) throw new Error(data?.message);
   book.favorite = next;
   toast(next ? 'Ajouté aux favoris' : 'Retiré des favoris');
  } catch (e) {
   toast(e instanceof Error && e.message ? e.message : 'Mise à jour du favori impossible. Réessayez.');
  } finally {
   favoritePending = null;
  }
 }

 async function confirmDelete() {
  if (!toDelete || deleting) return;
  const book = toDelete;
  deleting = true;
  deleteError = '';
  try {
   const response = await fetch('/api/exemplaires/' + book.id, {method: 'DELETE'});
   const data = await response.json().catch(() => null);
   if (!response.ok) {
    deleteError = data?.message ?? 'La suppression n’a pas pu aboutir. Réessayez dans un instant.';
    return;
   }
   toDelete = null;
   toast('Livre supprimé');
   retry++;
   onRemoved?.();
  } catch {
   deleteError = 'Impossible de confirmer la suppression. Vérifiez votre connexion et réessayez.';
  } finally {
   deleting = false;
  }
 }
</script>

<section class="box-books" aria-label="Livres dans cette boîte">
 <div class="head">
  <h3>Livres dans cette boîte</h3>
  {#if canFavorite}
   <Button variant="primary" onclick={() => addOpen = true}><Plus size={16}/>Ajouter un livre</Button>
  {/if}
 </div>
 {#if !canFavorite}<p class="visitor-hint"><a href={loginHref}>Connectez-vous pour ajouter un livre</a></p>{/if}
 <div aria-busy={loading}>
  {#if loading}<p role="status">Chargement des livres…</p>
  {:else if listError}<p role="alert" class="list-error">{listError}</p><Button onclick={() => retry++}>Réessayer</Button>
  {:else}
   <ul>
    {#each books as book (book.id)}
     <li>
      <BookCover size="sm" title={book.title} isbn={book.isbn}/>
      <div class="book-text">
       <strong>{book.title}</strong>
       {#if book.author}<span>{book.author}</span>{/if}
       {#if book.genre}<span class="genre">{book.genre}</span>{/if}
      </div>
      {#if canFavorite || book.mine}
       <div class="book-actions">
        {#if canFavorite && book.reference}
         <IconButton variant="ghost" aria-label={(book.favorite ? 'Retirer des favoris : ' : 'Ajouter aux favoris : ') + book.title} aria-pressed={book.favorite} disabled={favoritePending === book.id} onclick={() => void toggleFavorite(book)}><Star weight={book.favorite ? 'fill' : 'regular'}/></IconButton>
        {/if}
        {#if book.mine}
         <IconButton variant="ghost" aria-label={'Supprimer : ' + book.title} onclick={() => {deleteError = ''; toDelete = book;}}><Trash/></IconButton>
        {/if}
       </div>
      {/if}
     </li>
    {:else}
     <li class="empty">Aucun livre renseigné pour le moment.</li>
    {/each}
   </ul>
  {/if}
 </div>
</section>

{#if canFavorite}<AddBookDialog bind:open={addOpen} {boxId} {boxName} onDeposited={() => {retry++; onDeposited();}}/>{/if}

<Dialog open={toDelete !== null} onOpenChange={next => {if (!next) toDelete = null;}} title="Supprimer ce livre ?" description={toDelete?.title ?? ''} closeOnEscape={!deleting} closeOnInteractOutside={!deleting}>
 <p class="confirm-text">Ce livre sera retiré de la boîte{boxName ? ' ' + boxName : ''}. Cette action est définitive.</p>
 {#if deleteError}<p class="confirm-error" role="alert">{deleteError}</p>{/if}
 {#snippet footer()}
  <Button size="lg" disabled={deleting} onclick={() => toDelete = null}>Annuler</Button>
  <Button size="lg" variant="danger" disabled={deleting} onclick={() => void confirmDelete()}>{deleting ? 'Suppression…' : 'Supprimer'}</Button>
 {/snippet}
</Dialog>

<style>
 .box-books{border-top:1px solid var(--border);margin-top:16px;padding-top:16px;font-size:13px;overflow-wrap:anywhere}
 .head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px}
 h3{font-size:14px;margin:0}
 .visitor-hint{margin:8px 0 0}
 .visitor-hint a{display:inline-flex;align-items:center;min-height:40px;color:var(--accent);text-decoration:underline}
 @media(max-width:700px){.visitor-hint a{min-height:var(--control-h-lg)}}
 .list-error{color:var(--negative)}
 ul{padding:0;margin:8px 0 0;list-style:none}
 li{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--border)}
 li:last-child{border-bottom:0}
 li.empty{display:block;color:var(--text-secondary)}
 .book-text{display:grid;gap:2px;flex:1;min-width:0;line-height:1.4}
 .book-text strong{font-weight:500}
 .book-text span{color:var(--text-secondary)}
 .genre{font-size:12px}
 .book-actions{display:flex;flex-shrink:0;gap:0}
 .confirm-text{margin:0;font-size:14px;line-height:1.6;color:var(--text-secondary)}
 .confirm-error{margin:12px 0 0;font-size:13px;color:var(--negative)}
</style>
