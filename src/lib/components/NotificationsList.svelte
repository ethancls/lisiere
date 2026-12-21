<script lang="ts">
 import {Button} from '#lib/components/ui';
 import LoadingSkeleton from '#lib/components/LoadingSkeleton.svelte';
 import {boxHref, boxName, fullDate, relativeDate} from '#lib/components/favorites-format.ts';
 import type {pagedList} from '#lib/paged-list.svelte.ts';
 import type {AppNotification} from '#lib/types/favorites.ts';

 let {notes, unread, onRead}: {notes: ReturnType<typeof pagedList<AppNotification>>; unread: number; onRead: (unread: number) => void} = $props();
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
 <div class="fav-heading">
  <h2 id="fav-notes-title">Notifications</h2>
  <span class="fav-count" aria-live="polite">{unread > 0 ? `${unread} non lue${unread > 1 ? 's' : ''}` : ''}</span>
  <Button variant="secondary" disabled={marking || unread === 0} onclick={markAllRead}>Tout marquer comme lu</Button>
 </div>
 {#if markError}<p class="fav-error" role="alert">{markError}</p>{/if}
 {#if notes.loading && !notes.loaded}
  <LoadingSkeleton variant="list" label="Chargement des notifications"/>
 {:else if notes.error && !notes.loaded}
  <p class="fav-state" role="alert">{notes.error} <Button variant="ghost" onclick={() => notes.reload()}>Réessayer</Button></p>
 {:else if notes.items.length === 0}
  <div class="fav-empty">
   <p>Aucune notification pour l’instant. Mettez une boîte ou un livre en favori pour être prévenu d’un nouveau dépôt.</p>
   <Button variant="primary" href="/carte">Explorer la carte</Button>
  </div>
 {:else}
  <ul class="fav-list">
   {#each notes.items as note (note.id)}
    {@const name = boxName(note.boxReference, note.boxId)}
    <li>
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
  {#if notes.hasMore}<div class="fav-more"><Button variant="secondary" disabled={notes.loading} onclick={() => notes.more()}>Voir plus</Button></div>{/if}
  {#if notes.error && notes.loaded}<p class="fav-error" role="alert">{notes.error}</p>{/if}
 {/if}
</section>

<style>
 .fav-heading{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:0 0 12px}
 h2{font-size:14px;font-weight:500;margin:0;color:var(--text)}
 .fav-count{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums;margin-right:auto}
 .fav-list{list-style:none;margin:0;padding:0;border-top:1px solid var(--border)}
 .fav-list li{border-bottom:1px solid var(--border)}
 .note{display:flex;align-items:flex-start;gap:12px;padding:12px 8px;min-height:44px;color:inherit;text-decoration:none;border-radius:var(--control-radius)}
 .note:hover{background:var(--surface-raised)}
 .note:focus-visible{outline:var(--focus-ring);outline-offset:-2px}
 .dot{flex:none;width:8px;height:8px;margin-top:7px;border-radius:50%;background:transparent}
 .unread .dot{background:var(--accent)}
 .note-text{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}
 strong{font-size:14px;font-weight:500;line-height:1.5;color:var(--text);overflow-wrap:anywhere}
 .unread strong{color:var(--accent)}
 .note-title{font-size:13px;color:var(--text);overflow-wrap:anywhere}
 .note-meta{font-size:12px;line-height:1.5;color:var(--text-secondary);overflow-wrap:anywhere}
 .note-go{flex:none;align-self:center;font-size:12px;color:var(--accent);white-space:nowrap}
 .fav-state{padding:12px 0;font-size:13px;color:var(--text-secondary)}
 .fav-error{font-size:12px;color:var(--negative);margin:8px 0 0}
 .fav-empty{display:grid;justify-items:start;gap:16px;padding:16px 0;font-size:13px;color:var(--text-secondary)}
 .fav-empty p{margin:0}
 .fav-more{display:flex;justify-content:center;margin-top:16px}
 .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
 @media(max-width:700px){.note-go{display:none}}
</style>
