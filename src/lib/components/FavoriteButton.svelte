<script lang="ts">
 import Star from 'phosphor-svelte/lib/StarIcon';
 import type {FavoriteType} from '#lib/types/favorites.ts';

 let {type, cible, label, title, author = null, initial, onChange}: {type: FavoriteType; cible: string; label: string; title?: string; author?: string | null; initial?: boolean; onChange?: (favorite: boolean) => void} = $props();
 let favorite = $state(false), loaded = $state(false), pending = $state(false), error = $state(''), status = $state('');

 $effect(() => {
  if (initial !== undefined) {
   favorite = initial;
   loaded = true;
   return;
  }
  const controller = new AbortController();
  loaded = false;
  fetch(`/api/favoris/${type}/${encodeURIComponent(cible)}`, {signal: controller.signal})
   .then(async response => {
    const data = await response.json();
    if (!response.ok) throw new Error(data.message);
    favorite = data.favori;
    loaded = true;
   })
   .catch(() => {
    if (!controller.signal.aborted) error = 'Statut du favori indisponible.';
   });
  return () => controller.abort();
 });

 async function toggle() {
  const next = !favorite;
  pending = true;
  error = '';
  status = '';
  try {
   const response = await fetch(next ? '/api/favoris' : `/api/favoris/${type}/${encodeURIComponent(cible)}`, next
    ? {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(type === 'boite' ? {type, id: Number(cible)} : {type, reference: cible, title, author})}
    : {method: 'DELETE'});
   const data = await response.json();
   if (!response.ok) throw new Error(data.message);
   favorite = next;
   status = next ? 'Ajouté aux favoris.' : 'Retiré des favoris.';
   onChange?.(next);
  } catch (e) {
   error = e instanceof Error ? e.message : 'Mise à jour impossible. Réessayez.';
  } finally {
   pending = false;
  }
 }
</script>

<div class="favorite-control">
 <button type="button" class="favorite-button" class:active={favorite} disabled={!loaded || pending} onclick={toggle}>
  <Star size={18} weight={favorite ? 'fill' : 'regular'} aria-hidden="true"/>
  <span>{favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}<span class="sr-only"> : {label}</span></span>
 </button>
 <span class="sr-only" role="status">{status}</span>
 {#if error}<span class="favorite-error" role="alert">{error}</span>{/if}
</div>

<style>
 .favorite-control{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;margin:8px 0}
 .favorite-button{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:8px 12px;border:1px solid var(--border);border-radius:var(--control-radius);background:transparent;font-size:13px;font-weight:500;line-height:20px;color:var(--text-secondary);text-align:left}
 .favorite-button:hover:not(:disabled){color:var(--accent);border-color:var(--accent)}
 .favorite-button.active{color:var(--accent);border-color:var(--accent)}
 .favorite-button:disabled{opacity:.6;cursor:default}
 .favorite-error{font-size:12px;color:var(--negative)}
 .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
</style>
