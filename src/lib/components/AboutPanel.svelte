<script lang="ts">
 import {aboutBlocks, aboutTitle} from '#lib/content/about.ts';
</script>

<section class="about-panel" aria-labelledby="about-title">
 <div class="about-inner">
  <h2 id="about-title">{aboutTitle}</h2>
  {#each aboutBlocks as block}
   {#if block.type === 'lead'}
    <p class="about-lead">{block.text}</p>
   {:else if block.type === 'heading'}
    <h3>{block.text}</h3>
   {:else if block.type === 'paragraph'}
    <p>{#each block.parts as part}{#if typeof part === 'string'}{part}{:else if 'em' in part}<em>{part.em}</em>{:else}<sup>{part.sup}</sup>{/if}{/each}</p>
   {:else if block.type === 'quote'}
    <blockquote><p>{block.text}</p></blockquote>
   {:else if block.type === 'list'}
    <ul>{#each block.items as item}<li>{item}</li>{/each}</ul>
   {:else if block.type === 'gallery'}
    <div class="about-gallery">
     {#each block.images as image}
      <figure>
       <img src={image.src} alt={image.alt} width={image.width} height={image.height} loading="lazy" decoding="async"/>
      </figure>
     {/each}
    </div>
   {:else if block.type === 'notes'}
    <ol class="about-notes" aria-label="Notes">
     {#each block.items as note}
      <li value={Number(note.mark)}>{note.text}</li>
     {/each}
    </ol>
   {:else if block.type === 'sources'}
    <div class="about-sources">
     <h3>Sources</h3>
     <ul>{#each block.items as item}<li>{item}</li>{/each}</ul>
    </div>
   {/if}
  {/each}
 </div>
</section>

<style>
 .about-panel{position:absolute;inset:0;overflow:auto;background:var(--surface);color:var(--text-secondary);font-size:14.67px;line-height:1.7}
 :root[data-theme=light] .about-panel{background:#f0b785}
 :root[data-theme=light] .about-notes,:root[data-theme=light] .about-sources{color:var(--text-secondary)}
 .about-inner{max-width:720px;margin:0 auto;padding:32px 24px 48px;overflow-wrap:anywhere}
 h2{font-size:24px;color:var(--text);margin:0 0 24px}
 h3{font-size:14.67px;font-weight:700;color:var(--text);margin:32px 0 8px;letter-spacing:0}
 p{margin:0 0 16px}
 .about-lead{font-size:18.67px;font-weight:700;line-height:1.5;color:var(--text);margin:0 0 8px}
 sup{font-size:.7em;line-height:0}
 blockquote{margin:24px 0;padding:0 0 0 16px;border-left:3px solid var(--accent);font-style:italic}
 blockquote p{margin:0}
 ul{margin:0 0 16px;padding-left:24px}
 li{margin:0 0 4px}
 .about-gallery{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:24px 0}
 figure{margin:0;min-width:0}
 img{display:block;width:100%;height:auto;border:1px solid var(--border);border-radius:var(--panel-radius);background:var(--surface-raised)}
 .about-notes{margin:40px 0 0;padding-left:24px;font-size:10.67px;line-height:1.6;color:var(--muted)}
 .about-notes li{margin:0 0 4px}
 .about-sources{margin-top:24px;font-size:12px;line-height:1.6;color:var(--muted)}
 .about-sources h3{font-size:12px;margin:0 0 4px}
 .about-sources ul{padding-left:0;list-style:none}
 @media(max-width:700px){.about-inner{padding:24px 16px 40px}h2{font-size:22px}.about-gallery{grid-template-columns:1fr}}
</style>
