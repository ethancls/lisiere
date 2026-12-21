<script lang="ts">
 import {Dialog as BitsDialog,Portal} from 'bits-ui';
 import X from 'phosphor-svelte/lib/XIcon';
 import {uid} from './id.ts';
 import type {Snippet} from 'svelte';

 interface Props {
  open?: boolean;
  title: string;
  description?: string;
  closeLabel?: string;
  handle?: boolean;
  closeOnEscape?: boolean;
  closeOnInteractOutside?: boolean;
  onOpenChange?: (open: boolean)=>void;
  children: Snippet;
  footer?: Snippet;
 }
 let {open=$bindable(false),title,description='',closeLabel='Fermer',handle=true,closeOnEscape=true,closeOnInteractOutside=true,onOpenChange,children,footer}: Props = $props();
 const titleId=uid("sheet"),descriptionId=uid("sheet");
 function handleOpenChange(next: boolean){open=next;onOpenChange?.(next);}
</script>

<BitsDialog.Root bind:open onOpenChange={handleOpenChange}>
 {#if open}<Portal>
  <BitsDialog.Overlay class="kit-sheet-overlay"/>
  <BitsDialog.Content class="kit-sheet-shell" interactOutsideBehavior={closeOnInteractOutside?undefined:'ignore'} onEscapeKeydown={closeOnEscape?undefined:event=>event.preventDefault()} aria-describedby={description?descriptionId:undefined}>
   {#if handle}<div class="sheet-handle" aria-hidden="true"></div>{/if}
   <div class="sheet-header">
    <div class="sheet-heading"><BitsDialog.Title class="kit-sheet-title" id={titleId}>{title}</BitsDialog.Title>
     {#if description}<BitsDialog.Description class="kit-sheet-description" id={descriptionId}>{description}</BitsDialog.Description>{/if}
    </div>
    <BitsDialog.Close class="kit-sheet-close" aria-label={closeLabel}><X size={18}/></BitsDialog.Close>
   </div>
   <div class="sheet-body">{@render children()}</div>
   {#if footer}<div class="sheet-footer">{@render footer()}</div>{/if}
  </BitsDialog.Content>
 </Portal>{/if}
</BitsDialog.Root>

<style>
 :global(.kit-sheet-overlay){position:fixed;inset:0;z-index:80;background:#0009}
 :global(.kit-sheet-shell){position:fixed;z-index:81;inset:auto 0 0 0;margin:0 auto;display:flex;flex-direction:column;width:100%;max-width:640px;height:max-content;max-height:85svh;border:1px solid var(--border);border-bottom:0;border-radius:16px 16px 0 0;background:var(--surface);color:var(--text);box-shadow:var(--popover-shadow);outline:none}
 .sheet-handle{width:40px;height:4px;margin:8px auto 0;border-radius:99px;background:var(--border);flex-shrink:0}
 .sheet-header{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:16px 20px 12px}
 :global(.kit-sheet-title){margin:0;font-family:Manrope,sans-serif;font-size:20px;font-weight:500;letter-spacing:-.4px;line-height:1.3;color:var(--text)}
 :global(.kit-sheet-description){margin:6px 0 0;font-size:13px;line-height:1.6;color:var(--text-secondary)}
 :global(.kit-sheet-close){display:grid;place-items:center;flex-shrink:0;width:40px;height:40px;margin:-6px -6px 0 0;padding:0;border:0;border-radius:var(--control-radius);background:transparent;color:var(--text-secondary);cursor:pointer;transition:color 160ms ease,background-color 160ms ease}
 :global(.kit-sheet-close:hover){background:var(--surface-raised);color:var(--text)}
 :global(.kit-sheet-close:focus-visible){outline:var(--focus-ring);outline-offset:2px}
 .sheet-body{flex:1;min-height:0;overflow:auto;padding:8px 20px 20px}
 .sheet-footer{display:flex;align-items:center;justify-content:flex-end;gap:12px;padding:12px 20px calc(16px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--border);background:var(--surface)}
 @media(max-width:700px){:global(.kit-sheet-close){width:var(--control-h-lg);height:var(--control-h-lg)}}
</style>
