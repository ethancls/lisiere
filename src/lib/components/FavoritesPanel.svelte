<script lang="ts">
 import {onMount} from 'svelte';
 import {goto} from '$app/navigation';
 import {page} from '$app/state';
 import {pagedList} from '#lib/paged-list.svelte.ts';
 import {Segmented, Toast} from '#lib/components/ui';
 import NotificationsList from '#lib/components/NotificationsList.svelte';
 import FavoriteBoxes from '#lib/components/FavoriteBoxes.svelte';
 import FavoriteBooks from '#lib/components/FavoriteBooks.svelte';
 import type {AppNotification, FavoriteBook, FavoriteBox} from '#lib/types/favorites.ts';

 let {onUnread}: {onUnread?: (count: number) => void} = $props();
 const views = ['notifications', 'boites', 'livres'];
 const view = $derived(views.includes(page.url.searchParams.get('vue') ?? '') ? page.url.searchParams.get('vue')! : 'notifications');
 let unread = $state(0), openFollow = $state(false);

 function setUnread(count: number) {
  unread = count;
  onUnread?.(count);
 }

 const notes = pagedList<AppNotification>('/api/notifications?pageSize=20', result => {
  if (result.unread !== undefined) setUnread(result.unread);
 });
 const boxes = pagedList<FavoriteBox>('/api/favoris?type=boite&pageSize=20');
 const books = pagedList<FavoriteBook>('/api/favoris?type=livre&pageSize=20');

 const items = $derived([
  {value: 'notifications', label: unread > 0 ? `Notifications (${unread})` : 'Notifications'},
  {value: 'boites', label: boxes.loaded ? `Boîtes (${boxes.total})` : 'Boîtes'},
  {value: 'livres', label: books.loaded ? `Livres (${books.total})` : 'Livres'}
 ]);

 function choose(next: string) {
  const url = new URL(page.url.href);
  if (next === 'notifications') url.searchParams.delete('vue');
  else url.searchParams.set('vue', next);
  void goto(url.pathname + url.search, {replace: true, shallow: true});
 }

 onMount(() => {
  void notes.reload();
  void boxes.reload();
  void books.reload();
 });
</script>

<section class="favorites-panel" aria-label="Favoris et notifications">
 <div class="fav-page">
  <div class="fav-tabs"><Segmented label="Favoris" {items} value={view} onValueChange={choose}/></div>
  {#if view === 'notifications'}
   <NotificationsList {notes} {unread} onRead={setUnread}/>
  {:else if view === 'boites'}
   <FavoriteBoxes {boxes}/>
  {:else}
   <FavoriteBooks {books} bind:openFollow/>
  {/if}
 </div>
 <Toast/>
</section>

<style>
 .favorites-panel{position:absolute;inset:0;overflow:auto;padding:16px 16px 24px;background:var(--surface)}
 .fav-page{max-width:880px;margin:0 auto;display:grid;gap:16px}
 .fav-tabs{max-width:100%;overflow-x:auto}
 .fav-tabs :global(.segmented button){height:40px}
 @media(max-width:700px){.fav-tabs{display:grid}.fav-tabs :global(.segmented button){height:44px;padding:0 8px}.fav-tabs :global(.segmented){display:grid;grid-template-columns:repeat(3,1fr)}}
</style>
