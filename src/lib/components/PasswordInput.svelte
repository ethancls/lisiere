<script lang="ts">
 import Eye from 'phosphor-svelte/lib/EyeIcon';
 import EyeSlash from 'phosphor-svelte/lib/EyeSlashIcon';
 import {Field,TextInput} from '#lib/components/ui';
 interface Props {
  id: string;
  name?: string;
  label?: string;
  value?: string;
  autocomplete?: 'current-password'|'new-password';
  placeholder?: string;
  minlength?: number;
  describedby?: string;
  invalid?: boolean;
  toggleLabels?: [string,string];
 }
 let {id,name='currentPassword',label='Mot de passe actuel',value=$bindable(''),autocomplete='current-password',placeholder,minlength,describedby,invalid=false,toggleLabels=['Afficher le mot de passe','Masquer le mot de passe']}: Props = $props();
 let visible=$state(false);
</script>

<Field {label} {id}>
 {#snippet children(field)}
  <div class="password-field">
   <TextInput id={field.id} {name} type={visible?'text':'password'} bind:value {autocomplete} {placeholder} {minlength} maxlength={128} required aria-describedby={describedby} {invalid}/>
   <button class="password-toggle" type="button" aria-label={visible?toggleLabels[1]:toggleLabels[0]} aria-pressed={visible} onclick={()=>visible=!visible}>{#if visible}<EyeSlash size={18}/>{:else}<Eye size={18}/>{/if}</button>
  </div>
 {/snippet}
</Field>

<style>
 .password-field{position:relative}
 .password-field :global(.kit-input){padding-right:48px}
 .password-field .password-toggle{position:absolute;top:0;right:0;transform:none;display:grid;place-items:center;width:var(--control-h-lg);height:var(--control-h-lg);padding:0;border:0;border-radius:var(--control-radius);background:transparent;color:var(--muted);box-shadow:none;cursor:pointer}
 .password-field .password-toggle:hover{color:var(--text);background:transparent}
 .password-field .password-toggle:focus-visible{outline:var(--focus-ring);outline-offset:-2px}
</style>
