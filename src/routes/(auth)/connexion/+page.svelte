<script lang="ts">
 import AccountForm from '#lib/components/AccountForm.svelte';
 let { form } = $props();
</script>
<svelte:head><title>CLAP | Connexion</title></svelte:head>
<AccountForm {form}/>
