<script lang="ts">
 import {onMount} from 'svelte';
 import {pagedList} from '#lib/paged-list.svelte.ts';
 import LoadingSkeleton from '#lib/components/LoadingSkeleton.svelte';
 import {minTitleQueryLength, maxTitleQueryLength, bookLookupSource, type BookCandidate} from '#lib/types/book-lookup.ts';
 import {bookReference, maxFavoriteAuthorLength, type AppNotification, type FavoriteBook, type FavoriteBox, type FavoriteType} from '#lib/types/favorites.ts';
 import Plus from 'phosphor-svelte/lib/PlusIcon';

 let {onUnread}: {onUnread?: (count: number) => void} = $props();
 const maxResults = 6;
 let query = $state(''), searching = $state(false), searchStatus = $state(''), candidates = $state<BookCandidate[]>([]), addError = $state('');
 let addingReference = $state('');
 const number = new Intl.NumberFormat('fr-FR');
 const dateFormat = new Intl.DateTimeFormat('fr-FR', {dateStyle: 'medium', timeStyle: 'short'});
 let unread = $state(0), markError = $state(''), marking = $state(false), removeError = $state('');

 const notes = pagedList<AppNotification>('/api/notifications?pageSize=20', result => {
  if (result.unread === undefined) return;
  unread = result.unread;
  onUnread?.(unread);
 });
 const boxes = pagedList<FavoriteBox>('/api/favoris?type=boite&pageSize=20');
 const books = pagedList<FavoriteBook>('/api/favoris?type=livre&pageSize=20');
 const bookReferences = $derived(new Set(books.items.map(book => book.reference)));

 onMount(() => {
  void notes.reload();
  void boxes.reload();
  void books.reload();
 });

 async function markAllRead() {
  marking = true;
  markError = '';
  try {
   const response = await fetch('/api/notifications/read', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({all: true})});
   const data = await response.json();
   if (!response.ok) throw new Error(data.message);
   notes.update(note => ({...note, unread: false}));
   unread = 0;
   onUnread?.(0);
  } catch (e) {
   markError = e instanceof Error ? e.message : 'Mise à jour impossible. Réessayez.';
  } finally {
   marking = false;
  }
 }

 async function searchBooks(event: SubmitEvent) {
  event.preventDefault();
  const title = query.trim().replace(/\s+/g, ' ');
  const length = [...title].length;
  addError = '';
  if (length < minTitleQueryLength || length > maxTitleQueryLength) {
   candidates = [];
   searchStatus = `Saisissez entre ${minTitleQueryLength} et ${maxTitleQueryLength} caractères.`;
   return;
  }
  searching = true;
  searchStatus = 'Recherche en cours…';
  try {
   const response = await fetch('/api/book-lookup?' + new URLSearchParams({title}));
   const data = await response.json();
   if (!response.ok) throw new Error(data.message);
   candidates = (data.suggestions as BookCandidate[]).slice(0, maxResults);
   searchStatus = candidates.length ? `${candidates.length} résultat${candidates.length > 1 ? 's' : ''}.` : 'Aucun livre trouvé pour cette recherche.';
  } catch (e) {
   candidates = [];
   searchStatus = e instanceof Error ? e.message : 'Recherche indisponible. Réessayez.';
  } finally {
   searching = false;
  }
 }

 async function addBook(candidate: BookCandidate) {
  const reference = bookReference(candidate.isbn, candidate.workKey);
  if (!reference) return;
  addingReference = reference;
  addError = '';
  try {
   const response = await fetch('/api/favoris', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({type: 'livre', reference, title: candidate.title, author: candidate.author && candidate.author.length <= maxFavoriteAuthorLength ? candidate.author : null})});
   const data = await response.json();
   if (!response.ok) throw new Error(data.message);
   searchStatus = `« ${candidate.title} » ajouté aux livres favoris.`;
   await books.reload();
  } catch (e) {
   addError = e instanceof Error ? e.message : 'Le favori n’a pas pu être ajouté. Réessayez.';
  } finally {
   addingReference = '';
  }
 }

 async function removeFavorite(type: FavoriteType, cible: string, removeLocally: () => void) {
  removeError = '';
  try {
   const response = await fetch(`/api/favoris/${type}/${encodeURIComponent(cible)}`, {method: 'DELETE', headers: {'Content-Type': 'application/json'}});
   const data = await response.json();
   if (!response.ok) throw new Error(data.message);
   removeLocally();
  } catch (e) {
   removeError = e instanceof Error ? e.message : 'Le favori n’a pas pu être retiré. Réessayez.';
  }
 }

 function boxName(reference: string | null, id: number) {
  return reference ?? `Boîte #${id}`;
 }
 function formatDate(value: string) {
  return dateFormat.format(new Date(value));
 }
</script>

<section class="favorites-panel" aria-label="Favoris et notifications">
 <section class="fav-section" aria-labelledby="fav-notifications-title">
  <div class="fav-heading">
   <h2 id="fav-notifications-title">Notifications</h2>
   <span class="fav-count" aria-live="polite">{#if unread > 0}{number.format(unread)} non lue{unread > 1 ? 's' : ''}{/if}</span>
   <button type="button" class="fav-action" disabled={marking || unread === 0} onclick={markAllRead}>Tout marquer comme lu</button>
  </div>
  {#if markError}<p class="fav-error" role="alert">{markError}</p>{/if}
  {#if notes.loading && !notes.loaded}
   <LoadingSkeleton variant="list" label="Chargement des notifications"/>
  {:else if notes.error && !notes.loaded}
   <p class="fav-state" role="alert">{notes.error} <button type="button" onclick={() => notes.reload()}>Réessayer</button></p>
  {:else if notes.items.length === 0}
   <p class="fav-state">Aucune notification. Mettez une boîte ou un livre en favori pour être prévenu d’un nouveau dépôt.</p>
  {:else}
   <ul class="fav-list">
    {#each notes.items as note (note.id)}
     <li class="fav-item notification" class:unread={note.unread}>
      {#if note.unread}<span class="sr-only">Non lue : </span><span class="unread-dot" aria-hidden="true"></span>{/if}
      <div class="fav-text">
       <strong class="fav-kind">{note.type === 'livre' ? 'Livre favori déposé' : 'Nouveau livre dans une boîte favorite'}</strong>
       <span class="fav-title">« {note.title} »{#if note.author}, {note.author}{/if}</span>
       <span class="fav-meta">Dans la boîte {note.boxReference ?? `#${note.boxId}`}, {note.boxAddress ?? 'adresse non renseignée'}, {note.postalCode} {note.commune}</span>
       <time class="fav-meta" datetime={note.createdAt}>{formatDate(note.createdAt)}</time>
      </div>
     </li>
    {/each}
   </ul>
   {#if notes.hasMore}<button type="button" class="fav-more" disabled={notes.loading} onclick={() => notes.more()}>Voir plus</button>{/if}
   {#if notes.error && notes.loaded}<p class="fav-error" role="alert">{notes.error}</p>{/if}
  {/if}
 </section>

 <section class="fav-section" aria-labelledby="fav-boxes-title">
  <div class="fav-heading">
   <h2 id="fav-boxes-title">Boîtes favorites</h2>
   {#if boxes.loaded}<span class="fav-count">{number.format(boxes.total)}</span>{/if}
  </div>
  {#if removeError}<p class="fav-error" role="alert">{removeError}</p>{/if}
  {#if boxes.loading && !boxes.loaded}
   <LoadingSkeleton variant="list" label="Chargement des boîtes favorites"/>
  {:else if boxes.error && !boxes.loaded}
   <p class="fav-state" role="alert">{boxes.error} <button type="button" onclick={() => boxes.reload()}>Réessayer</button></p>
  {:else if boxes.items.length === 0}
   <p class="fav-state">Aucune boîte en favori. Ouvrez une boîte sur la carte et choisissez « Ajouter aux favoris ».</p>
  {:else}
   <ul class="fav-list">
    {#each boxes.items as box (box.id)}
     <li class="fav-item">
      <div class="fav-text">
       <strong class="fav-kind">{boxName(box.reference, box.id)}</strong>
       <span class="fav-meta">{box.address ?? 'Adresse non renseignée'}, {box.postalCode} {box.commune}</span>
      </div>
      <button type="button" class="fav-remove" aria-label={'Retirer des favoris : ' + boxName(box.reference, box.id)} onclick={() => removeFavorite('boite', String(box.id), () => boxes.remove(item => item.id === box.id))}>Retirer</button>
     </li>
    {/each}
   </ul>
   {#if boxes.hasMore}<button type="button" class="fav-more" disabled={boxes.loading} onclick={() => boxes.more()}>Voir plus</button>{/if}
  {/if}
 </section>

 <section class="fav-section" aria-labelledby="fav-books-title">
  <div class="fav-heading">
   <h2 id="fav-books-title">Livres favoris</h2>
   {#if books.loaded}<span class="fav-count">{number.format(books.total)}</span>{/if}
  </div>
  <form class="book-search" role="search" aria-label="Ajouter un livre par son nom" onsubmit={searchBooks}>
   <label for="fav-book-search">Rechercher un livre par son nom</label>
   <div class="search-row">
    <input id="fav-book-search" class="input" type="search" autocomplete="off" maxlength={maxTitleQueryLength} bind:value={query} aria-describedby="fav-book-status" readonly={searching}/>
    <button type="submit" class="fav-action" disabled={searching}>{searching ? 'Recherche…' : 'Chercher'}</button>
   </div>
   <p id="fav-book-status" class="fav-meta" role="status">{searchStatus}</p>
   <p class="fav-meta source">{bookLookupSource}</p>
  </form>
  {#if addError}<p class="fav-error" role="alert">{addError}</p>{/if}
  {#if candidates.length}
   <ul class="fav-list results" aria-label="Résultats de recherche">
    {#each candidates as candidate, index (index)}
     {@const reference = bookReference(candidate.isbn, candidate.workKey)}
     <li class="fav-item">
      <div class="fav-text">
       <strong class="fav-kind">{candidate.title}</strong>
       <span class="fav-meta">{[candidate.author, candidate.year].filter(Boolean).join(', ') || 'Auteur inconnu'}</span>
      </div>
      {#if !reference}
       <span class="fav-meta">Référence indisponible</span>
      {:else if bookReferences.has(reference)}
       <span class="fav-meta">Déjà en favori</span>
      {:else}
       <button type="button" class="fav-add" disabled={addingReference === reference} onclick={() => addBook(candidate)}><Plus size={16} aria-hidden="true"/><span>Ajouter aux favoris<span class="sr-only"> : {candidate.title}</span></span></button>
      {/if}
     </li>
    {/each}
   </ul>
  {/if}
  {#if books.loading && !books.loaded}
   <LoadingSkeleton variant="list" label="Chargement des livres favoris"/>
  {:else if books.error && !books.loaded}
   <p class="fav-state" role="alert">{books.error} <button type="button" onclick={() => books.reload()}>Réessayer</button></p>
  {:else if books.items.length === 0}
   <p class="fav-state">Aucun livre en favori. Choisissez « Ajouter aux favoris » sur un livre d’une boîte : vous serez prévenu quand un exemplaire est déposé.</p>
  {:else}
   <ul class="fav-list">
    {#each books.items as book (book.reference)}
     <li class="fav-item">
      <div class="fav-text">
       <strong class="fav-kind">{book.title}</strong>
       {#if book.author}<span class="fav-meta">{book.author}</span>{/if}
       <span class="fav-meta">{book.boxId === null ? 'Pas encore déposé dans une boîte' : `Dans la boîte ${book.boxReference ?? '#' + book.boxId}, ${book.boxAddress ?? 'adresse non renseignée'}, ${book.postalCode} ${book.commune}`}</span>
      </div>
      <button type="button" class="fav-remove" aria-label={'Retirer des favoris : ' + book.title} onclick={() => removeFavorite('livre', book.reference, () => books.remove(item => item.reference === book.reference))}>Retirer</button>
     </li>
    {/each}
   </ul>
   {#if books.hasMore}<button type="button" class="fav-more" disabled={books.loading} onclick={() => books.more()}>Voir plus</button>{/if}
  {/if}
 </section>
</section>

<style>
 .favorites-panel{position:absolute;inset:0;overflow:auto;padding:0 16px 24px;background:var(--surface)}
 .fav-section{max-width:720px;margin:0 auto;padding-top:16px}
 .fav-section+.fav-section{border-top:1px solid var(--border);margin-top:16px}
 .fav-heading{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:0 0 8px}
 h2{font-size:14px;font-weight:500;margin:0;color:var(--text)}
 .fav-count{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
 .fav-action{margin-left:auto;min-height:40px;padding:8px 12px;border:1px solid var(--border);border-radius:var(--control-radius);background:transparent;font-size:12px;color:var(--text-secondary)}
 .fav-action:disabled{opacity:.5;cursor:default}
 .fav-list{list-style:none;margin:0;padding:0}
 .fav-item{display:flex;align-items:flex-start;gap:12px;padding:12px 0;border-bottom:1px solid var(--border);min-width:0}
 .fav-text{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1 1 auto}
 .fav-kind{font-size:14px;font-weight:500;line-height:1.5;color:var(--text);overflow-wrap:anywhere}
 .fav-title{font-size:13px;color:var(--text);overflow-wrap:anywhere}
 .fav-meta{font-size:12px;line-height:1.5;color:var(--text-secondary);overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
 .notification.unread .fav-kind{color:var(--accent)}
 .unread-dot{flex:0 0 auto;width:8px;height:8px;margin-top:8px;border-radius:50%;background:var(--accent)}
 .fav-state{padding:12px 0;font-size:13px;color:var(--text-secondary)}
 .fav-error{font-size:12px;color:var(--negative);margin:8px 0 0}
 .fav-state button,.fav-more{color:var(--accent);text-decoration:underline;padding:8px}
 .fav-more{display:block;margin:12px auto 0;min-height:44px;padding:8px 20px;border:1px solid var(--border);border-radius:var(--control-radius);color:var(--text);text-decoration:none}
 .fav-more:disabled{opacity:.5;cursor:default}
 .fav-remove{flex:0 0 auto;min-height:40px;padding:8px 12px;border:1px solid var(--border);border-radius:var(--control-radius);background:transparent;font-size:12px;color:var(--text-secondary)}
 .fav-remove:hover{color:var(--negative);border-color:var(--negative)}
 .book-search{display:grid;gap:4px;padding:8px 0 12px}
 .book-search label{font-size:13px;font-weight:500;color:var(--text)}
 .search-row{display:flex;gap:8px;align-items:stretch}
 .search-row .input{flex:1 1 auto;min-width:0;min-height:44px;padding:8px;border:1px solid var(--field-border);border-radius:8px;background:var(--field);color:var(--text);font-size:16px}
 .search-row .fav-action{min-height:44px;padding:0 16px;border-radius:8px;color:var(--on-action);background:var(--action);border:0;font-size:13px;font-weight:500}
 .search-row .fav-action:disabled{opacity:.6}
 .source{margin:0}
 .fav-add{flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:8px 12px;border:1px solid var(--accent);border-radius:var(--control-radius);background:transparent;font-size:12px;color:var(--accent)}
 .fav-add:disabled{opacity:.6}
 .results{margin-bottom:8px}
 .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
 @media(max-width:380px){.fav-item{flex-wrap:wrap}.fav-remove{margin-left:auto}.fav-action{margin-left:0}}
</style>
