<script lang="ts">
 import { enhance } from '$app/forms'; import ArrowLeft from 'phosphor-svelte/lib/ArrowLeftIcon';
 import MailCheck from 'phosphor-svelte/lib/EnvelopeSimpleIcon';
 import { page } from '$app/state'; import { safeReturn } from '#lib/return-path.ts';
 import { Button, Field, TextInput } from '#lib/components/ui';
 let {form}=$props(); let pending=$state(false);
 const retour=$derived('?retour='+encodeURIComponent(safeReturn(page.url.searchParams.get('retour'))));
</script>
<svelte:head><title>CLAP | Mot de passe oublié</title></svelte:head>
 <span class="eyebrow">Votre compte</span>
 {#if form?.sent}
  <div class="auth-state-icon"><MailCheck size={28}/></div><h2>Vérifiez vos e-mails</h2>
  <p class="muted" role="status">Si un compte correspond à cette adresse, vous recevrez un lien de réinitialisation.</p>
  <p class="small muted">Le lien est valable 30 minutes. Pensez à vérifier vos courriers indésirables.</p>
 {:else}
  <h2>Mot de passe oublié ?</h2><p class="muted">Indiquez votre adresse e-mail pour recevoir un lien de réinitialisation.</p>
  <form method="POST" use:enhance={()=>{pending=true;return async({update})=>{await update({reset:false});pending=false;};}}>
   <Field label="Adresse e-mail">{#snippet children(f)}<TextInput id={f.id} name="email" type="email" required maxlength={254} autocomplete="email" placeholder="nom@exemple.fr"/>{/snippet}</Field>
   {#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
   <Button type="submit" variant="primary" size="lg" style="width:100%" disabled={pending}>{pending?'Envoi…':'Recevoir le lien'}</Button>
  </form>
 {/if}
 <a class="auth-back" href={'/connexion'+retour}><ArrowLeft size={15}/> Retour à la connexion</a>
<style>
 form{display:grid;gap:20px}
 form :global(.error){margin:0}
</style>
