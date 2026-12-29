<script lang="ts">
 import {Combobox as BitsCombobox} from 'bits-ui';
 import CaretDown from 'phosphor-svelte/lib/CaretDownIcon';
 import Check from 'phosphor-svelte/lib/CheckIcon';
 import type {KitSelectItem} from './Select.svelte';

 interface Props {
  value?: string;
  items: KitSelectItem[];
  label?: string;
  placeholder?: string;
  size?: 'md'|'lg';
  disabled?: boolean;
  invalid?: boolean;
  emptyText?: string;
  onValueChange?: (value: string|undefined)=>void;
 }
 let {value=$bindable(undefined as string|undefined),items,label='',placeholder='Rechercher…',size='md',disabled=false,invalid=false,emptyText='Aucun résultat',onValueChange}: Props = $props();
 let search=$state('');
 const normalize=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const filtered=$derived(items.filter(item=>normalize(item.label).includes(normalize(search))));
 $effect(()=>{search=items.find(item=>item.value===value)?.label??'';});
</script>

<BitsCombobox.Root type="single" {items} {value} {disabled} inputValue={search} onValueChange={next=>onValueChange?.(next)}>
 <div class="combobox" data-size={size} data-invalid={invalid?'true':undefined} oninput={event=>search=(event.target as HTMLInputElement).value}>
  <BitsCombobox.Input class="kit-combobox-input" {placeholder} aria-label={label||undefined}/>
  <BitsCombobox.Trigger class="kit-combobox-caret" aria-label={label?`${label} : ouvrir les choix`:'Ouvrir les choix'}><CaretDown size={16}/></BitsCombobox.Trigger>
  <BitsCombobox.Portal>
   <BitsCombobox.Content class="kit-combobox-content" side="bottom" align="start" sideOffset={6} collisionPadding={12}>
    <BitsCombobox.Viewport>
     {#each filtered as item (item.value)}
      <BitsCombobox.Item value={item.value} label={item.label} disabled={item.disabled} class="kit-combobox-item">
       {#snippet children({selected})}
        <span class="kit-combobox-item-label">{item.label}</span><span class="kit-combobox-check">{#if selected}<Check size={16}/>{/if}</span>
       {/snippet}
      </BitsCombobox.Item>
     {/each}
     {#if filtered.length===0}<div class="combobox-empty">{emptyText}</div>{/if}
    </BitsCombobox.Viewport>
   </BitsCombobox.Content>
  </BitsCombobox.Portal>
 </div>
</BitsCombobox.Root>

<style>
 .combobox{position:relative;display:flex;align-items:center;min-width:0}
 :global(.kit-combobox-input){display:block;width:100%;height:var(--control-h-md);margin:0;padding:0 44px 0 12px;border:var(--shape-line) solid var(--field-border);border-radius:var(--shape-radius);background:var(--field);color:var(--text);font:inherit;font-size:13px;line-height:20px;box-shadow:none}
 .combobox[data-size='lg'] :global(.kit-combobox-input){height:var(--control-h-lg)}
 :global(.kit-combobox-input::placeholder){color:var(--muted);opacity:1}
 :global(.kit-combobox-input:focus-visible){outline:var(--focus-ring);outline-offset:2px}
 .combobox[data-invalid] :global(.kit-combobox-input){border-color:var(--negative)}
 :global(.kit-combobox-input:disabled){opacity:.5;cursor:not-allowed}
 :global(.kit-combobox-caret){position:absolute;right:0;top:0;display:grid;place-items:center;width:var(--control-h-md);height:var(--control-h-md);padding:0;border:0;border-radius:0 var(--shape-radius) var(--shape-radius) 0;background:transparent;color:var(--muted);cursor:pointer;transition:color 160ms ease}
 .combobox[data-size='lg'] :global(.kit-combobox-caret){width:var(--control-h-lg);height:var(--control-h-lg)}
 :global(.kit-combobox-caret:hover),:global(.kit-combobox-caret[data-state='open']){color:var(--accent)}
 :global(.kit-combobox-caret:focus-visible){outline:var(--focus-ring);outline-offset:2px}
 :global(.kit-combobox-caret:disabled){opacity:.5;cursor:not-allowed}
 :global(.kit-combobox-content){z-index:70;min-width:min(var(--bits-combobox-anchor-width,220px),calc(100vw - 24px));max-width:calc(100vw - 24px);max-height:min(280px,var(--bits-combobox-content-available-height,280px));padding:4px;overflow:auto;overscroll-behavior:contain;background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:var(--panel-radius);box-shadow:var(--popover-shadow);outline:none}
 :global(.kit-combobox-item){display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:40px;padding:8px 12px;border-radius:var(--control-radius);font-size:13px;line-height:20px;cursor:pointer;outline:none;transition:color 160ms ease,background-color 160ms ease}
 :global(.kit-combobox-item[data-selected]){color:var(--accent)}
 :global(.kit-combobox-item[data-highlighted]){background:var(--surface-raised)}
 :global(.kit-combobox-item:focus-visible){outline:var(--focus-ring);outline-offset:2px}
 :global(.kit-combobox-item[data-disabled]){opacity:.5;cursor:not-allowed}
 :global(.kit-combobox-check){display:grid;place-items:center;width:16px;height:16px;color:var(--accent)}
 .combobox-empty{padding:12px;font-size:13px;line-height:20px;color:var(--muted);text-align:center}
 @media(max-width:700px){:global(.kit-combobox-input){height:var(--control-h-lg);font-size:16px}:global(.kit-combobox-caret){width:var(--control-h-lg);height:var(--control-h-lg)}}
</style>
