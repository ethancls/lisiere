<script lang="ts">
 import {Button, IconButton, toast} from '#lib/components/ui';
 import type {Snippet} from 'svelte';
 import LoadingSkeleton from '#lib/components/LoadingSkeleton.svelte';
 import {boxHref, boxName, plural} from '#lib/components/favorites-format.ts';
 import type {pagedList} from '#lib/paged-list.svelte.ts';
 import type {FavoriteBox} from '#lib/types/favorites.ts';
 import MapPin from 'phosphor-svelte/lib/MapPinIcon';
 import Star from 'phosphor-svelte/lib/StarIcon';

 let {tabs, boxes}: {tabs: Snippet; boxes: ReturnType<typeof pagedList<FavoriteBox>>} = $props();
 let busy = $state(0), error = $state('');

 async function call(request: Promise<Response>) {
  const response = await request;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message ?? 'Mise à jour impossible. Réessayez.');
 }

 async function remove(box: FavoriteBox) {
  error = '';
  busy = box.id;
  try {
   await call(fetch(`/api/favoris/boite/${box.id}`, {method: 'DELETE'}));
   boxes.remove(item => item.id === box.id);
   toast(`« ${boxName(box.reference, box.id)} » retirée des favoris.`, {action: {label: 'Annuler', onClick: () => restore(box)}});
  } catch (e) {
   error = e instanceof Error ? e.message : 'Le favori n’a pas pu être retiré. Réessayez.';
  } finally {
   busy = 0;
  }
 }

 async function restore(box: FavoriteBox) {
  try {
   await call(fetch('/api/favoris', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({type: 'boite', id: box.id})}));
   await boxes.reload();
  } catch (e) {
   toast(e instanceof Error ? e.message : 'Le favori n’a pas pu être rétabli.');
  }
 }
</script>

<section class="fav-block" aria-labelledby="fav-boxes-title">
 <h2 class="sr-only" id="fav-boxes-title">Boîtes favorites</h2>
 <div class="list-toolbar">{@render tabs()}</div>
 {#if error}<p class="fav-error" role="alert">{error}</p>{/if}
 {#if boxes.loading && !boxes.loaded}
  <ul class="tile-grid" aria-hidden="true">{#each Array(4) as _}<li class="tile skeleton"><LoadingSkeleton variant="list" announce={false}/></li>{/each}</ul>
  <p class="sr-only" role="status">Chargement des boîtes favorites</p>
 {:else if boxes.error && !boxes.loaded}
  <div class="list-state" role="alert"><p>{boxes.error}</p><Button onclick={() => boxes.reload()}>Réessayer</Button></div>
 {:else if boxes.items.length === 0}
  <div class="list-state">
   <p>Aucune boîte en favori. Ouvrez une boîte sur la carte et choisissez « Ajouter aux favoris » pour être prévenu de chaque nouveau livre.</p>
   <Button variant="primary" href="/carte">Explorer la carte</Button>
  </div>
 {:else}
  <ul class="tile-grid">
   {#each boxes.items as box (box.id)}
    {@const name = boxName(box.reference, box.id)}
    <li class="tile">
     <div class="tile-text">
      <strong class="tile-title">{name}</strong>
      <span class="tile-line">{box.address ?? 'Adresse non renseignée'}</span>
      <span class="tile-meta">{box.postalCode} {box.commune}</span>
      <span class="tile-meta">{box.bookCount === 0 ? 'Aucun livre en ce moment' : plural(box.bookCount, 'livre en ce moment', 'livres en ce moment')}</span>
     </div>
     <div class="tile-actions">
      <span class="tile-primary"><Button href={boxHref(box.id)} aria-label={'Voir sur la carte : ' + name}><MapPin aria-hidden="true"/>Voir sur la carte</Button></span>
      <IconButton variant="ghost" disabled={busy === box.id} aria-label={'Retirer des favoris : ' + name} title="Retirer des favoris" onclick={() => remove(box)}><Star weight="fill" color="var(--accent)" aria-hidden="true"/></IconButton>
     </div>
    </li>
   {/each}
  </ul>
  {#if boxes.hasMore}<div class="list-more"><Button variant="secondary" disabled={boxes.loading} onclick={() => boxes.more()}>Voir plus</Button></div>{/if}
  {#if boxes.error && boxes.loaded}<p class="fav-error" role="alert">{boxes.error}</p>{/if}
 {/if}
</section>

<style>
 .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
 .fav-error{font-size:12px;color:var(--negative);margin:0 0 8px}
</style>
