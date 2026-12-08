<script lang="ts">
  interface Props {
    active: boolean
    transparent?: boolean
    message?: string
  }

  let { active, transparent = false, message = 'Memuat...' }: Props = $props()
</script>

{#if active}
  <div
    class="fixed inset-0 z-50 flex items-center justify-center {transparent
      ? 'bg-white/60 dark:bg-gray-900/60 backdrop-blur-[1px]'
      : 'bg-white/90 dark:bg-gray-900/90'}"
    role="status"
    aria-live="polite"
  >
    <div class="flex flex-col items-center gap-3 rounded-xl bg-white px-6 py-4 shadow-lg dark:bg-gray-800">
      <div class="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
      <span class="text-sm font-medium text-gray-700 dark:text-gray-200">{message}</span>
    </div>
  </div>
{/if}
