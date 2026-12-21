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
  closeOnEscape?: boolean;
  closeOnInteractOutside?: boolean;
  onOpenChange?: (open: boolean)=>void;
  children: Snippet;
  footer?: Snippet;
 }
 let {open=$bindable(false),title,description='',closeLabel='Fermer',closeOnEscape=true,closeOnInteractOutside=true,onOpenChange,children,footer}: Props = $props();
 const titleId=uid("dialog"),descriptionId=uid("dialog");
 function handleOpenChange(next: boolean){open=next;onOpenChange?.(next);}
</script>

<BitsDialog.Root bind:open onOpenChange={handleOpenChange}>
 {#if open}<Portal>
  <BitsDialog.Overlay class="kit-dialog-overlay"/>
  <BitsDialog.Content class="kit-dialog-shell" interactOutsideBehavior={closeOnInteractOutside?undefined:'ignore'} onEscapeKeydown={closeOnEscape?undefined:event=>event.preventDefault()} aria-describedby={description?descriptionId:undefined}>
   <div class="dialog-header">
    <div class="dialog-heading"><BitsDialog.Title class="kit-dialog-title" id={titleId}>{title}</BitsDialog.Title>
     {#if description}<BitsDialog.Description class="kit-dialog-description" id={descriptionId}>{description}</BitsDialog.Description>{/if}
    </div>
    <BitsDialog.Close class="kit-dialog-close" aria-label={closeLabel}><X size={18}/></BitsDialog.Close>
   </div>
   <div class="dialog-body">{@render children()}</div>
   {#if footer}<div class="dialog-footer">{@render footer()}</div>{/if}
  </BitsDialog.Content>
 </Portal>{/if}
</BitsDialog.Root>

<style>
 :global(.kit-dialog-overlay){position:fixed;inset:0;z-index:80;background:#0009}
 :global(.kit-dialog-shell){position:fixed;z-index:81;inset:0;margin:auto;display:flex;flex-direction:column;width:min(560px,calc(100% - 32px));height:max-content;max-height:calc(100svh - 32px);border:1px solid var(--border);border-radius:16px;background:var(--surface);color:var(--text);box-shadow:var(--popover-shadow);outline:none}
 .dialog-header{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:24px;border-bottom:1px solid var(--border)}
 :global(.kit-dialog-title){margin:0;font-family:Manrope,sans-serif;font-size:24px;font-weight:500;letter-spacing:-.4px;line-height:1.3;color:var(--text)}
 :global(.kit-dialog-description){margin:8px 0 0;font-size:13px;line-height:1.6;color:var(--text-secondary)}
 :global(.kit-dialog-close){display:grid;place-items:center;flex-shrink:0;width:40px;height:40px;margin:-8px -8px 0 0;padding:0;border:0;border-radius:var(--control-radius);background:transparent;color:var(--text-secondary);cursor:pointer;transition:color 160ms ease,background-color 160ms ease}
 :global(.kit-dialog-close:hover){background:var(--surface-raised);color:var(--text)}
 :global(.kit-dialog-close:focus-visible){outline:var(--focus-ring);outline-offset:2px}
 .dialog-body{flex:1;min-height:0;overflow:auto;padding:24px}
 .dialog-footer{display:flex;align-items:center;justify-content:flex-end;gap:12px;padding:16px 24px;border-top:1px solid var(--border);background:var(--surface)}
 @media(max-width:700px){
  :global(.kit-dialog-shell){width:100%;height:100svh;max-height:none;border:0;border-radius:0}
  :global(.kit-dialog-close){width:var(--control-h-lg);height:var(--control-h-lg)}
  .dialog-header{padding:20px}.dialog-body{padding:20px}.dialog-footer{padding:16px 20px}
 }
</style>
