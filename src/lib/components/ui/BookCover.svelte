<script lang="ts">
 import Book from 'phosphor-svelte/lib/BookIcon';
 import {normalizeIsbn} from '../../types/book-lookup.ts';
 type Props = {title: string; isbn?: string | null; coverId?: number | null; size?: 'sm' | 'md' | 'lg'};
 let {title, isbn = null, coverId = null, size = 'md'}: Props = $props();
 const normalized = $derived(isbn ? normalizeIsbn(isbn) : null);
 const src = $derived(normalized ? `/api/covers/${normalized}` : coverId ? `/api/covers/id/${coverId}` : null);
 const initials = $derived([...title.matchAll(/[\p{L}\p{N}]+/gu)].slice(0, 2).map(word => [...word[0]][0].toUpperCase()).join(''));
 let failed = $state<string | null>(null);
 const showImage = $derived(src !== null && failed !== src);
</script>

<span class="book-cover {size}" aria-hidden="true">
 {#if showImage}
  <img {src} alt="" loading="lazy" decoding="async" onerror={() => failed = src}/>
 {:else}
  <Book size={size === 'lg' ? 28 : size === 'md' ? 22 : 18} weight="duotone"/>{#if size !== 'sm' && initials}<b>{initials}</b>{/if}
 {/if}
</span>

<style>
 .book-cover{flex:none;aspect-ratio:2/3;border-radius:4px 6px 6px 4px;background:var(--surface-raised);color:var(--muted);border:1px solid var(--border);display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;overflow:hidden;box-sizing:border-box}
 .sm{width:40px}.md{width:72px}.lg{width:120px}
 img{width:100%;height:100%;object-fit:cover;display:block}
 b{font-family:Manrope,sans-serif;font-size:13px;letter-spacing:.04em;color:var(--text-secondary)}
 .lg b{font-size:18px}
</style>
