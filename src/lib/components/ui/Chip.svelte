<script lang="ts">
 import X from 'phosphor-svelte/lib/XIcon';

 interface Props {
  label: string;
  onRemove?: ()=>void;
  disabled?: boolean;
 }
 let {label,onRemove,disabled=false}: Props = $props();
</script>

<button type="button" class="chip" aria-label={`Retirer le filtre : ${label}`} {disabled} onclick={()=>onRemove?.()}><span>{label}</span><X size={14}/></button>

<style>
 .chip{display:inline-flex;align-items:center;gap:8px;min-height:40px;max-width:100%;padding:0 8px 0 14px;border:var(--shape-line) solid var(--chip-line);border-radius:var(--shape-radius);background:var(--accent-surface);color:var(--accent);font:inherit;font-size:13px;font-weight:500;line-height:20px;cursor:pointer;transition:color 160ms ease,background-color 160ms ease}
 @media(hover:hover){.chip:hover:not(:disabled){background:var(--action);color:var(--on-action);border-color:var(--action)}}
 .chip:focus-visible{outline:var(--focus-ring);outline-offset:2px}
 .chip:disabled{opacity:.5;cursor:not-allowed}
 .chip span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 :global(.chip svg){flex-shrink:0}
 @media(max-width:700px){.chip{min-height:44px}}
</style>
