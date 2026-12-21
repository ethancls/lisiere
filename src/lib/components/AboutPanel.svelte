<script lang="ts">
 import {aboutBlocks, aboutTitle} from '#lib/content/about.ts';
</script>

<section class="about-panel" aria-labelledby="about-title">
 <div class="about-inner">
  <h2 id="about-title">{aboutTitle}</h2>
  {#each aboutBlocks as block}
   {#if block.type === 'paragraph'}
    <p class="about-body">{#each block.parts as part}{#if typeof part === 'string'}{part}{:else}<strong>{part.strong}</strong>{/if}{/each}</p>
   {:else if block.type === 'gallery'}
    <div class="about-gallery">
     {#each block.images as image}
      <figure>
       <img src={image.src} alt={image.alt} width={image.width} height={image.height} loading="lazy" decoding="async"/>
      </figure>
     {/each}
    </div>
   {/if}
  {/each}
 </div>
</section>

<style>
 .about-panel{position:absolute;inset:0;overflow:auto;background:var(--surface);color:var(--text-secondary);line-height:1.7}
 .about-inner{max-width:720px;margin:0 auto;padding:32px 24px 48px;overflow-wrap:anywhere}
 h2{color:var(--text);margin:0 0 24px}
 p{margin:0 0 16px}
 .about-body{text-align:justify;hyphens:auto;-webkit-hyphens:auto}
 strong{font-weight:700;color:var(--text)}
 .about-gallery{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:24px 0}
 figure{margin:0;min-width:0}
 img{display:block;width:100%;height:auto;border:1px solid var(--border);border-radius:var(--panel-radius);background:var(--surface-raised)}
 @media(max-width:700px){.about-inner{padding:24px 16px 40px}.about-gallery{grid-template-columns:1fr}}
</style>
