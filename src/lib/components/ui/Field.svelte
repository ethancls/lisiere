<script lang="ts">
 import {uid} from './id.ts';
 import type {Snippet} from 'svelte';

 interface Props {
  label: string;
  help?: string;
  error?: string;
  id?: string;
  children: Snippet<[{id: string; describedby?: string; invalid: boolean}]>;
 }
 let {label,help,error,id,children}: Props = $props();
 const fieldId=$derived(id??uid('field'));
 const helpId=$derived(help?`${fieldId}-help`:undefined);
 const errorId=$derived(error?`${fieldId}-error`:undefined);
 const describedby=$derived([helpId,errorId].filter(Boolean).join(' ')||undefined);
</script>

<div class="field">
 <label class="field-label" for={fieldId}>{label}</label>
 {@render children({id:fieldId,describedby,invalid:!!error})}
 {#if help}<p class="field-help" id={helpId}>{help}</p>{/if}
 {#if error}<p class="field-error" id={errorId} role="alert">{error}</p>{/if}
</div>

<style>
 .field{min-width:0}
 .field-label{display:block;margin:0 0 8px;font-size:13px;font-weight:500;line-height:20px;color:var(--text)}
 .field-help{display:block;margin:8px 0 0;font-size:12px;line-height:1.5;color:var(--muted)}
 .field-error{display:block;margin:8px 0 0;font-size:12px;line-height:1.5;color:var(--negative)}
</style>
