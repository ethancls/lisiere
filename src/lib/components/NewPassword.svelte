<script lang="ts">
 import Check from 'phosphor-svelte/lib/CheckIcon';
 import X from 'phosphor-svelte/lib/XIcon';
 import PasswordInput from './PasswordInput.svelte';
 let {password=$bindable(''),confirmation=$bindable('')}:{password?:string;confirmation?:string}=$props();
 const validLength=$derived(password.length>=8&&password.length<=128);
 const matches=$derived(confirmation.length>0&&confirmation===password);
</script>
<div class="new-password">
 <div class="group">
  <PasswordInput id="new-password" name="password" label="Nouveau mot de passe" bind:value={password} autocomplete="new-password" placeholder="Choisissez un mot de passe" minlength={8} describedby="password-rule"/>
  <p id="password-rule" class="password-rule" class:valid={validLength} class:invalid={password.length>0&&!validLength} aria-live="polite">{#if validLength}<Check size={14}/>{:else}<X size={14}/>{/if} Entre 8 et 128 caractères</p>
 </div>
 <div class="group">
  <PasswordInput id="confirmation" name="confirmation" label="Confirmer le mot de passe" bind:value={confirmation} autocomplete="new-password" placeholder="Saisissez-le à nouveau" describedby="password-match" invalid={confirmation.length>0&&!matches} toggleLabels={['Afficher la confirmation','Masquer la confirmation']}/>
  <p id="password-match" class="password-rule" class:valid={matches} class:invalid={confirmation.length>0&&!matches} aria-live="polite">{#if matches}<Check size={14}/>{:else}<X size={14}/>{/if} Les mots de passe correspondent</p>
 </div>
</div>
<style>
 .new-password{display:grid;gap:20px}
 .password-rule{display:flex;align-items:center;gap:8px;margin:8px 0 0;font-size:12px;line-height:1.5;color:var(--muted)}
 .password-rule.valid{color:var(--positive)}
 .password-rule.invalid{color:var(--negative)}
</style>
