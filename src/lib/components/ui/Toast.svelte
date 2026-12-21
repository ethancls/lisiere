<script lang="ts">
 import {dismissToast,toasts} from './toast.svelte.ts';
 import X from 'phosphor-svelte/lib/XIcon';
</script>

<div class="toast-region" role="region" aria-label="Notifications">
 {#each toasts as entry (entry.id)}
  <div class="toast" role="status">
   <span class="toast-message">{entry.message}</span>
   {#if entry.action}<button type="button" class="toast-action" onclick={()=>{entry.action?.onClick();dismissToast(entry.id);}}>{entry.action.label}</button>{/if}
   <button type="button" class="toast-close" aria-label="Fermer" onclick={()=>dismissToast(entry.id)}><X size={14}/></button>
  </div>
 {/each}
</div>

<style>
 .toast-region{position:fixed;left:16px;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:90;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none}
 .toast{display:flex;align-items:center;gap:12px;max-width:520px;width:fit-content;padding:12px 8px 12px 16px;border:1px solid var(--border);border-radius:var(--panel-radius);background:var(--surface-raised);color:var(--text);box-shadow:var(--popover-shadow);font-size:13px;line-height:20px;pointer-events:auto}
 .toast-message{min-width:0}
 .toast-action{flex-shrink:0;min-height:40px;padding:0 8px;border:0;border-radius:var(--control-radius);background:transparent;color:var(--accent);font:inherit;font-size:13px;font-weight:500;line-height:20px;cursor:pointer}
 .toast-action:hover{background:var(--accent-surface)}
 .toast-action:focus-visible,.toast-close:focus-visible{outline:var(--focus-ring);outline-offset:2px}
 .toast-close{display:grid;place-items:center;flex-shrink:0;width:40px;height:40px;padding:0;border:0;border-radius:var(--control-radius);background:transparent;color:var(--muted);cursor:pointer}
 .toast-close:hover{background:var(--surface);color:var(--text)}
 @media(max-width:700px){.toast-region{bottom:calc(72px + env(safe-area-inset-bottom,0px))}.toast{width:100%}.toast-close{width:44px;height:44px}.toast-action{min-height:44px}}
</style>
