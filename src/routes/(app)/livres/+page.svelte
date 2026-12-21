<script lang="ts">
 import Carte from '../carte/+page.svelte';
 let { data } = $props();
</script>
<Carte {data}/>
