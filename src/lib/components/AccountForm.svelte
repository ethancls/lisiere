<script lang="ts">
 import { enhance } from '$app/forms';
 import { goto } from '$app/navigation';
 import { page } from '$app/state';
 import { safeReturn } from '#lib/return-path.ts';
 import { Button, Field, Segmented, TextInput } from '#lib/components/ui';
 import PasswordInput from './PasswordInput.svelte';
 import NewPassword from './NewPassword.svelte';
 import ArrowUpRight from 'phosphor-svelte/lib/ArrowUpRightIcon';
 let { form, signup = false }: { form?: {message?:string}|null; signup?: boolean } = $props();
 const retour = $derived('?retour=' + encodeURIComponent(safeReturn(page.url.searchParams.get('retour'))));
 let pending = $state(false);
 let password = $state('');
 let confirmation = $state('');
 const validPassword = $derived(password.length >= 8 && password.length <= 128 && password === confirmation);
 const modes = [{value:'connexion',label:'Connexion'},{value:'inscription',label:'Créer un compte'}];
 function switchMode(mode: string) {
  if ((mode === 'inscription') !== signup) void goto('/' + mode + retour);
 }
</script>
  <h2>{signup ? 'Rejoins l’histoire.' : 'Heureux de te revoir.'}</h2>
  <p class="muted">{signup ? 'Un compte pour explorer et contribuer.' : 'Tes prochaines découvertes sont tout près.'}</p>
  <div class="switch"><Segmented label="Accès au compte" items={modes} value={signup?'inscription':'connexion'} onValueChange={switchMode}/></div>
  <form method="POST" use:enhance={()=>{
   pending=true;
   return async({result,update})=>{await update({reset:result.type==='success'});pending=false;};
  }}>
   {#if signup}<Field label="Pseudo">{#snippet children(f)}<TextInput id={f.id} name="name" required maxlength={50} autocomplete="username" placeholder="Votre pseudo"/>{/snippet}</Field>{/if}
   <Field label="Adresse e-mail">{#snippet children(f)}<TextInput id={f.id} type="email" name="email" required autocomplete="email" placeholder="nom@exemple.fr"/>{/snippet}</Field>
   {#if signup}
    <NewPassword bind:password bind:confirmation/>
   {:else}
    <PasswordInput id="password" name="password" label="Mot de passe" bind:value={password} placeholder="Votre mot de passe"/>
   {/if}
   {#if form?.message}<p class="error" role="alert">{form.message}</p>{/if}
   <Button type="submit" variant="primary" size="lg" style="width:100%" disabled={pending||(signup&&!validPassword)}>{pending?'Chargement…':signup?'Créer mon compte':'Se connecter'}</Button>
  </form>
  <a href={'/mot-de-passe-oublie'+retour} class="forgot-password"><span class="forgot-label">Mot de passe oublié ?</span><span class="forgot-arrow"><ArrowUpRight size={15}/></span></a>
<style>
 div.switch{display:block;margin:24px 0;padding:0;border:0;background:none}
 .switch :global(.segmented){display:flex;background:var(--outline-bg)}
 .switch :global(.segmented button){flex:1;height:var(--control-h-md)}
 @media(max-width:700px){.switch :global(.segmented button){height:var(--control-h-lg)}}
 form{display:grid;gap:20px}
 form :global(.error){margin:0}
 :global(.forgot-password){display:flex;align-items:center;justify-content:center;gap:4px;width:fit-content;min-height:var(--control-h-lg);margin:12px auto 0;padding:5px 0;color:var(--lime);font-size:12px;text-decoration:none}
 .forgot-label{position:relative}
 .forgot-label::after{content:'';position:absolute;left:0;right:0;bottom:-4px;height:1px;background:currentColor;transform:scaleX(0);transform-origin:left;transition:transform 180ms ease}
 .forgot-arrow{display:inline-flex;transition:transform 180ms ease}
 :global(.forgot-password:hover) .forgot-label::after,:global(.forgot-password:focus-visible) .forgot-label::after{transform:scaleX(1)}
 :global(.forgot-password:hover) .forgot-arrow,:global(.forgot-password:focus-visible) .forgot-arrow{transform:translate(1px,-1px)}
 @media(prefers-reduced-motion:reduce){.forgot-label::after,.forgot-arrow{transition:none}:global(.forgot-password:hover) .forgot-arrow,:global(.forgot-password:focus-visible) .forgot-arrow{transform:none}}
</style>
