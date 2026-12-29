<script lang="ts">
 import type {Snippet} from 'svelte';
 import type {HTMLAnchorAttributes,HTMLButtonAttributes} from 'svelte/elements';

 export type KitButtonAttrs = HTMLButtonAttributes & Omit<HTMLAnchorAttributes,'href'>;
 export interface KitButtonProps {
  variant?: 'primary'|'secondary'|'ghost'|'danger';
  size?: 'md'|'lg';
  iconOnly?: boolean;
  href?: string;
  children: Snippet;
 }
 interface Props extends KitButtonProps {
  type?: 'button'|'submit'|'reset';
  disabled?: boolean;
 }
 let {variant='secondary',size='md',iconOnly=false,href,children,type='button',disabled=false,...rest}: Props & Omit<KitButtonAttrs,'type'|'disabled'|'href'|'children'|'class'> = $props();
</script>

{#if href !== undefined}
 <a {...rest} {href} class="kit-button" data-variant={variant} data-size={size} data-icon={iconOnly?'true':undefined} tabindex={disabled?-1:undefined} aria-disabled={disabled?'true':undefined}>{@render children()}</a>
{:else}
 <button {...rest} {type} {disabled} class="kit-button" data-variant={variant} data-size={size} data-icon={iconOnly?'true':undefined}>{@render children()}</button>
{/if}

<style>
 .kit-button{display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap;border:var(--shape-line) solid transparent;border-radius:var(--shape-radius);font:inherit;font-size:13px;font-weight:500;line-height:20px;text-decoration:none;cursor:pointer;box-shadow:none;transition:color 160ms ease,background-color 160ms ease,border-color 160ms ease}
 .kit-button[data-size='md']{height:var(--control-h-md);padding:0 16px}
 .kit-button[data-size='lg']{height:var(--control-h-lg);padding:0 20px}
 .kit-button[data-icon]{width:var(--control-h-md);padding:0;flex-shrink:0}
 .kit-button[data-icon][data-size='lg']{width:var(--control-h-lg)}
 :global(.kit-button svg){width:18px;height:18px;flex-shrink:0}
 .kit-button[data-variant='primary']{background:var(--action);color:var(--on-action);border-color:var(--action)}
 .kit-button[data-variant='secondary']{background:var(--outline-bg);color:var(--outline-text);border-color:var(--outline-line)}
 .kit-button[data-variant='ghost']{background:transparent;color:var(--text-secondary)}
 .kit-button[data-variant='ghost']:hover:not(:disabled){background:var(--surface-raised);color:var(--text)}
 .kit-button[data-variant='danger']{background:var(--negative-surface);color:var(--negative)}
 .kit-button[data-variant='danger']:hover:not(:disabled){background:color-mix(in srgb,var(--negative) 14%,var(--surface))}
 @media(hover:hover){
  .kit-button[data-variant='primary']:hover:not(:disabled,[aria-disabled='true']){background:transparent;color:var(--action);border-color:var(--action)}
  .kit-button[data-variant='secondary']:hover:not(:disabled,[aria-disabled='true']){background:var(--action);color:var(--on-action);border-color:var(--action)}
  :global(.kit-button[data-variant='secondary']:hover:not(:disabled) svg){fill:currentColor}
 }
 .kit-button:disabled{opacity:.5;cursor:not-allowed}
 .kit-button:focus-visible{outline:var(--focus-ring);outline-offset:2px}
 @media(max-width:700px){.kit-button[data-size='md']{height:var(--control-h-lg);padding:0 20px}.kit-button[data-size='md'][data-icon]{width:var(--control-h-lg);padding:0}}
</style>
