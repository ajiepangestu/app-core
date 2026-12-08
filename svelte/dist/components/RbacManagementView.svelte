<script lang="ts">
  import type { RbacPolicyConfig } from '@ajiepangestu/web-core/rbac'

  interface Props {
    config: RbacPolicyConfig
    title?: string
  }

  let { config, title = 'Matriks Hak Akses (RBAC)' }: Props = $props()

  let roleEntries = $derived(Object.entries(config.roles))
  let allModules = $derived(
    Array.from(new Set(roleEntries.flatMap(([, def]) => Object.keys(def.permissions)))).sort(),
  )
</script>

<div class="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
  <h2 class="mb-4 text-base font-semibold text-gray-900 dark:text-white">{title}</h2>
  <div class="overflow-x-auto">
    <table class="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
      <thead>
        <tr class="bg-gray-50 dark:bg-gray-800/60">
          <th class="px-3 py-2 text-left font-medium text-gray-600 dark:text-gray-300">Modul</th>
          {#each roleEntries as [roleName] (roleName)}
            <th class="px-3 py-2 text-left font-medium capitalize text-gray-600 dark:text-gray-300">{roleName}</th>
          {/each}
        </tr>
      </thead>
      <tbody class="divide-y divide-gray-100 dark:divide-gray-800">
        {#each allModules as mod (mod)}
          <tr>
            <td class="px-3 py-2 font-medium text-gray-800 dark:text-gray-200">{mod}</td>
            {#each roleEntries as [roleName, def] (roleName)}
              {@const perms = def.permissions[mod] ?? []}
              <td class="px-3 py-2 text-xs text-gray-600 dark:text-gray-400">
                {#if perms.length > 0}
                  {perms.join(', ')}
                {:else}
                  <span class="text-gray-400">—</span>
                {/if}
              </td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</div>
