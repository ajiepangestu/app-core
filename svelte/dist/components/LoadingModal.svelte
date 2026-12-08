<script lang="ts">
  import { useLoading } from '../context/loading.svelte.js'
  import LoadingOverlay from './LoadingOverlay.svelte'

  const loading = useLoading()
</script>

<LoadingOverlay active={loading.isLoading} message={loading.message} transparent />
