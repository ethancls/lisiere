<script lang="ts">
 import Star from 'phosphor-svelte/lib/StarIcon';
 import {Button, IconButton, toast} from '#lib/components/ui';
 import type {FavoriteType} from '#lib/types/favorites.ts';

 let {type, cible, label, title, author = null, initial, variant = 'button', onChange}: {variant?: 'icon' | 'button'; type: FavoriteType; cible: string; label: string; title?: string; author?: string | null; initial?: boolean; onChange?: (favorite: boolean) => void} = $props();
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
   if (variant === 'icon') toast(error);
  } finally {
   pending = false;
  }
 }
</script>

<div class="favorite-control" class:icon={variant === 'icon'}>
 {#if variant === 'icon'}
  <IconButton variant="ghost" aria-pressed={favorite} aria-label={(favorite ? 'Retirer des favoris : ' : 'Ajouter aux favoris : ') + label} title={favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'} disabled={!loaded || pending} onclick={toggle}>
   <Star weight={favorite ? 'fill' : 'regular'} color={favorite ? 'var(--accent)' : undefined} aria-hidden="true"/>
  </IconButton>
 {:else}
  <Button variant="secondary" aria-pressed={favorite} disabled={!loaded || pending} onclick={toggle}>
   <Star weight={favorite ? 'fill' : 'regular'} color={favorite ? 'var(--accent)' : undefined} aria-hidden="true"/>
   <span>{favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}<span class="sr-only"> : {label}</span></span>
  </Button>
 {/if}
 <span class="sr-only" role="status">{status}</span>
 {#if error}<span class="favorite-error" role="alert">{error}</span>{/if}
</div>

<style>
 .favorite-control{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;margin:8px 0}
 .favorite-control.icon{margin:0;gap:0;flex-wrap:nowrap}
 .favorite-control.icon .favorite-error{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}
 .favorite-error{font-size:12px;color:var(--negative)}
 .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
</style>
