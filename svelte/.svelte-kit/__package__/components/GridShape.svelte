<script lang="ts">
  interface Props {
    className?: string
  }

  let { className = '' }: Props = $props()
</script>

<div class="pointer-events-none absolute right-0 top-0 -z-1 w-full max-w-[250px] xl:max-w-[450px] {className}">
  <svg width="450" height="254" viewBox="0 0 450 254" fill="none" xmlns="http://www.w3.org/2000/svg" class="opacity-30">
    <defs>
      <pattern id="grid-shape-pattern" width="24" height="24" patternUnits="userSpaceOnUse">
        <path d="M 24 0 L 0 0 0 24" fill="none" stroke="currentColor" stroke-width="0.75" />
      </pattern>
    </defs>
    <rect width="450" height="254" fill="url(#grid-shape-pattern)" />
  </svg>
</div>
