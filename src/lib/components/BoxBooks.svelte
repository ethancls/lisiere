<script lang="ts">
 import {bookFields, bookGenres, type BoxBook} from '#lib/types/books.ts';
 import {bookLookupSource, minTitleQueryLength, normalizeIsbn, titleSuggestionDelay, type BookCandidate} from '#lib/types/book-lookup.ts';
 import Plus from 'phosphor-svelte/lib/PlusIcon';
 import {tick} from 'svelte';

 import FavoriteButton from '#lib/components/FavoriteButton.svelte';

 let {boxId,onDeposited,canFavorite = false}: {boxId: string;onDeposited:()=>void;canFavorite?:boolean} = $props();
 const endpoint = $derived('/api/boxes/' + encodeURIComponent(boxId.replace(/^pg:/, '')) + '/books');
 let books = $state<BoxBook[]>([]);
 let loading = $state(true), listError = $state(''), retry = $state(0);
 let open = $state(false), pending = $state(false), depositError = $state(''), confirmation = $state('');
 let values = $state<Record<string, string>>(emptyValues());
 let addButton = $state<HTMLButtonElement>();
 let titleInput = $state<HTMLInputElement>();
 let isbnStatus = $state(''), isbnBusy = $state(false), isbnController: AbortController | undefined;
 let suggestions = $state<BookCandidate[]>([]), suggestOpen = $state(false), titleFocused = $state(false);
 let activeIndex = $state(-1), suggestStatus = $state(''), selectedTitle = $state(''), workKey = $state('');
 const listVisible = $derived(titleFocused && suggestOpen && suggestions.length > 0);

 function emptyValues() {
  return {title: '', author: '', publisher: '', genre: '', isbn: '', info: ''};
 }

 function normalizedTitle(value: string) {
  return value.trim().replace(/\s+/g, ' ');
 }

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

 $effect(() => {
  if (open) titleInput?.focus();
  else if (confirmation) addButton?.focus();
 });

 $effect(() => {
  const query = normalizedTitle(values.title);
  if (!open) return;
  if (query === selectedTitle) {
   suggestions = [];
   suggestOpen = false;
   return;
  }
  if ([...query].length < minTitleQueryLength) {
   suggestions = [];
   suggestOpen = false;
   suggestStatus = '';
   return;
  }
  const controller = new AbortController();
  suggestStatus = 'Recherche de titres…';
  const timer = setTimeout(() => {
   void fetch('/api/book-lookup?' + new URLSearchParams({title: query}), {
    signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)])
   }).then(async response => {
    const data = await response.json();
    if (!response.ok) throw new Error(data.message);
    if (controller.signal.aborted) return;
    suggestions = data.suggestions;
    activeIndex = -1;
    suggestOpen = true;
    suggestStatus = data.suggestions.length
     ? `${data.suggestions.length} suggestion${data.suggestions.length > 1 ? 's' : ''} : flèches haut et bas pour choisir.`
     : 'Aucune suggestion. Vous pouvez poursuivre la saisie.';
   }).catch(() => {
    if (controller.signal.aborted) return;
    suggestions = [];
    suggestOpen = false;
    suggestStatus = 'Suggestions indisponibles. La saisie libre reste possible.';
   });
  }, titleSuggestionDelay);
  return () => {
   clearTimeout(timer);
   controller.abort();
  };
 });

 function fillEmpty(name: string, value: string | null | undefined) {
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
 }

 let suggestEditionController: AbortController | undefined;

 async function chooseSuggestion(candidate: BookCandidate) {
  suggestOpen = false;
  suggestions = [];
  activeIndex = -1;
  values.title = candidate.title;
  selectedTitle = normalizedTitle(candidate.title);
  workKey = candidate.workKey ?? '';
  fillEmpty('author', candidate.author);
  const firstPublication = candidate.year ? `1re parution ${candidate.year}` : null;
  if (!candidate.isbn) {
   fillEmpty('info', firstPublication);
   suggestStatus = `Titre et auteur pré-remplis à partir de « ${candidate.title} ». Vérifiez-les avant d’enregistrer.`;
   return;
  }
  fillEmpty('isbn', candidate.isbn);
  suggestEditionController?.abort();
  const controller = new AbortController();
  suggestEditionController = controller;
  suggestStatus = 'Recherche de l’édition…';
  try {
   const data = await fetchEdition(candidate.isbn, controller.signal);
   if (controller.signal.aborted) return;
   if (data.book) {
    fillFromEdition(data.book);
    suggestStatus = `Champs pré-remplis depuis ${data.source}. Les champs déjà saisis sont conservés.`;
   } else {
    fillEmpty('info', firstPublication);
    suggestStatus = `Titre et auteur pré-remplis. Aucune édition trouvée pour ce titre, vérifiez les autres champs.`;
   }
  } catch {
   if (controller.signal.aborted) return;
   fillEmpty('info', firstPublication);
   suggestStatus = 'Édition indisponible : titre et auteur pré-remplis. Vérifiez les autres champs.';
  }
 }

 function onTitleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
   suggestOpen = false;
   activeIndex = -1;
   return;
  }
  if (!suggestions.length) return;
  if (event.key === 'ArrowDown') {
   event.preventDefault();
   suggestOpen = true;
   activeIndex = (activeIndex + 1) % suggestions.length;
  } else if (event.key === 'ArrowUp') {
   event.preventDefault();
   suggestOpen = true;
   activeIndex = activeIndex <= 0 ? suggestions.length - 1 : activeIndex - 1;
  } else if (event.key === 'Enter' && listVisible && activeIndex >= 0) {
   event.preventDefault();
   chooseSuggestion(suggestions[activeIndex]);
  }
 }

 async function lookupIsbn() {
  const isbn = normalizeIsbn(values.isbn);
  isbnController?.abort();
  if (!isbn) {
   isbnStatus = 'ISBN invalide : saisissez 10 ou 13 chiffres (tirets acceptés).';
   return;
  }
  const controller = new AbortController();
  isbnController = controller;
  isbnBusy = true;
  isbnStatus = 'Recherche de l’ISBN…';
  try {
   const data = await fetchEdition(isbn, controller.signal);
   if (controller.signal.aborted) return;
   if (!data.book) {
    isbnStatus = 'Aucun livre trouvé pour cet ISBN. Saisissez les informations à la main.';
    return;
   }
   fillFromEdition(data.book);
   values.isbn = isbn;
   isbnStatus = `Champs pré-remplis depuis ${data.source}, consultés le ${data.retrievedOn}. Les champs déjà saisis sont conservés.`;
  } catch {
   if (!controller.signal.aborted) isbnStatus = 'Recherche indisponible. Saisissez les informations à la main.';
  } finally {
   if (isbnController === controller) {
    isbnController = undefined;
    isbnBusy = false;
   }
  }
 }

 async function submit(event: SubmitEvent & {currentTarget: HTMLFormElement}) {
  event.preventDefault();
  if (pending) return;
  pending = true;
  depositError = '';
  try {
   const data: Record<string, string> = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
   if (data.isbn) data.isbn = normalizeIsbn(data.isbn) ?? data.isbn;
   if (normalizedTitle(data.title ?? '') !== selectedTitle) data.workKey = '';
   const response = await fetch(endpoint, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(data)
   });
   const result = await response.json();
   if (!response.ok) {
    depositError = result.message ?? 'Le dépôt n’a pas pu être enregistré.';
    return;
   }
   confirmation = 'Livre ajouté à cette boîte.';
   open = false;
   retry++;
   onDeposited();
  } catch {
   depositError = 'Impossible de confirmer le dépôt. Rechargez la fiche avant de réessayer.';
  } finally {
   pending = false;
  }
 }
</script>

<section class="box-books" aria-label="Livres dans cette boîte">
 <h3>Livres dans cette boîte</h3>
 <p class="confirmation" role="status">{confirmation}</p>
 {#if !open}
  {#if canFavorite}
   <button class="btn primary" type="button" bind:this={addButton} onclick={() => {
    confirmation = '';
    depositError = '';
    values = emptyValues();
    selectedTitle = '';
    workKey = '';
    suggestions = [];
    suggestOpen = false;
    isbnStatus = '';
    suggestStatus = '';
    open = true;
   }}><Plus size={16}/>Ajouter un livre</button>
  {:else}
   <p class="visitor-hint">Connectez-vous pour <a href="/login">ajouter un livre</a>.</p>
  {/if}
 {:else}
  <form onsubmit={submit} aria-busy={pending}>
   <input type="hidden" name="workKey" value={workKey}/>
   {#each bookFields as {name, label, max, required} (name)}
    <div class="field">
     <label for={'book-' + name}>{label}{#if !required} <span>facultatif</span>{/if}</label>
     {#if name === 'info'}
      <textarea id={'book-' + name} class="input" {name} maxlength={max} rows="2" readonly={pending} bind:value={values[name]}></textarea>
     {:else if name === 'title'}
      <input id={'book-' + name} class="input" role="combobox" autocomplete="off" aria-autocomplete="list"
       aria-expanded={listVisible} aria-controls="book-title-suggestions"
       aria-activedescendant={listVisible && activeIndex >= 0 ? 'book-title-option-' + activeIndex : undefined}
       aria-describedby="book-title-status"
       {name} maxlength={max} {required} readonly={pending} bind:value={values[name]} bind:this={titleInput}
       onfocus={() => titleFocused = true}
       onblur={() => {titleFocused = false; activeIndex = -1;}}
       onkeydown={onTitleKeydown}/>
      <p id="book-title-status" class="field-note" role="status">{suggestStatus}</p>
      {#if listVisible}
       <ul id="book-title-suggestions" class="suggestions" role="listbox" aria-label="Suggestions de titres">
        {#each suggestions as candidate, index (index)}
         <li id={'book-title-option-' + index} role="option" aria-selected={index === activeIndex}
          onmousedown={event => event.preventDefault()}
          onclick={() => chooseSuggestion(candidate)}
          onkeydown={event => {if (event.key === 'Enter' || event.key === ' ') {event.preventDefault(); chooseSuggestion(candidate);}}}>
          <strong>{candidate.title}</strong>
          <span>{[candidate.author, candidate.year].filter(Boolean).join(', ') || 'Auteur inconnu'}</span>
         </li>
        {/each}
       </ul>
      {/if}
     {:else if name === 'genre'}
      <select id={'book-' + name} class="input" {name} bind:value={values[name]}>
       <option value="">Non renseigné</option>
       {#each bookGenres as genre (genre)}<option value={genre}>{genre}</option>{/each}
      </select>
     {:else if name === 'isbn'}
      <div class="lookup-row">
       <input id={'book-' + name} class="input" {name} maxlength="17" inputmode="numeric" autocomplete="off" readonly={pending}
        aria-describedby="book-isbn-status" bind:value={values[name]}
        onkeydown={event => {if (event.key === 'Enter') {event.preventDefault(); void lookupIsbn();}}}/>
       <button class="btn" type="button" disabled={pending || isbnBusy} onclick={() => void lookupIsbn()}>{isbnBusy ? 'Recherche…' : 'Chercher l’ISBN'}</button>
      </div>
      <p id="book-isbn-status" class="field-note" role="status">{isbnStatus}</p>
     {:else}
      <input id={'book-' + name} class="input" {name} maxlength={max} {required} readonly={pending} bind:value={values[name]}/>
     {/if}
    </div>
   {/each}
   <p class="field-note source">Recherche bibliographique : {bookLookupSource}. Seuls l’ISBN ou le titre saisi sont envoyés ; les champs restent modifiables et rien n’est enregistré hors de cette boîte.</p>
   {#if depositError}<p class="error" role="alert">{depositError}</p>{/if}
   <div class="actions">
    <button class="btn" type="button" disabled={pending} onclick={async () => {
     open = false;
     await tick();
     addButton?.focus();
    }}>Annuler</button>
    <button class="btn primary" disabled={pending}>{pending ? 'Dépôt…' : 'Déposer le livre'}</button>
   </div>
  </form>
 {/if}
 <div aria-busy={loading}>
  {#if loading}<p role="status">Chargement des livres…</p>
  {:else if listError}<p role="alert">{listError}</p><button class="btn" type="button" onclick={() => retry++}>Réessayer</button>
  {:else}
   <ul>
    {#each books as book (book.id)}
     <li>
      <strong>{book.title}</strong>
      {#if book.author}<span>{book.author}</span>{/if}
      {#if book.publisher}<span>{book.publisher}</span>{/if}
      {#if book.genre}<span>{book.genre}</span>{/if}
      {#if book.isbn}<span>ISBN {book.isbn}</span>{/if}
      {#if book.info}<span>{book.info}</span>{/if}
      {#if canFavorite}{#if book.reference}<FavoriteButton type="livre" cible={book.reference} title={book.title} author={book.author} initial={book.favorite} label={book.title}/>{/if}{/if}
     </li>
    {:else}
     <li>Aucun livre renseigné pour le moment.</li>
    {/each}
   </ul>
  {/if}
 </div>
</section>

<style>
 .box-books{border-top:1px solid var(--border);margin-top:16px;padding-top:16px;font-size:13px;overflow-wrap:anywhere}
 h3{font-size:14px;margin:0 0 8px}
 .confirmation{color:var(--positive);margin:0 0 8px}
 .confirmation:empty{display:none}
 .visitor-hint{margin:0 0 8px;color:var(--text-secondary)}
 form{display:grid;gap:12px}
 .field{min-width:0}
 label{display:block;font-weight:500}
 label span,li span{color:var(--text-secondary);font-weight:400}
 label span{margin-inline-start:4px}
 .input{display:block;width:100%;min-height:44px;margin-top:4px;padding:8px;border:1px solid var(--field-border);border-radius:8px;background:var(--field);color:var(--text);font-size:16px}
 .field-note{color:var(--text-secondary);font-size:12px;line-height:1.5;margin:4px 0 0}
 .field-note:empty{display:none}
 .source{margin-top:0}
 .lookup-row{display:flex;flex-wrap:wrap;gap:8px;align-items:stretch}
 .lookup-row .input{flex:1 1 160px;width:auto;margin-top:4px}
 .lookup-row .btn{margin-top:4px;padding:0 16px;border:1px solid var(--field-border);border-radius:8px;background:var(--field);color:var(--text);font-weight:500;white-space:nowrap}
 .lookup-row .btn:disabled{opacity:.6}
 .suggestions{margin:4px 0 0;padding:4px;list-style:none;border:1px solid var(--field-border);border-radius:8px;background:var(--surface);max-height:min(320px,50svh);overflow-y:auto}
 .suggestions li{display:grid;gap:2px;min-height:44px;padding:8px;border-radius:6px;cursor:pointer;font-weight:500}
 .suggestions li span{display:block;font-size:12px}
 .suggestions li[aria-selected='true'],.suggestions li:hover{background:var(--surface-raised)}
 .suggestions li[aria-selected='true']{outline:2px solid var(--accent);outline-offset:-2px}
 .actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px}
 .btn{min-height:44px}
 ul{padding:0;margin:8px 0 0;list-style:none}
 li{padding:8px 0;border-bottom:1px solid var(--border)}
 li:last-child{border-bottom:0}
 li span{display:block}
 @media(max-width:700px){.lookup-row .btn{width:100%}}
</style>
