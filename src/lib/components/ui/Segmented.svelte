<script lang="ts">
 import {uid} from './id.ts';

 export interface KitSegmentedItem {
  value: string;
  label: string;
  disabled?: boolean;
 }

 interface Props {
  value?: string;
  items: KitSegmentedItem[];
  label?: string;
  onValueChange?: (value: string)=>void;
 }
 let {value=$bindable(undefined as string|undefined),items,label='',onValueChange}: Props = $props();
 const id=uid("segmented");
 function choose(next: string){value=next;onValueChange?.(next);}
 function onKeydown(event: KeyboardEvent,index: number){
  const count=items.length;
  const next=event.key==='ArrowRight'||event.key==='ArrowDown'?(index+1)%count
   :event.key==='ArrowLeft'||event.key==='ArrowUp'?(index-1+count)%count
   :event.key==='Home'?0:event.key==='End'?count-1:-1;
  if(next<0||next===index)return;
  event.preventDefault();
  choose(items[next].value);
  document.getElementById(`${id}-${next}`)?.focus();
 }
</script>

<div class="segmented" role="radiogroup" aria-label={label||undefined}>
 {#each items as item,index}
  <button type="button" role="radio" id={`${id}-${index}`} aria-checked={value===item.value} tabindex={value===item.value?0:-1} data-active={value===item.value?'true':undefined} disabled={item.disabled} onclick={()=>choose(item.value)} onkeydown={event=>onKeydown(event,index)}>{item.label}</button>
 {/each}
</div>

<style>
 .segmented{display:inline-flex;align-items:center;gap:4px;padding:4px;border:var(--shape-line) solid var(--segment-line);border-radius:var(--shape-radius);background:var(--surface)}
 button{display:inline-flex;align-items:center;justify-content:center;height:32px;padding:0 14px;border:0;border-radius:calc(var(--shape-radius) - 4px);background:transparent;color:var(--text-secondary);font:inherit;font-size:13px;font-weight:500;line-height:20px;white-space:nowrap;cursor:pointer;transition:color 160ms ease,background-color 160ms ease}
 button[data-active]{background:var(--selected-bg);color:var(--selected-text)}
 @media(hover:hover){
  button:hover:not(:disabled,[data-active]){background:var(--selected-bg);color:var(--selected-text)}
  button[data-active]:hover:not(:disabled){background:transparent;color:var(--outline-text);box-shadow:inset 0 0 0 var(--shape-line) var(--selected-bg)}
 }
 button:focus-visible{outline:var(--focus-ring);outline-offset:2px}
 button:disabled{opacity:.5;cursor:not-allowed}
 @media(max-width:700px){button{height:36px}}
</style>
