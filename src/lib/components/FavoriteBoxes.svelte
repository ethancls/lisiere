<script lang="ts">
 import {Button, toast} from '#lib/components/ui';
 import LoadingSkeleton from '#lib/components/LoadingSkeleton.svelte';
 import {boxHref, boxName, plural} from '#lib/components/favorites-format.ts';
 import type {pagedList} from '#lib/paged-list.svelte.ts';
 import type {FavoriteBox} from '#lib/types/favorites.ts';
 import MapPin from 'phosphor-svelte/lib/MapPinIcon';

 let {boxes}: {boxes: ReturnType<typeof pagedList<FavoriteBox>>} = $props();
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
 <div class="fav-heading"><h2 id="fav-boxes-title">Boîtes favorites</h2></div>
 {#if error}<p class="fav-error" role="alert">{error}</p>{/if}
 {#if boxes.loading && !boxes.loaded}
  <LoadingSkeleton variant="list" label="Chargement des boîtes favorites"/>
 {:else if boxes.error && !boxes.loaded}
  <p class="fav-state" role="alert">{boxes.error} <Button variant="ghost" onclick={() => boxes.reload()}>Réessayer</Button></p>
 {:else if boxes.items.length === 0}
  <div class="fav-empty">
   <p>Aucune boîte en favori. Ouvrez une boîte sur la carte et choisissez « Ajouter aux favoris » pour être prévenu de chaque nouveau livre.</p>
   <Button variant="primary" href="/carte">Explorer la carte</Button>
  </div>
 {:else}
  <ul class="cards">
   {#each boxes.items as box (box.id)}
    {@const name = boxName(box.reference, box.id)}
    <li class="card">
     <div class="card-text">
      <a class="card-name" href={boxHref(box.id)}>{name}</a>
      <span class="meta">{box.address ?? 'Adresse non renseignée'}, {box.postalCode} {box.commune}</span>
      <span class="meta">{box.bookCount === 0 ? 'Aucun livre en ce moment' : plural(box.bookCount, 'livre en ce moment', 'livres en ce moment')}</span>
     </div>
     <div class="card-actions">
      <Button variant="secondary" href={boxHref(box.id)} aria-label={'Voir sur la carte : ' + name}><MapPin aria-hidden="true"/>Voir sur la carte</Button>
      <Button variant="ghost" disabled={busy === box.id} aria-label={'Retirer des favoris : ' + name} onclick={() => remove(box)}>Retirer</Button>
     </div>
    </li>
   {/each}
  </ul>
  {#if boxes.hasMore}<div class="fav-more"><Button variant="secondary" disabled={boxes.loading} onclick={() => boxes.more()}>Voir plus</Button></div>{/if}
  {#if boxes.error && boxes.loaded}<p class="fav-error" role="alert">{boxes.error}</p>{/if}
 {/if}
</section>

<style>
 .fav-heading{padding:0 0 12px}
 h2{font-size:14px;font-weight:500;margin:0;color:var(--text)}
 .cards{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:12px}
 .card{display:flex;flex-direction:column;justify-content:space-between;gap:12px;min-width:0;padding:16px;border:1px solid var(--border);border-radius:var(--panel-radius);background:var(--surface)}
 .card-text{display:flex;flex-direction:column;gap:4px;min-width:0}
 .card-name{display:inline-flex;align-items:center;min-height:40px;font-size:14px;font-weight:500;line-height:1.5;color:var(--text);overflow-wrap:anywhere;text-decoration:none}
 .card-name:hover{color:var(--accent);text-decoration:underline}
 .meta{font-size:12px;line-height:1.5;color:var(--text-secondary);overflow-wrap:anywhere}
 @media(max-width:700px){.card-name{min-height:44px}}
 .card-actions{display:flex;flex-wrap:wrap;gap:8px}
 .fav-state{padding:12px 0;font-size:13px;color:var(--text-secondary)}
 .fav-error{font-size:12px;color:var(--negative);margin:0 0 8px}
 .fav-empty{display:grid;justify-items:start;gap:16px;padding:16px 0;font-size:13px;color:var(--text-secondary)}
 .fav-empty p{margin:0}
 .fav-more{display:flex;justify-content:center;margin-top:16px}
</style>
