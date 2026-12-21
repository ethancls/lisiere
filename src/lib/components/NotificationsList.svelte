<script lang="ts">
 import {Button} from '#lib/components/ui';
 import type {Snippet} from 'svelte';
 import LoadingSkeleton from '#lib/components/LoadingSkeleton.svelte';
 import {boxHref, boxName, fullDate, relativeDate} from '#lib/components/favorites-format.ts';
 import type {pagedList} from '#lib/paged-list.svelte.ts';
 import type {AppNotification} from '#lib/types/favorites.ts';

 let {tabs, notes, unread, onRead}: {tabs: Snippet; notes: ReturnType<typeof pagedList<AppNotification>>; unread: number; onRead: (unread: number) => void} = $props();
 let marking = $state(false), markError = $state('');
 const now = Date.now();

 async function post(body: object) {
  const response = await fetch('/api/notifications/read', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body), keepalive: true});
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message ?? 'Mise à jour impossible. Réessayez.');
  return data.unread as number;
 }

 async function markAllRead() {
  marking = true;
  markError = '';
  try {
   onRead(await post({all: true}));
   notes.update(note => ({...note, unread: false}));
  } catch (e) {
   markError = e instanceof Error ? e.message : 'Mise à jour impossible. Réessayez.';
  } finally {
   marking = false;
  }
 }

 function open(note: AppNotification) {
  if (!note.unread) return;
  notes.update(item => item.id === note.id ? {...item, unread: false} : item);
  post({ids: [note.id]}).then(onRead).catch(() => notes.update(item => item.id === note.id ? {...item, unread: true} : item));
 }
</script>

<section class="fav-block" aria-labelledby="fav-notes-title">
 <h2 class="sr-only" id="fav-notes-title">Notifications</h2>
 <div class="list-toolbar">
  {@render tabs()}
  <span class="list-action"><Button disabled={marking || unread === 0} onclick={markAllRead}>Tout marquer comme lu</Button></span>
 </div>
 {#if markError}<p class="fav-error" role="alert">{markError}</p>{/if}
 {#if notes.loading && !notes.loaded}
  <ul class="tile-grid" aria-hidden="true">{#each Array(4) as _}<li class="tile skeleton"><LoadingSkeleton variant="list" announce={false}/></li>{/each}</ul>
  <p class="sr-only" role="status">Chargement des notifications</p>
 {:else if notes.error && !notes.loaded}
  <div class="list-state" role="alert"><p>{notes.error}</p><Button onclick={() => notes.reload()}>Réessayer</Button></div>
 {:else if notes.items.length === 0}
  <div class="list-state">
   <p>Aucune notification pour l’instant. Mettez une boîte ou un livre en favori pour être prévenu d’un nouveau dépôt.</p>
   <Button variant="primary" href="/carte">Explorer la carte</Button>
  </div>
 {:else}
  <ul class="note-list">
   {#each notes.items as note (note.id)}
    {@const name = boxName(note.boxReference, note.boxId)}
    <li class="tile">
     <a class="note" class:unread={note.unread} href={boxHref(note.boxId)} onclick={() => open(note)}>
      <span class="dot" aria-hidden="true"></span>
      <span class="note-text">
       <strong>{#if note.unread}<span class="sr-only">Non lue : </span>{/if}{note.type === 'livre' ? 'Livre suivi déposé' : 'Nouveau livre'} dans « {name} »</strong>
       <span class="note-title">« {note.title} »{#if note.author}, {note.author}{/if}</span>
       <span class="note-meta">{note.boxAddress ?? 'Adresse non renseignée'}, {note.postalCode} {note.commune}</span>
       <time class="note-meta" datetime={note.createdAt} title={fullDate(note.createdAt)}>{relativeDate(note.createdAt, now)}</time>
      </span>
      <span class="note-go" aria-hidden="true">Voir sur la carte</span>
     </a>
    </li>
   {/each}
  </ul>
  {#if notes.hasMore}<div class="list-more"><Button variant="secondary" disabled={notes.loading} onclick={() => notes.more()}>Voir plus</Button></div>{/if}
  {#if notes.error && notes.loaded}<p class="fav-error" role="alert">{notes.error}</p>{/if}
 {/if}
</section>

<style>
 h2{font-size:14px;font-weight:500;margin:0;color:var(--text)}
 .note-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}
 .note-list .tile{padding:0}
 .note{display:flex;align-items:flex-start;gap:12px;padding:16px;min-height:44px;color:inherit;text-decoration:none;border-radius:var(--panel-radius)}
 .note:hover{background:var(--surface-raised)}
 .note:focus-visible{outline:var(--focus-ring);outline-offset:-2px}
 .dot{flex:none;width:8px;height:8px;margin-top:7px;border-radius:50%;background:transparent}
 .unread .dot{background:var(--negative)}
 .note-text{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}
 strong{font-size:14px;font-weight:500;line-height:1.5;color:var(--text);overflow-wrap:anywhere}
 .unread strong{color:var(--accent)}
 .note-title{font-size:13px;color:var(--text);overflow-wrap:anywhere}
 .note-meta{font-size:12px;line-height:1.5;color:var(--text-secondary);overflow-wrap:anywhere}
 .note-go{flex:none;align-self:center;font-size:12px;color:var(--accent);white-space:nowrap}
 .fav-error{font-size:12px;color:var(--negative);margin:8px 0 0}
 .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
 @media(max-width:700px){.note-go{display:none}}
</style>
