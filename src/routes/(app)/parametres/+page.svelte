<script lang="ts">
 import {enhance} from '$app/forms';
 import AppHeader from '#lib/components/AppHeader.svelte';
 import NewPassword from '#lib/components/NewPassword.svelte';
 import PasswordInput from '#lib/components/PasswordInput.svelte';
 import {Button,Field,TextInput} from '#lib/components/ui';
 import ArrowLeft from 'phosphor-svelte/lib/ArrowLeftIcon';
 let {data,form}=$props();
 let pending=$state(''),password=$state(''),confirmation=$state('');
 const validPassword=$derived(password.length>=8&&password.length<=128&&password===confirmation);
</script>
<svelte:head><title>CLAP | Paramètres</title></svelte:head>
<div class="settings-page"><AppHeader user={data.user} showSearch={false} settings/>
 <main class="settings-main">
  <div class="back"><Button href="/carte" variant="ghost"><ArrowLeft/>Retour à la carte</Button></div>
  <div class="settings-heading"><h1>Paramètres</h1><p>Votre profil et la sécurité de votre compte.</p></div>
  {#if data.emailConfirmed}<p class="success" role="status">Adresse e-mail confirmée.</p>{/if}
  {#if data.emailPending}<p class="success" role="status">Un lien de confirmation a été envoyé à votre nouvelle adresse.</p>{/if}
  {#if data.verificationError}<p class="error" role="alert">Le lien de confirmation est invalide ou a expiré. Faites une nouvelle demande.</p>{/if}
  <section class="card settings-section" aria-labelledby="profile-heading">
   <div class="section-intro"><h2 id="profile-heading">Profil</h2><p>Votre nom et votre pseudo</p></div>
   <form method="POST" action="?/profile" use:enhance={()=>{pending='profile';return async({update})=>{await update({reset:false});pending='';};}}>
    <Field label="Pseudo">{#snippet children(f)}<TextInput id={f.id} name="name" value={data.user.name} required maxlength={50} autocomplete="username"/>{/snippet}</Field>
    <div class="settings-grid">
     <Field label="Prénom">{#snippet children(f)}<TextInput id={f.id} name="firstName" value={data.user.firstName} maxlength={80} autocomplete="given-name"/>{/snippet}</Field>
     <Field label="Nom">{#snippet children(f)}<TextInput id={f.id} name="lastName" value={data.user.lastName} maxlength={80} autocomplete="family-name"/>{/snippet}</Field>
    </div>
    {#if form?.section==='profile'}{#if form.error}<p class="error" role="alert">{form.error}</p>{:else if form.success}<p class="success" role="status">{form.success}</p>{/if}{/if}
    <div class="actions"><Button type="submit" variant="primary" size="lg" disabled={!!pending}>{pending==='profile'?'Enregistrement…':'Enregistrer le profil'}</Button></div>
   </form>
  </section>
  <section class="card settings-section" aria-labelledby="email-heading">
   <div class="section-intro"><h2 id="email-heading">Adresse e-mail</h2><p>Adresse actuelle : <span>{data.user.email}</span></p></div>
   <form method="POST" action="?/email" use:enhance={()=>{pending='email';return async({update})=>{await update({reset:false});pending='';};}}>
    <Field label="Nouvelle adresse e-mail" help="Le changement prend effet après confirmation par e-mail.">{#snippet children(f)}<TextInput id={f.id} name="email" type="email" required maxlength={254} autocomplete="email" placeholder="nom@exemple.fr" aria-describedby={f.describedby}/>{/snippet}</Field>
    <PasswordInput id="email-current-password"/>
    {#if form?.section==='email'}{#if form.error}<p class="error" role="alert">{form.error}</p>{:else if form.success}<p class="success" role="status">{form.success}</p>{/if}{/if}
    <div class="actions"><Button type="submit" variant="primary" size="lg" disabled={!!pending}>{pending==='email'?'Envoi…':'Confirmer le changement'}</Button></div>
   </form>
  </section>
  <section class="card settings-section" aria-labelledby="password-heading">
   <div class="section-intro"><h2 id="password-heading">Mot de passe</h2><p>Les autres sessions seront déconnectées après la modification.</p></div>
   <form method="POST" action="?/password" use:enhance={()=>{pending='password';return async({result,update})=>{await update({reset:result.type==='success'});if(result.type==='success'){password='';confirmation='';}pending='';};}}>
    <PasswordInput id="password-current"/><NewPassword bind:password bind:confirmation/>
    {#if form?.section==='password'}{#if form.error}<p class="error" role="alert">{form.error}</p>{:else if form.success}<p class="success" role="status">{form.success}</p>{/if}{/if}
    <div class="actions"><Button type="submit" variant="primary" size="lg" disabled={!!pending||!validPassword}>{pending==='password'?'Enregistrement…':'Modifier le mot de passe'}</Button></div>
   </form>
  </section>
 </main></div>
<style>
 .settings-page{min-height:100svh;background:var(--page);color:var(--text)}
 .settings-main{display:grid;gap:24px;width:min(920px,100%);margin:0 auto;padding:16px 32px 80px;box-sizing:border-box}
 .back{margin-left:-16px}
 .settings-heading h1{font-size:30px;font-weight:500;margin:0;letter-spacing:-.6px}
 .settings-heading p{color:var(--text-secondary);font-size:14px;margin:8px 0 0}
 .settings-main>:global(.success),.settings-main>:global(.error){margin:0}
 .settings-section{display:grid;grid-template-columns:240px minmax(0,1fr);gap:32px;padding:24px;border:1px solid var(--border);border-radius:12px;background:var(--surface)}
 .section-intro h2{font-size:18px;font-weight:500;letter-spacing:0;margin:0}
 .section-intro p{font-size:13px;color:var(--text-secondary);margin:12px 0 0;overflow-wrap:anywhere}
 form{display:grid;gap:20px;min-width:0;align-content:start}
 form :global(.success),form :global(.error){margin:0}
 .settings-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}
 .actions{display:flex;justify-content:flex-end}
 .settings-page :global(.success){color:var(--positive);background:var(--surface-raised);font-size:13px}
 .settings-page :global(.error){color:var(--negative);background:var(--error-surface);font-size:13px}
 .settings-page :global(.kit-button[data-variant=primary]:disabled){opacity:1;background:var(--surface-raised);color:var(--text-secondary);cursor:not-allowed}
 @media(max-width:800px){.settings-section{grid-template-columns:1fr;gap:24px}.settings-main{padding:16px 24px 56px}}
 @media(max-width:500px){.settings-main{padding:16px 16px 40px}.back{margin-left:-12px}.settings-heading h1{font-size:26px}.settings-grid{grid-template-columns:1fr}.settings-section{padding:20px}.actions :global(.kit-button){width:100%}}
</style>
