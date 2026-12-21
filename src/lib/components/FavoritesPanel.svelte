<script lang="ts">
 import {onMount} from 'svelte';
 import {goto} from '$app/navigation';
 import {page} from '$app/state';
 import {pagedList} from '#lib/paged-list.svelte.ts';
 import {Segmented} from '#lib/components/ui';
 import ListPage from '#lib/components/ListPage.svelte';
 import {plural} from '#lib/components/favorites-format.ts';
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

 const count = $derived(
  view === 'notifications' ? (notes.loaded ? plural(unread, 'non lue', 'non lues') : '')
  : view === 'boites' ? (boxes.loaded ? plural(boxes.total, 'boîte', 'boîtes') : '')
  : books.loaded ? plural(books.total, 'livre', 'livres') : ''
 );

 function choose(next: string) {
  const url = new URL(page.url.href);
  if (next === 'notifications') url.searchParams.delete('vue');
  else url.searchParams.set('vue', next);
  void goto(url.pathname + url.search, {replace: true, reset: false});
 }

 onMount(() => {
  void notes.reload();
  void boxes.reload();
  void books.reload();
 });
</script>

{#snippet tabs()}
 <div class="fav-tabs"><Segmented label="Favoris" {items} value={view} onValueChange={choose}/></div>
{/snippet}

<ListPage title="Favoris" {count}>
 {#if view === 'notifications'}
  <NotificationsList {tabs} {notes} {unread} onRead={setUnread}/>
 {:else if view === 'boites'}
  <FavoriteBoxes {tabs} {boxes}/>
 {:else}
  <FavoriteBooks {tabs} {books} bind:openFollow/>
 {/if}
</ListPage>

<style>
 .fav-tabs{max-width:100%;overflow-x:auto}
 .fav-tabs :global(.segmented button){height:40px}
 @media(max-width:700px){.fav-tabs{display:grid;flex:1 1 100%}.fav-tabs :global(.segmented button){height:44px;padding:0 8px}.fav-tabs :global(.segmented){display:grid;grid-template-columns:repeat(3,1fr)}}
</style>
