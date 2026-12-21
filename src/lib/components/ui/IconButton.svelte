<script lang="ts">
 import Button from './Button.svelte';
 import type {KitButtonAttrs} from './Button.svelte';
 import type {Snippet} from 'svelte';

 interface Props {
  variant?: 'primary'|'secondary'|'ghost'|'danger';
  size?: 'md'|'lg';
  href?: string;
  type?: 'button'|'submit'|'reset';
  disabled?: boolean;
  'aria-label': string;
  children: Snippet;
 }
 let {children,variant,size,href,type='button',disabled=false,'aria-label':ariaLabel,...rest}: Props & Omit<KitButtonAttrs,'type'|'disabled'|'href'|'children'|'class'|'aria-label'> = $props();
</script>

<Button iconOnly {...rest} {variant} {size} {href} {type} {disabled} aria-label={ariaLabel}>{@render children()}</Button>
