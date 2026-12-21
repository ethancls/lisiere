<script lang="ts">
 import {Button, Dialog, Field, IconButton, TextInput, toast} from '#lib/components/ui';
 import type {Snippet} from 'svelte';
 import LoadingSkeleton from '#lib/components/LoadingSkeleton.svelte';
 import BookCover from '#lib/components/ui/BookCover.svelte';
 import {boxHref, boxName, plural} from '#lib/components/favorites-format.ts';
 import type {pagedList} from '#lib/paged-list.svelte.ts';
 import {minTitleQueryLength, maxTitleQueryLength, bookLookupSource, type BookCandidate} from '#lib/types/book-lookup.ts';
 import {bookReference, maxFavoriteAuthorLength, type FavoriteBook} from '#lib/types/favorites.ts';
 import Plus from 'phosphor-svelte/lib/PlusIcon';
 import MapPin from 'phosphor-svelte/lib/MapPinIcon';
 import Star from 'phosphor-svelte/lib/StarIcon';

 let {tabs, books, openFollow = $bindable(false)}: {tabs: Snippet; books: ReturnType<typeof pagedList<FavoriteBook>>; openFollow?: boolean} = $props();
 const maxResults = 8;
 let busy = $state(''), error = $state('');
 let query = $state(''), searching = $state(false), searchStatus = $state(''), candidates = $state<BookCandidate[]>([]), addingReference = $state(''), addError = $state('');
 const followed = $derived(new Set(books.items.map(book => book.reference)));
 const isbnOf = (reference: string) => reference.startsWith('isbn:') ? reference.slice(5) : null;

 async function call(request: Promise<Response>) {
  const response = await request;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message ?? 'Mise à jour impossible. Réessayez.');
  return data;
 }

 const follow = (reference: string, title: string, author: string | null) => call(fetch('/api/favoris', {
  method: 'POST', headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({type: 'livre', reference, title, author: author && author.length <= maxFavoriteAuthorLength ? author : null})
 }));

 async function unfollow(book: FavoriteBook) {
  error = '';
  busy = book.reference;
  try {
   await call(fetch(`/api/favoris/livre/${encodeURIComponent(book.reference)}`, {method: 'DELETE'}));
   books.remove(item => item.reference === book.reference);
   toast(`« ${book.title} » n’est plus suivi.`, {action: {label: 'Annuler', onClick: () => restore(book)}});
  } catch (e) {
   error = e instanceof Error ? e.message : 'Le favori n’a pas pu être retiré. Réessayez.';
  } finally {
   busy = '';
  }
 }

 async function restore(book: FavoriteBook) {
  try {
   await follow(book.reference, book.title, book.author);
   await books.reload();
  } catch (e) {
   toast(e instanceof Error ? e.message : 'Le favori n’a pas pu être rétabli.');
  }
 }

 async function search(event: SubmitEvent) {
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
   const data = await call(fetch('/api/book-lookup?' + new URLSearchParams({title})));
   candidates = (data.suggestions as BookCandidate[]).slice(0, maxResults);
   searchStatus = candidates.length ? plural(candidates.length, 'résultat.', 'résultats.') : 'Aucun livre trouvé pour cette recherche.';
  } catch (e) {
   candidates = [];
   searchStatus = e instanceof Error ? e.message : 'Recherche indisponible. Réessayez.';
  } finally {
   searching = false;
  }
 }

 async function add(candidate: BookCandidate) {
  const reference = bookReference(candidate.isbn, candidate.workKey);
  if (!reference) return;
  addingReference = reference;
  addError = '';
  try {
   await follow(reference, candidate.title, candidate.author);
   searchStatus = `« ${candidate.title} » est maintenant suivi.`;
   await books.reload();
  } catch (e) {
   addError = e instanceof Error ? e.message : 'Le favori n’a pas pu être ajouté. Réessayez.';
  } finally {
   addingReference = '';
  }
 }
</script>

<section class="fav-block" aria-labelledby="fav-books-title">
 <h2 class="sr-only" id="fav-books-title">Livres suivis</h2>
 <div class="list-toolbar">
  {@render tabs()}
  <span class="list-action"><Button variant="primary" onclick={() => openFollow = true}><Plus aria-hidden="true"/>Suivre un livre</Button></span>
 </div>
 {#if error}<p class="fav-error" role="alert">{error}</p>{/if}
 {#if books.loading && !books.loaded}
  <ul class="tile-grid" aria-hidden="true">{#each Array(4) as _}<li class="tile skeleton"><LoadingSkeleton variant="list" announce={false}/></li>{/each}</ul>
  <p class="sr-only" role="status">Chargement des livres suivis</p>
 {:else if books.error && !books.loaded}
  <div class="list-state" role="alert"><p>{books.error}</p><Button onclick={() => books.reload()}>Réessayer</Button></div>
 {:else if books.items.length === 0}
  <div class="list-state">
   <p>Aucun livre suivi. Suivez un livre pour être prévenu dès qu’un exemplaire est déposé dans une boîte.</p>
   <div class="fav-empty-actions"><Button variant="primary" href="/livres">Parcourir les livres</Button><Button variant="secondary" onclick={() => openFollow = true}>Suivre un livre</Button></div>
  </div>
 {:else}
  <ul class="tile-grid">
   {#each books.items as book (book.reference)}
    <li class="tile">
     <div class="tile-main">
      <BookCover title={book.title} isbn={isbnOf(book.reference)} size="md"/>
      <div class="tile-text">
       <strong class="tile-title">{book.title}</strong>
       {#if book.author}<span class="tile-line">{book.author}</span>{/if}
       {#if book.boxId === null}
        <span class="tile-meta">Pas encore déposé</span>
       {:else if book.boxCount > 1}
        <span class="tile-meta">Dans {book.boxCount} boîtes</span>
       {:else}
        <span class="tile-meta">Dans « {boxName(book.boxReference, book.boxId)} », {book.boxAddress ?? 'adresse non renseignée'}, {book.postalCode} {book.commune}</span>
       {/if}
      </div>
     </div>
     <div class="tile-actions">
      {#if book.boxId !== null}<span class="tile-primary"><Button href={boxHref(book.boxId)} aria-label={'Voir sur la carte : ' + book.title}><MapPin aria-hidden="true"/>Voir sur la carte</Button></span>{/if}
      <IconButton variant="ghost" disabled={busy === book.reference} aria-label={'Ne plus suivre : ' + book.title} title="Ne plus suivre" onclick={() => unfollow(book)}><Star weight="fill" color="var(--accent)" aria-hidden="true"/></IconButton>
     </div>
    </li>
   {/each}
  </ul>
  {#if books.hasMore}<div class="list-more"><Button variant="secondary" disabled={books.loading} onclick={() => books.more()}>Voir plus</Button></div>{/if}
  {#if books.error && books.loaded}<p class="fav-error" role="alert">{books.error}</p>{/if}
 {/if}
</section>

<Dialog bind:open={openFollow} title="Suivre un livre" description="Vous serez prévenu dès qu’un exemplaire est déposé dans une boîte.">
 <form class="follow-form" role="search" onsubmit={search}>
  <Field label="Titre du livre" help={`${minTitleQueryLength} à ${maxTitleQueryLength} caractères`}>
   {#snippet children(props)}
    <div class="follow-row">
     <TextInput id={props.id} aria-describedby={props.describedby} invalid={props.invalid} type="search" autocomplete="off" maxlength={maxTitleQueryLength} bind:value={query} readonly={searching}/>
     <Button type="submit" variant="primary" size="lg" disabled={searching}>{searching ? 'Recherche…' : 'Chercher'}</Button>
    </div>
   {/snippet}
  </Field>
  <p class="meta" role="status">{searchStatus}</p>
 </form>
 {#if addError}<p class="fav-error" role="alert">{addError}</p>{/if}
 {#if candidates.length}
  <ul class="fav-list" aria-label="Résultats de recherche">
   {#each candidates as candidate, index (index)}
    {@const reference = bookReference(candidate.isbn, candidate.workKey)}
    <li class="book">
     <BookCover title={candidate.title} isbn={candidate.isbn} coverId={candidate.coverId} size="sm"/>
     <div class="book-text">
      <strong>{candidate.title}</strong>
      <span class="meta">{[candidate.author, candidate.year].filter(Boolean).join(', ') || 'Auteur inconnu'}</span>
     </div>
     {#if !reference}
      <span class="meta">Référence indisponible</span>
     {:else if followed.has(reference)}
      <span class="meta">Déjà suivi</span>
     {:else}
      <Button variant="secondary" disabled={addingReference === reference} aria-label={'Suivre : ' + candidate.title} onclick={() => add(candidate)}>Suivre</Button>
     {/if}
    </li>
   {/each}
  </ul>
  <p class="meta source">{bookLookupSource}</p>
 {/if}
</Dialog>

<style>
 .fav-list{list-style:none;margin:0;padding:0;border-top:1px solid var(--border)}
 .book{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--border);min-width:0}
 .book-text{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}
 strong{font-size:14px;font-weight:500;line-height:1.5;color:var(--text);overflow-wrap:anywhere}
 .meta{font-size:12px;line-height:1.5;color:var(--text-secondary);overflow-wrap:anywhere}
 .source{margin:12px 0 0;color:var(--muted)}
 .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
 .fav-error{font-size:12px;color:var(--negative);margin:0 0 8px}
 .fav-empty-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
 .follow-form{display:grid;gap:8px;margin-bottom:12px}
 .follow-row{display:flex;gap:8px;align-items:flex-start}
 @media(max-width:520px){.book{flex-wrap:wrap}.book>:global(.kit-button){margin-left:auto}.follow-row{flex-direction:column;align-items:stretch}}
</style>
