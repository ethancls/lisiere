<script lang="ts">
 import {tick,untrack} from 'svelte';
 import {parseCoordinates} from '#lib/types/coordinates.ts';
 import LocationPicker from './LocationPicker.svelte';
 import {Button,Dialog,Field,TextInput} from '#lib/components/ui';
 import Plus from 'phosphor-svelte/lib/PlusIcon';import MapPin from 'phosphor-svelte/lib/MapPinIcon';
 import type {Box,Coordinates} from '#lib/types/boxes.ts';
 type Suggestion={commune:string|null;communeUnavailable:boolean;address:string|null;addressUnavailable:boolean};
 let {center=[2.35,48.862],onSaved}:{center?:[number,number];onSaved?:(box:Box)=>void}=$props();
 let open=$state(false),pending=$state(false),error=$state('');
 let address=$state(''),reference=$state(''),position=$state<Coordinates|null>(null);
 let latitude=$state(''),longitude=$state('');
 let addressEdited=$state(false),retry=$state(0);
 let result=$state<Suggestion|null>(null),loading=$state(false),lookupFailed=$state(false);
 const valid=$derived(!!address.trim()&&!!result?.commune&&!!position&&!loading);
 function setPosition(value:Coordinates){position=value;latitude=String(value.latitude);longitude=String(value.longitude);}
 function updateCoordinates(){position=parseCoordinates(String(latitude??''),String(longitude??''));}
 function reset(){addressEdited=false;address='';reference='';position=null;latitude='';longitude='';error='';}
 $effect(()=>{
  if(!open)return;
  void tick().then(()=>{document.getElementById('box-address')?.focus();});
 });
 $effect(()=>{
  const point=position;
  if(!open)return;
  void retry;
  result=null;lookupFailed=false;loading=!!point;error='';
  if(!untrack(()=>addressEdited))address='';
  if(!point)return;
  const controller=new AbortController();
  const query=new URLSearchParams({lat:String(point.latitude),lon:String(point.longitude)});
  const timer=setTimeout(()=>{
   void fetch('/api/reverse-address?'+query,{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(10000)])})
    .then(async response=>{
     if(!response.ok)throw new Error();
     const suggestion:Suggestion=await response.json();
     if(controller.signal.aborted)return;
     result=suggestion;
     if(suggestion.address&&!addressEdited)address=suggestion.address;
    }).catch(()=>{if(!controller.signal.aborted)lookupFailed=true;})
    .finally(()=>{if(!controller.signal.aborted)loading=false;});
  },250);
  return()=>{clearTimeout(timer);controller.abort();};
 });
 async function submit(event:SubmitEvent){
  event.preventDefault();
  if(pending)return;
  pending=true;error='';
  try{
   const form=event.currentTarget as HTMLFormElement,values=Object.fromEntries(new FormData(form));
   const response=await fetch('/api/boxes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(values)});
   const saved=await response.json().catch(()=>null);
   if(response.ok&&saved?.box){open=false;reset();onSaved?.(saved.box as Box);}
   else error=String(saved?.error??'Vérifiez les informations du formulaire.');
  }catch{error='L’enregistrement n’a pas abouti. Vérifiez votre connexion et réessayez.';}finally{pending=false;}
 }
</script>
<Button variant="primary" aria-label="Ajouter une boîte" onclick={()=>open=true}><Plus size={18}/><span><span class="trigger-long">Ajouter une</span> <span class="trigger-short">boîte</span></span></Button>
<Dialog bind:open title="Ajouter une boîte" description="Placez le repère et indiquez l’adresse." closeOnEscape={!pending} closeOnInteractOutside={false} onOpenChange={next=>{if(!next)error='';}}>
 <form id="add-box-form" class="add-box-body" onsubmit={submit} aria-busy={pending}>
  <div class="box-fields">
   <Field label="Adresse" id="box-address" help={result?.address&&!addressEdited?'Adresse approximative suggérée (IGN), à vérifier.':result?.addressUnavailable||lookupFailed?'Suggestion d’adresse indisponible. Vous pouvez la saisir.':result&&!result.address?'Aucune adresse proche trouvée. Vous pouvez la saisir.':undefined}>
    {#snippet children({id,describedby})}<TextInput {id} name="address" bind:value={address} oninput={()=>addressEdited=true} required maxlength={120} autocomplete="street-address" placeholder="12, rue des Lilas" aria-describedby={describedby}/>{/snippet}
   </Field>
   <p class="commune-status" role="status">
    {#if loading}Vérification de la commune…
    {:else if lookupFailed||result?.communeUnavailable}La commune n’a pas pu être vérifiée. Réessayez ou déplacez le repère.
    {:else if result?.commune}Commune détectée : <strong>{result.commune}</strong>
    {:else if result}Aucune commune du catalogue pour ce point. Déplacez le repère.
    {:else if latitude||longitude}Saisissez deux coordonnées GPS valides.
    {:else}Placez le repère pour déterminer la commune.
    {/if}
   </p>
   {#if lookupFailed||result?.communeUnavailable||result?.addressUnavailable}<Button onclick={()=>retry++}>Réessayer la recherche</Button>{/if}
   <Field label="Référence (facultatif)" id="box-reference">
    {#snippet children({id})}<TextInput {id} name="reference" bind:value={reference} maxlength={50} placeholder="Ex. Boîte du square"/>{/snippet}
   </Field>
   <div class="position-summary" aria-live="polite"><MapPin size={18}/><span>{position?'Emplacement choisi':'Emplacement à choisir'}</span></div>
   <details class="manual-coordinates"><summary>Saisir les coordonnées</summary>
    <div class="box-coordinates">
     <Field label="Latitude" id="box-latitude">{#snippet children({id})}<TextInput {id} type="number" step="any" min={-85.051128} max={85.051128} bind:value={latitude} oninput={updateCoordinates} placeholder="48.8566"/>{/snippet}</Field>
     <Field label="Longitude" id="box-longitude">{#snippet children({id})}<TextInput {id} type="number" step="any" min={-180} max={180} bind:value={longitude} oninput={updateCoordinates} placeholder="2.3522"/>{/snippet}</Field>
    </div>
   </details>
   <input type="hidden" name="latitude" value={position?.latitude??''}/><input type="hidden" name="longitude" value={position?.longitude??''}/>
  </div>
  <div class="box-map"><LocationPicker bind:value={position} {center} onChange={setPosition}/></div>
 </form>
 {#snippet footer()}
  <div class="dialog-foot">
   {#if error}<p class="foot-error" role="alert">{error}</p>{/if}
   <div class="foot-actions"><Button size="lg" disabled={pending} onclick={()=>open=false}>Annuler</Button><Button size="lg" variant="primary" type="submit" form="add-box-form" disabled={pending||!valid}>{pending?'Enregistrement…':'Ajouter la boîte'}</Button></div>
  </div>
 {/snippet}
</Dialog>
<style>
 .trigger-short{text-transform:capitalize}
 @media(min-width:701px){:global(.kit-dialog-shell:has(.add-box-body)){width:min(960px,calc(100% - 32px))}}
 .add-box-body{display:grid;grid-template-columns:minmax(0,340px) minmax(0,1fr);gap:24px}
 .box-fields{display:grid;gap:16px;align-content:start;min-width:0}
 .box-map{min-width:0;min-height:360px}
 .commune-status{margin:-4px 0 0;font-size:12px;line-height:1.5;color:var(--text-secondary)}
 .position-summary{display:flex;align-items:center;gap:8px;color:var(--accent);font-size:13px}
 .manual-coordinates{font-size:12px;color:var(--text-secondary)}
 .manual-coordinates summary{cursor:pointer;width:fit-content;min-height:40px;display:flex;align-items:center;border-radius:var(--control-radius)}
 .manual-coordinates summary:focus-visible{outline:var(--focus-ring);outline-offset:2px}
 .box-coordinates{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:8px}
 .dialog-foot{display:flex;flex-direction:column;gap:12px;width:100%}
 .foot-error{margin:0;font-size:13px;line-height:1.5;color:var(--negative)}
 .foot-actions{display:flex;justify-content:flex-end;gap:12px}
 @media(min-width:481px){.trigger-short{text-transform:none}}
 @media(max-width:480px){.trigger-long{display:none}}
 @media(max-width:360px){.trigger-short{display:none}}
 @media(max-width:700px){.add-box-body{display:flex;flex-direction:column;gap:20px}.box-map{order:-1;min-height:280px}.foot-actions{justify-content:space-between}.foot-actions :global(.kit-button[data-variant='primary']){flex:1}.manual-coordinates summary{min-height:var(--control-h-lg)}}
</style>
