<script lang="ts">
 import {Select as BitsSelect} from 'bits-ui';
 import CaretDown from 'phosphor-svelte/lib/CaretDownIcon';
 import Check from 'phosphor-svelte/lib/CheckIcon';

 export interface KitSelectItem {
  value: string;
  label: string;
  disabled?: boolean;
 }

 interface Props {
  value?: string;
  items: KitSelectItem[];
  label?: string;
  placeholder?: string;
  size?: 'md'|'lg';
  variant?: 'field'|'fill';
  disabled?: boolean;
  invalid?: boolean;
  onValueChange?: (value: string|undefined)=>void;
 }
 let {value=$bindable(undefined as string|undefined),items,label='',placeholder='Choisir…',size='md',variant='field',disabled=false,invalid=false,onValueChange}: Props = $props();
 const selected=$derived(items.find(item=>item.value===value));
</script>

<BitsSelect.Root type="single" {items} {value} {disabled} allowDeselect={false} onValueChange={next=>onValueChange?.(next)}>
 <BitsSelect.Trigger class="kit-select-trigger" data-size={size} data-variant={variant} data-invalid={invalid?'true':undefined} aria-label={label||undefined}>
  <span class="kit-select-value" data-placeholder={selected?'false':'true'}>{selected?.label ?? placeholder}</span>
  <CaretDown size={16}/>
 </BitsSelect.Trigger>
 <BitsSelect.Portal>
  <BitsSelect.Content class="kit-select-content" side="bottom" align="start" sideOffset={6} collisionPadding={12}>
   <BitsSelect.Viewport>
    {#each items as item (item.value)}
     <BitsSelect.Item value={item.value} label={item.label} disabled={item.disabled} class="kit-select-item">
      {#snippet children({selected})}
       <span class="kit-select-item-label">{item.label}</span><span class="kit-select-check">{#if selected}<Check size={16}/>{/if}</span>
      {/snippet}
     </BitsSelect.Item>
    {/each}
   </BitsSelect.Viewport>
  </BitsSelect.Content>
 </BitsSelect.Portal>
</BitsSelect.Root>

<style>
 :global(.kit-select-trigger){display:inline-flex;align-items:center;justify-content:space-between;gap:12px;height:var(--control-h-md);min-width:96px;padding:0 12px;border:var(--shape-line) solid var(--field-border);border-radius:var(--shape-radius);background:var(--field);color:var(--text);font:inherit;font-size:13px;font-weight:400;line-height:20px;font-variant-numeric:tabular-nums;cursor:pointer;box-shadow:none;transition:color 160ms ease,border-color 160ms ease}
 :global(.kit-select-trigger[data-size='lg']){height:var(--control-h-lg)}
 :global(.kit-select-trigger:hover:not(:disabled)),:global(.kit-select-trigger[data-state='open']){border-color:var(--accent)}
 :global(.kit-select-trigger svg){flex-shrink:0;color:var(--muted);transition:color 160ms ease}
 :global(.kit-select-trigger:hover:not(:disabled) svg),:global(.kit-select-trigger[data-state='open'] svg){color:var(--accent)}
 :global(.kit-select-trigger[data-variant='fill']){background:var(--action);border-color:var(--action);color:var(--on-action);font-weight:500}
 :global(.kit-select-trigger[data-variant='fill'][data-state='open']){border-color:var(--action)}
 :global(.kit-select-trigger[data-variant='fill'] svg),:global(.kit-select-trigger[data-variant='fill'][data-state='open'] svg){color:var(--on-action)}
 @media(hover:hover){
  :global(.kit-select-trigger[data-variant='fill']:hover:not(:disabled)){background:transparent;color:var(--action);border-color:var(--action)}
  :global(.kit-select-trigger[data-variant='fill']:hover:not(:disabled) svg){color:var(--action)}
 }
 :global(.kit-select-trigger:focus-visible){outline:var(--focus-ring);outline-offset:2px}
 :global(.kit-select-trigger:disabled){opacity:.5;cursor:not-allowed}
 :global(.kit-select-trigger[data-invalid]){border-color:var(--negative)}
 :global(.kit-select-value){min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 :global(.kit-select-value[data-placeholder='true']){color:var(--muted)}
 :global(.kit-select-content){z-index:70;min-width:var(--bits-select-anchor-width);max-height:min(280px,var(--bits-select-content-available-height,280px));padding:4px;overflow:auto;overscroll-behavior:contain;background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:var(--panel-radius);box-shadow:var(--popover-shadow);outline:none}
 :global(.kit-select-item){display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:40px;padding:8px 12px;border-radius:var(--control-radius);font-size:13px;line-height:20px;cursor:pointer;outline:none;transition:color 160ms ease,background-color 160ms ease}
 :global(.kit-select-item[data-selected]){color:var(--accent)}
 :global(.kit-select-item[data-highlighted]){background:var(--surface-raised)}
 :global(.kit-select-item:focus-visible){outline:var(--focus-ring);outline-offset:2px}
 :global(.kit-select-item[data-disabled]){opacity:.5;cursor:not-allowed}
 :global(.kit-select-check){display:grid;place-items:center;width:16px;height:16px;color:var(--accent)}
 @media(max-width:700px){:global(.kit-select-trigger){height:var(--control-h-lg);font-size:16px}}
</style>
