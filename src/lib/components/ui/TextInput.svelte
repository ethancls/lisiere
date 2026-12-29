<script lang="ts">
 import type {HTMLInputAttributes} from 'svelte/elements';

 interface Props extends Omit<HTMLInputAttributes,'value'|'class'> {
  value?: string;
  invalid?: boolean;
 }
 let {value=$bindable(''),invalid=false,...rest}: Props = $props();
</script>

<input {...rest} bind:value class="kit-input" data-invalid={invalid?'true':undefined} aria-invalid={invalid?'true':undefined}/>

<style>
 .kit-input{display:block;width:100%;height:var(--control-h-lg);margin:0;padding:0 12px;border:var(--shape-line) solid var(--field-border);border-radius:var(--shape-radius);background:var(--field);color:var(--text);font:inherit;font-size:14px;line-height:20px;box-shadow:none}
 .kit-input::placeholder{color:var(--muted);opacity:1}
 .kit-input:hover:not(:disabled):not(:focus-visible){border-color:color-mix(in srgb,var(--field-border) 70%,var(--accent))}
 .kit-input:focus-visible{outline:var(--focus-ring);outline-offset:2px;border-color:var(--field-border)}
 .kit-input[data-invalid]{border-color:var(--negative)}
 .kit-input:disabled{opacity:.5;cursor:not-allowed}
 @media(max-width:700px){.kit-input{font-size:16px}}
</style>
