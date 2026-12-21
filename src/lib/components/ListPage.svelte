<script lang="ts">
 import type {Snippet} from 'svelte';
 let {title,count='',children}:{title:string;count?:string;children:Snippet}=$props();
</script>

<main class="list-page">
 <div class="list-head">
  <h1>{title}</h1>
  <span aria-live="polite">{count}</span>
 </div>
 {@render children()}
</main>

<style>
 .list-page{width:100%;max-width:1272px;margin:0 auto;padding:24px 24px 32px}
 .list-head{display:flex;align-items:baseline;gap:12px;margin-bottom:16px}
 h1{margin:0;font-size:20px;line-height:28px;font-weight:500;letter-spacing:-.4px}
 span{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
 @media(max-width:1000px){.list-page{padding:16px 16px 24px}}
</style>
