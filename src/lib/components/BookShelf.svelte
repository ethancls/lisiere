<script lang="ts">
 import {page as route} from '$app/state';
 import {goto} from '$app/navigation';
 import MagnifyingGlass from 'phosphor-svelte/lib/MagnifyingGlassIcon';
 import MapPin from 'phosphor-svelte/lib/MapPinIcon';
 import Trash from 'phosphor-svelte/lib/TrashIcon';
 import BookCover from '#lib/components/ui/BookCover.svelte';
 import {Button, Chip, Combobox, Dialog, IconButton, Select, TextInput} from '#lib/components/ui';
 import LoadingSkeleton from '#lib/components/LoadingSkeleton.svelte';
 import FavoriteButton from '#lib/components/FavoriteButton.svelte';
 import {bookGenres, bookSorts, isBookGenre, maxBookSearchLength, type BookCopy, type BookCopyPage, type BookSort} from '#lib/types/books.ts';
 import type {FilterCommune} from '#lib/types/boxes.ts';

 let {total = $bindable<number | null>(null), canFavorite = false}: {total?: number | null; canFavorite?: boolean} = $props();
 const number = new Intl.NumberFormat('fr-FR');
 const sortLabels: Record<BookSort, string> = {titre: 'Titre A → Z', recents: 'Plus récents', auteur: 'Auteur A → Z'};
 const sortItems = bookSorts.map(value => ({value, label: sortLabels[value]}));
 const genreItems = [{value: 'all', label: 'Tous les genres'}, ...bookGenres.map(value => ({value, label: value}))];
 const idParam = (value: string | null) => value && /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 2147483647 ? Number(value) : null;

 const params = $derived(route.url.searchParams);
 const q = $derived((params.get('q') ?? '').trim().slice(0, maxBookSearchLength));
 const genre = $derived(isBookGenre(params.get('genre') ?? '') ? params.get('genre')! : '');
 const department = $derived(idParam(params.get('departement')));
 const commune = $derived(idParam(params.get('commune')));
 const sort = $derived<BookSort>((bookSorts as readonly string[]).includes(params.get('tri') ?? '') ? params.get('tri') as BookSort : 'titre');
 const mine = $derived(canFavorite && params.get('depots') === '1');
 const favorites = $derived(canFavorite && params.get('favoris') === '1');
 const apiQuery = $derived.by(() => {
  const query = new URLSearchParams();
  if (q) query.set('q', q);
  if (genre) query.set('genre', genre);
  if (department !== null) query.set('departement', String(department));
  if (commune !== null) query.set('commune', String(commune));
  if (sort !== 'titre') query.set('tri', sort);
  if (mine) query.set('depots', '1');
  if (favorites) query.set('favoris', '1');
  return query;
 });

 let items = $state<BookCopy[]>([]), page = $state(0), hasMore = $state(false);
 let loading = $state(true), loadingMore = $state(false), error = $state(''), moreError = $state(''), retry = $state(0);
 let qInput = $state(''), notice = $state('');
 let options = $state<FilterCommune[]>([]), optionsError = $state(false), optionsRetry = $state(0);
 let toDelete = $state<BookCopy | null>(null), deleting = $state(false), deleteError = $state(''), deleteOpen = $state(false);

 const filtered = $derived(!!(q || genre || department !== null || commune !== null || mine || favorites));
 const departments = $derived([...new Map(options.flatMap(({department: d}) => d ? [[d.id, d] as const] : [])).values()].sort((a, b) => a.code.localeCompare(b.code, 'fr', {numeric: true})));
 const departmentItems = $derived(departments.map(d => ({value: String(d.id), label: `${d.code} · ${d.name}`})));
 const communeItems = $derived(options.filter(item => department === null || item.department?.id === department).map(item => ({value: String(item.id), label: `${item.name} · ${item.postalCode}`})));
 const chips = $derived([
  ...(q ? [{key: 'q', label: `Recherche : ${q}`}] : []),
  ...(genre ? [{key: 'genre', label: `Genre : ${genre}`}] : []),
  ...(department !== null ? [{key: 'departement', label: `Département : ${departments.find(d => d.id === department)?.code ?? department}`}] : []),
  ...(commune !== null ? [{key: 'commune', label: `Commune : ${options.find(item => item.id === commune)?.name ?? commune}`}] : []),
  ...(mine ? [{key: 'depots', label: 'Mes dépôts'}] : []),
  ...(favorites ? [{key: 'favoris', label: 'Mes favoris'}] : [])
 ]);

 $effect(() => {
  const value = q;
  if (value !== qInput.trim()) qInput = value;
 });

 $effect(() => {
  const value = qInput.trim();
  if (value === q) return;
  const timer = setTimeout(() => change({q: value || null}), 300);
  return () => clearTimeout(timer);
 });

 $effect(() => {
  void optionsRetry;
  const controller = new AbortController();
  optionsError = false;
  fetch('/api/communes', {signal: controller.signal})
   .then(async response => {
    if (!response.ok) throw new Error();
    options = await response.json();
   })
   .catch(() => {
    if (!controller.signal.aborted) optionsError = true;
   });
  return () => controller.abort();
 });

 async function fetchPage(target: number, signal?: AbortSignal): Promise<BookCopyPage> {
  const query = new URLSearchParams(apiQuery.toString());
  query.set('page', String(target));
  const response = await fetch('/api/books?' + query, {signal});
  if (!response.ok) throw new Error('Les livres n’ont pas pu être chargés.');
  return response.json();
 }

 $effect(() => {
  void retry;
  void apiQuery;
  const controller = new AbortController();
  loading = true;
  error = '';
  moreError = '';
  fetchPage(1, controller.signal)
   .then(result => {
    items = result.items;
    page = result.page;
    hasMore = result.hasMore;
    total = result.total;
    loading = false;
   })
   .catch(e => {
    if (controller.signal.aborted) return;
    error = e instanceof Error ? e.message : 'Chargement indisponible.';
    loading = false;
   });
  return () => controller.abort();
 });

 function change(changes: Record<string, string | null>) {
  const next = new URLSearchParams(route.url.searchParams.toString());
  for (const [key, value] of Object.entries(changes)) {
   if (value === null || value === '' || (key === 'tri' && value === 'titre')) next.delete(key);
   else next.set(key, value);
  }
  notice = '';
  const search = next.toString();
  if (search !== route.url.searchParams.toString()) void goto(route.url.pathname + (search ? '?' + search : ''), {replace: true, reset: false});
 }

 function changeDepartment(value: string | undefined) {
  const next = idParam(value ?? null);
  const keep = commune !== null && next !== null && options.find(item => item.id === commune)?.department?.id === next;
  change({departement: next === null ? null : String(next), commune: keep ? String(commune) : null});
 }

 function reset() {
  qInput = '';
  const next = new URLSearchParams();
  if (sort !== 'titre') next.set('tri', sort);
  notice = '';
  void goto(route.url.pathname + (next.size ? '?' + next : ''), {replace: true, reset: false});
 }

 async function loadMore() {
  loadingMore = true;
  moreError = '';
  try {
   const result = await fetchPage(page + 1);
   const known = new Set(items.map(book => book.id + '-' + book.boxId));
   items = [...items, ...result.items.filter(book => !known.has(book.id + '-' + book.boxId))];
   page = result.page;
   hasMore = result.hasMore;
   total = result.total;
  } catch (e) {
   moreError = e instanceof Error ? e.message : 'Chargement indisponible.';
  } finally {
   loadingMore = false;
  }
 }

 function askDelete(book: BookCopy) {
  toDelete = book;
  deleteError = '';
  deleteOpen = true;
 }

 async function confirmDelete() {
  const book = toDelete;
  if (!book) return;
  deleting = true;
  deleteError = '';
  try {
   const response = await fetch(`/api/exemplaires/${book.id}`, {method: 'DELETE'});
   if (!response.ok && response.status !== 404) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.message ?? 'La suppression n’a pas pu aboutir.');
   }
   items = items.filter(item => item.id !== book.id);
   if (total !== null) total = Math.max(0, total - 1);
   notice = `« ${book.title} » a été retiré de la boîte.`;
   deleteOpen = false;
  } catch (e) {
   deleteError = e instanceof Error ? e.message : 'La suppression n’a pas pu aboutir.';
  } finally {
   deleting = false;
  }
 }

 const boxName = (book: BookCopy) => book.boxReference ?? `Boîte #${book.boxId}`;
</script>

<div class="book-shelf">
 <form class="book-filters" role="search" aria-label="Filtrer les livres" onsubmit={event => {event.preventDefault(); change({q: qInput.trim() || null});}}>
  <div class="filter-search">
   <MagnifyingGlass size={18} aria-hidden="true"/>
   <TextInput type="search" bind:value={qInput} maxlength={maxBookSearchLength} placeholder="Titre ou auteur" aria-label="Rechercher un livre par titre ou auteur" autocomplete="off"/>
  </div>
  <div class="filter-row">
   <Select label="Genre" items={genreItems} value={genre || 'all'} onValueChange={value => change({genre: value === 'all' ? null : value ?? null})} size="lg"/>
   <Combobox label="Département" items={departmentItems} value={department === null ? undefined : String(department)} placeholder="Département" emptyText="Aucun département" onValueChange={changeDepartment} size="lg" disabled={optionsError || options.length === 0}/>
   <Combobox label="Commune" items={communeItems} value={commune === null ? undefined : String(commune)} placeholder="Commune" emptyText="Aucune commune" onValueChange={value => change({commune: idParam(value ?? null) === null ? null : value ?? null})} size="lg" disabled={optionsError || options.length === 0}/>
   <Select label="Trier par" items={sortItems} value={sort} onValueChange={value => change({tri: value ?? null})} size="lg"/>
  </div>
  {#if optionsError}<p class="filter-error" role="alert">Les lieux n’ont pas pu être chargés. <button type="button" onclick={() => optionsRetry++}>Réessayer</button></p>{/if}
  {#if canFavorite}
   <div class="filter-toggles">
    <button type="button" class="toggle" aria-pressed={mine} onclick={() => change({depots: mine ? null : '1'})}>Mes dépôts</button>
    <button type="button" class="toggle" aria-pressed={favorites} onclick={() => change({favoris: favorites ? null : '1'})}>Mes favoris</button>
   </div>
  {/if}
  {#if chips.length}
   <div class="filter-chips" aria-label="Filtres actifs">
    {#each chips as chip (chip.key)}<Chip label={chip.label} onRemove={() => change({[chip.key]: null})}/>{/each}
    <button type="button" class="reset" onclick={reset}>Réinitialiser</button>
   </div>
  {/if}
 </form>

 {#if notice}<p class="book-notice" role="status">{notice}</p>{/if}

 {#if loading}
  <ul class="book-grid" aria-hidden="true">{#each Array(8) as _}<li class="book-card skeleton"><LoadingSkeleton variant="list" announce={false}/></li>{/each}</ul>
  <p class="sr-only" role="status">Chargement des livres…</p>
 {:else if error}
  <div class="book-state" role="alert"><p>{error}</p><Button onclick={() => retry++}>Réessayer</Button></div>
 {:else if items.length === 0}
  <div class="book-state">
   {#if filtered}
    <p>Aucun livre ne correspond à ces filtres.</p><Button onclick={reset}>Réinitialiser</Button>
   {:else}
    <p>Aucun livre déposé pour l’instant.</p><Button href="/carte">Voir la carte</Button>
   {/if}
  </div>
 {:else}
  <ul class="book-grid" aria-label="Livres déposés dans les boîtes">
   {#each items as book (book.id + '-' + book.boxId)}
    <li class="book-card">
     <div class="book-main">
      <BookCover title={book.title} isbn={book.isbn} size="md"/>
      <div class="book-text">
       <strong class="book-title">{book.title}</strong>
       {#if book.author}<span class="book-author">{book.author}</span>{/if}
       {#if book.genre || book.publisher}<span class="book-meta">{[book.genre, book.publisher].filter(Boolean).join(' · ')}</span>{/if}
       <span class="book-box"><span class="sr-only">Dans la boîte : </span><a href={`/carte?boite=${book.boxId}`}>{boxName(book)}</a><br/>{book.postalCode} {book.commune}</span>
      </div>
     </div>
     <div class="book-actions">
      <Button href={`/carte?boite=${book.boxId}`} aria-label={`Voir sur la carte : ${book.title}, ${boxName(book)}`}><MapPin size={18}/>Voir sur la carte</Button>
      {#if canFavorite && book.reference}<FavoriteButton variant="icon" type="livre" cible={book.reference} title={book.title} author={book.author} initial={book.favorite} label={book.title}/>{/if}
      {#if book.mine}<IconButton variant="danger" onclick={() => askDelete(book)} aria-label={`Supprimer ${book.title}`} title="Supprimer"><Trash size={18}/></IconButton>{/if}
     </div>
    </li>
   {/each}
  </ul>
  {#if hasMore}
   <div class="book-more">
    <Button size="lg" disabled={loadingMore} onclick={loadMore}>Voir plus</Button>
    {#if loadingMore}<span role="status">Chargement des livres…</span>{/if}
    {#if moreError}<span role="alert">{moreError} <button type="button" class="reset" onclick={loadMore}>Réessayer</button></span>{/if}
   </div>
  {/if}
  <p class="book-count" aria-live="polite">{number.format(items.length)} {items.length === 1 ? 'livre affiché' : 'livres affichés'} sur {number.format(total ?? 0)}</p>
 {/if}
</div>

<Dialog bind:open={deleteOpen} title="Supprimer ce livre ?" description={toDelete ? `« ${toDelete.title} » sera retiré de ${boxName(toDelete)}. Cette action est définitive.` : ''}>
 {#if deleteError}<p class="delete-error" role="alert">{deleteError}</p>{/if}
 {#snippet footer()}
  <Button onclick={() => deleteOpen = false} disabled={deleting}>Annuler</Button>
  <Button variant="danger" onclick={confirmDelete} disabled={deleting}>{deleting ? 'Suppression…' : 'Supprimer'}</Button>
 {/snippet}
</Dialog>

<style>
 .book-shelf{max-width:1240px;margin:0 auto;padding:16px 0 32px}
 .book-filters{display:flex;flex-direction:column;gap:12px;margin-bottom:16px}
 .filter-search{position:relative;display:flex;align-items:center}
 .filter-search :global(svg){position:absolute;left:12px;color:var(--muted);pointer-events:none}
 .filter-search :global(input){padding-left:40px}
 .filter-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
 .filter-row :global(.kit-select-trigger){width:100%}
 .filter-toggles,.filter-chips{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
 .toggle{min-height:var(--control-h-md);padding:0 16px;border:1px solid var(--border);border-radius:var(--control-radius);background:transparent;color:var(--text-secondary);font-size:13px;font-weight:500}
 .toggle[aria-pressed='true']{background:var(--accent-surface);border-color:var(--accent);color:var(--accent)}
 .toggle:hover{color:var(--accent);border-color:var(--accent)}
 .reset,.filter-error button{min-height:40px;padding:0 12px;color:var(--accent);text-decoration:underline;font-size:13px}
 .filter-error{margin:0;font-size:12px;color:var(--negative)}
 .book-notice{margin:0 0 12px;font-size:13px;color:var(--positive)}
 .book-grid{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
 .book-card{display:flex;flex-direction:column;justify-content:space-between;gap:12px;min-width:0;padding:16px;border:1px solid var(--border);border-radius:var(--panel-radius);background:var(--surface)}
 .book-card.skeleton{min-height:140px;padding:0;justify-content:center}
 .book-main{display:flex;gap:16px;min-width:0}
 .book-text{display:flex;flex-direction:column;gap:4px;min-width:0}
 .book-title{font-size:14px;font-weight:500;line-height:1.5;color:var(--text);overflow-wrap:anywhere}
 .book-author{font-size:13px;color:var(--text-secondary);overflow-wrap:anywhere}
 .book-meta{font-size:12px;color:var(--muted);overflow-wrap:anywhere}
 .book-box{margin-top:4px;font-size:12px;line-height:1.5;color:var(--text-secondary);overflow-wrap:anywhere}
 .book-box a{display:inline-flex;align-items:center;min-height:40px;color:var(--accent);text-decoration:underline;text-underline-offset:3px}
 .book-actions{display:flex;align-items:center;gap:8px}
 .book-actions>:global(.kit-button:first-child){flex:1;min-width:0;padding:0 8px}
 .book-actions :global(.favorite-control){margin:0}
 .book-state{display:flex;flex-direction:column;align-items:center;gap:16px;padding:48px 16px;font-size:13px;color:var(--text-secondary);text-align:center}
 .book-state p{margin:0}
 .book-more{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;padding:24px 16px 8px;font-size:13px;color:var(--text-secondary)}
 .book-count{margin:8px 0 0;padding:0 16px;font-size:12px;color:var(--muted);text-align:center;font-variant-numeric:tabular-nums}
 .delete-error{margin:0;font-size:13px;color:var(--negative)}
 .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
 @media(max-width:1439px){.book-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
 @media(max-width:1023px){.book-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.filter-row{grid-template-columns:repeat(2,minmax(0,1fr))}}
 @media(max-width:700px){.book-grid{grid-template-columns:minmax(0,1fr)}.filter-row{grid-template-columns:minmax(0,1fr)}.toggle{min-height:var(--control-h-lg)}.reset{min-height:44px}.book-box a{min-height:44px}}
</style>
