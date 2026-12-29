<script lang="ts">
 import {bookGenres,type BoxBook} from '#lib/types/books.ts';
 import {bookLookupSource,minTitleQueryLength,normalizeIsbn,titleSuggestionDelay,type BookCandidate} from '#lib/types/book-lookup.ts';
 import BookCover from '#lib/components/ui/BookCover.svelte';
 import {Button,Dialog,Field,Select,TextInput,toast} from '#lib/components/ui';
 import MagnifyingGlass from 'phosphor-svelte/lib/MagnifyingGlassIcon';
 import {tick} from 'svelte';

 let {open=$bindable(false),boxId,boxName='',onDeposited}: {open?: boolean;boxId: string;boxName?: string;onDeposited: (book: BoxBook)=>void} = $props();
 const endpoint = $derived('/api/boxes/' + encodeURIComponent(boxId.replace(/^pg:/, '')) + '/books');
 const label = $derived(boxName || 'cette boîte');
 const genreItems = [{value: 'none', label: 'Non renseigné'}, ...bookGenres.map(genre => ({value: genre, label: genre}))];
 const emptyValues = () => ({title: '', author: '', publisher: '', genre: '', isbn: '', info: ''});

 let values = $state(emptyValues());
 let query = $state(''), suggestions = $state<BookCandidate[]>([]), listOpen = $state(false), activeIndex = $state(-1);
 let status = $state(''), searching = $state(false), selectedTitle = $state(''), workKey = $state(''), coverId = $state<number | null>(null);
 let pending = $state(false), depositError = $state('');
 let searchInput = $state<HTMLInputElement>();
 let editionController: AbortController | undefined;

 const normalizedTitle = (value: string) => value.trim().replace(/\s+/g, ' ');
 const listVisible = $derived(listOpen && suggestions.length > 0);

 $effect(() => {
  if (!open) return;
  values = emptyValues();
  query = '';
  suggestions = [];
  listOpen = false;
  activeIndex = -1;
  status = '';
  selectedTitle = '';
  workKey = '';
  coverId = null;
  depositError = '';
  void tick().then(() => setTimeout(() => searchInput?.focus(), 30));
  return () => editionController?.abort();
 });

 $effect(() => {
  const text = normalizedTitle(query);
  if (!open) return;
  if (text === selectedTitle || [...text].length < minTitleQueryLength) {
   suggestions = [];
   listOpen = false;
   searching = false;
   if (text !== selectedTitle) status = '';
   return;
  }
  const isbn = normalizeIsbn(text);
  const controller = new AbortController();
  searching = true;
  status = isbn ? 'ISBN détecté, recherche de l’édition…' : 'Recherche de titres…';
  const timer = setTimeout(() => {
   if (isbn) {
    void applyIsbn(isbn, controller.signal).finally(() => {
     if (!controller.signal.aborted) searching = false;
    });
    return;
   }
   void fetch('/api/book-lookup?' + new URLSearchParams({title: text}), {
    signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)])
   }).then(async response => {
    const data = await response.json();
    if (!response.ok) throw new Error(data.message);
    if (controller.signal.aborted) return;
    suggestions = data.suggestions;
    activeIndex = -1;
    listOpen = true;
    status = data.suggestions.length
     ? `${data.suggestions.length} suggestion${data.suggestions.length > 1 ? 's' : ''} : flèches haut et bas pour choisir.`
     : 'Aucune suggestion. Vous pouvez remplir le formulaire à la main.';
   }).catch(() => {
    if (controller.signal.aborted) return;
    suggestions = [];
    listOpen = false;
    status = 'Suggestions indisponibles. La saisie libre reste possible.';
   }).finally(() => {
    if (!controller.signal.aborted) searching = false;
   });
  }, titleSuggestionDelay);
  return () => {
   clearTimeout(timer);
   controller.abort();
  };
 });

 function fillEmpty(name: keyof typeof values, value: string | null | undefined) {
  if (!value || values[name].trim()) return false;
  values[name] = value;
  return true;
 }

 async function fetchEdition(isbn: string, signal: AbortSignal) {
  const response = await fetch('/api/book-lookup?' + new URLSearchParams({isbn}), {
   signal: AbortSignal.any([signal, AbortSignal.timeout(8000)])
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message);
  return data as {source: string; retrievedOn: string; book: BookCandidate | null};
 }

 function fillFromEdition(book: BookCandidate) {
  if (fillEmpty('title', book.title)) selectedTitle = normalizedTitle(book.title);
  fillEmpty('author', book.author);
  fillEmpty('publisher', book.publisher);
  fillEmpty('genre', book.genre);
  fillEmpty('info', book.year ? `Édition ${book.year}` : null);
  if (book.coverId) coverId = book.coverId;
 }

 async function applyIsbn(isbn: string, signal: AbortSignal) {
  try {
   const data = await fetchEdition(isbn, signal);
   if (signal.aborted) return;
   if (!data.book) {
    status = 'Aucun livre trouvé pour cet ISBN. Remplissez le formulaire à la main.';
    values.isbn = isbn;
    return;
   }
   fillFromEdition(data.book);
   values.isbn = isbn;
   status = `Champs pré-remplis depuis ${data.source}, consultés le ${data.retrievedOn}. Vérifiez-les avant de déposer.`;
  } catch {
   if (!signal.aborted) status = 'Recherche indisponible. Remplissez le formulaire à la main.';
  }
 }

 async function chooseSuggestion(candidate: BookCandidate) {
  listOpen = false;
  suggestions = [];
  activeIndex = -1;
  values.title = candidate.title;
  if (candidate.author) values.author = candidate.author;
  selectedTitle = normalizedTitle(candidate.title);
  query = candidate.title;
  workKey = candidate.workKey ?? '';
  coverId = candidate.coverId ?? null;
  const firstPublication = candidate.year ? `1re parution ${candidate.year}` : null;
  if (!candidate.isbn) {
   fillEmpty('info', firstPublication);
   status = `Titre et auteur pré-remplis à partir de « ${candidate.title} ». Vérifiez-les avant de déposer.`;
   return;
  }
  fillEmpty('isbn', candidate.isbn);
  editionController?.abort();
  const controller = new AbortController();
  editionController = controller;
  status = 'Recherche de l’édition…';
  try {
   const data = await fetchEdition(candidate.isbn, controller.signal);
   if (controller.signal.aborted) return;
   if (data.book) {
    fillFromEdition(data.book);
    status = `Champs pré-remplis depuis ${data.source}. Les champs déjà saisis sont conservés.`;
   } else {
    fillEmpty('info', firstPublication);
    status = 'Titre et auteur pré-remplis. Aucune édition trouvée, vérifiez les autres champs.';
   }
  } catch {
   if (controller.signal.aborted) return;
   fillEmpty('info', firstPublication);
   status = 'Édition indisponible : titre et auteur pré-remplis. Vérifiez les autres champs.';
  }
 }

 function onSearchKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && listOpen) {
   event.stopPropagation();
   event.preventDefault();
   listOpen = false;
   activeIndex = -1;
   return;
  }
  if (event.key === 'Enter') event.preventDefault();
  if (!suggestions.length) return;
  if (event.key === 'ArrowDown') {
   event.preventDefault();
   listOpen = true;
   activeIndex = (activeIndex + 1) % suggestions.length;
  } else if (event.key === 'ArrowUp') {
   event.preventDefault();
   listOpen = true;
   activeIndex = activeIndex <= 0 ? suggestions.length - 1 : activeIndex - 1;
  } else if (event.key === 'Enter' && listVisible && activeIndex >= 0) {
   void chooseSuggestion(suggestions[activeIndex]);
  }
 }

 async function submit(event: SubmitEvent) {
  event.preventDefault();
  if (pending) return;
  pending = true;
  depositError = '';
  try {
   const data: Record<string, string> = {...values, workKey: normalizedTitle(values.title) === selectedTitle ? workKey : ''};
   if (data.isbn) data.isbn = normalizeIsbn(data.isbn) ?? data.isbn;
   const response = await fetch(endpoint, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data)});
   const result = await response.json().catch(() => null);
   if (!response.ok) {
    depositError = result?.message ?? 'Le dépôt n’a pas pu être enregistré.';
    return;
   }
   open = false;
   toast(`Livre ajouté à ${label}`);
   onDeposited(result.book);
  } catch {
   depositError = 'Impossible de confirmer le dépôt. Rechargez la fiche avant de réessayer.';
  } finally {
   pending = false;
  }
 }
</script>

<Dialog bind:open title="Ajouter un livre" description={boxName} closeOnEscape={!pending} closeOnInteractOutside={false}>
 <div class="add-book-body">
  <section class="zone" aria-labelledby="zone-find">
   <h3 id="zone-find">1. Trouver le livre</h3>
   <Field label="Titre ou ISBN" id="book-search" help="Saisissez un titre ou un ISBN : les champs ci-dessous se remplissent seuls.">
    {#snippet children({id,describedby})}
     <div class="search">
      <MagnifyingGlass size={18} class="search-icon"/>
      <input {id} class="search-input" role="combobox" autocomplete="off" aria-autocomplete="list" aria-expanded={listVisible}
       aria-controls="book-suggestions" aria-activedescendant={listVisible && activeIndex >= 0 ? 'book-option-' + activeIndex : undefined}
       aria-describedby={describedby + ' book-search-status'} placeholder="Ex. Le Petit Prince ou 9782070612758" maxlength="150"
       bind:value={query} bind:this={searchInput} onkeydown={onSearchKeydown}
       onblur={() => {listOpen = false; activeIndex = -1;}} onfocus={() => {if (suggestions.length) listOpen = true;}}/>
      {#if listVisible}
       <ul id="book-suggestions" class="suggestions" role="listbox" aria-label="Suggestions de livres">
        {#each suggestions as candidate, index (index)}
         <li id={'book-option-' + index} role="option" aria-selected={index === activeIndex}
          onmousedown={event => event.preventDefault()}
          onclick={() => void chooseSuggestion(candidate)}
          onkeydown={event => {if (event.key === 'Enter' || event.key === ' ') {event.preventDefault(); void chooseSuggestion(candidate);}}}>
          <BookCover size="sm" title={candidate.title} isbn={candidate.isbn} coverId={candidate.coverId}/>
          <span class="option-text"><strong>{candidate.title}</strong><span>{[candidate.author, candidate.year].filter(Boolean).join(', ') || 'Auteur inconnu'}</span></span>
         </li>
        {/each}
       </ul>
      {/if}
     </div>
    {/snippet}
   </Field>
   <p id="book-search-status" class="status" role="status" aria-busy={searching}>{status}</p>
  </section>
  <form id="add-book-form" class="zone" onsubmit={submit} aria-labelledby="zone-check" aria-busy={pending}>
   <h3 id="zone-check">2. Vérifier</h3>
   <div class="identity">
    <BookCover size="md" title={values.title || 'Livre'} isbn={values.isbn} {coverId}/>
    <div class="identity-fields">
     <Field label="Titre" id="book-title">{#snippet children({id})}<TextInput {id} name="title" bind:value={values.title} required maxlength={150} readonly={pending}/>{/snippet}</Field>
     <Field label="Auteur" id="book-author">{#snippet children({id})}<TextInput {id} name="author" bind:value={values.author} required maxlength={150} readonly={pending}/>{/snippet}</Field>
    </div>
   </div>
   <div class="fields">
    <Field label="Éditeur (facultatif)" id="book-publisher">{#snippet children({id})}<TextInput {id} name="publisher" bind:value={values.publisher} maxlength={80} readonly={pending}/>{/snippet}</Field>
    <Field label="Genre (facultatif)" id="book-genre">{#snippet children()}<div class="select-wrap"><Select size="lg" label="Genre" items={genreItems} value={values.genre || 'none'} onValueChange={next => values.genre = !next || next === 'none' ? '' : next} disabled={pending}/></div>{/snippet}</Field>
    <Field label="ISBN (facultatif)" id="book-isbn">{#snippet children({id})}<TextInput {id} name="isbn" bind:value={values.isbn} maxlength={17} inputmode="numeric" autocomplete="off" readonly={pending}/>{/snippet}</Field>
    <Field label="Informations (facultatif)" id="book-info">{#snippet children({id})}<textarea {id} class="info" name="info" bind:value={values.info} maxlength="200" rows="2" readonly={pending}></textarea>{/snippet}</Field>
   </div>
   <p class="source">Recherche bibliographique : {bookLookupSource}. Seuls l’ISBN ou le titre saisi sont envoyés ; les champs restent modifiables et rien n’est enregistré hors de cette boîte.</p>
  </form>
 </div>
 {#snippet footer()}
  <div class="dialog-foot">
   {#if depositError}<p class="foot-error" role="alert">{depositError}</p>{/if}
   <div class="foot-actions"><Button size="lg" disabled={pending} onclick={() => open = false}>Annuler</Button><Button size="lg" variant="primary" type="submit" form="add-book-form" disabled={pending}>{pending ? 'Dépôt…' : 'Déposer le livre'}</Button></div>
  </div>
 {/snippet}
</Dialog>

<style>
 @media(min-width:701px){:global(.kit-dialog-shell:has(.add-book-body)){width:min(640px,calc(100% - 32px))}}
 :global(.kit-select-content){z-index:100}
 .add-book-body{display:grid;gap:24px}
 .zone{display:grid;gap:16px;min-width:0;align-content:start}
 h3{margin:0;font-size:14px;font-weight:500;line-height:20px;color:var(--text)}
 .search{position:relative}
 .search :global(.search-icon){position:absolute;left:12px;top:13px;color:var(--muted);pointer-events:none}
 .search-input{display:block;width:100%;height:var(--control-h-lg);margin:0;padding:0 12px 0 40px;border:var(--shape-line) solid var(--field-border);border-radius:var(--shape-radius);background:var(--field);color:var(--text);font:inherit;font-size:14px;line-height:20px;box-shadow:none}
 .search-input::placeholder{color:var(--muted);opacity:1}
 .search-input:focus-visible{outline:var(--focus-ring);outline-offset:2px}
 .suggestions{position:absolute;z-index:5;top:calc(100% + 6px);left:0;right:0;margin:0;padding:4px;list-style:none;max-height:min(320px,50svh);overflow-y:auto;overscroll-behavior:contain;background:var(--surface);border:1px solid var(--border);border-radius:var(--panel-radius);box-shadow:var(--popover-shadow)}
 .suggestions li{display:flex;align-items:center;gap:12px;min-height:56px;padding:8px;border-radius:var(--control-radius);cursor:pointer}
 .suggestions li[aria-selected='true'],.suggestions li:hover{background:var(--surface-raised)}
 .suggestions li[aria-selected='true']{outline:var(--focus-ring);outline-offset:-2px}
 .option-text{display:grid;gap:2px;min-width:0;font-size:13px;line-height:18px}
 .option-text strong{font-weight:500;overflow-wrap:anywhere}
 .option-text span{color:var(--text-secondary);font-size:12px;overflow-wrap:anywhere}
 .status{margin:-8px 0 0;font-size:12px;line-height:1.5;color:var(--text-secondary)}
 .status:empty{display:none}
 .identity{display:flex;gap:16px;align-items:flex-start}
 .identity-fields{display:grid;gap:16px;flex:1;min-width:0}
 .fields{display:grid;grid-template-columns:1fr;gap:16px}
 .select-wrap :global(.kit-select-trigger){width:100%}
 .info{display:block;width:100%;min-height:var(--control-h-lg);margin:0;padding:10px 12px;border:var(--shape-line) solid var(--field-border);border-radius:var(--shape-radius);background:var(--field);color:var(--text);font:inherit;font-size:14px;line-height:20px;resize:vertical;box-shadow:none}
 .info:focus-visible{outline:var(--focus-ring);outline-offset:2px}
 .source{margin:0;font-size:12px;line-height:1.5;color:var(--muted)}
 .dialog-foot{display:flex;flex-direction:column;gap:12px;width:100%}
 .foot-error{margin:0;font-size:13px;line-height:1.5;color:var(--negative)}
 .foot-actions{display:flex;justify-content:flex-end;gap:12px}
 @media(min-width:768px){.fields{grid-template-columns:1fr 1fr}.fields>:last-child{grid-column:1/-1}}
 @media(max-width:700px){.info,.search-input{font-size:16px}.foot-actions{justify-content:space-between}.foot-actions :global(.kit-button[data-variant='primary']){flex:1}}
</style>
