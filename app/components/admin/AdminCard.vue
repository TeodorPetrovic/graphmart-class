<script setup lang="ts">
/** One group of an admin page. `muted` sets apart material that was not produced just now. */
defineProps<{ title: string; note?: string; muted?: boolean }>()
</script>

<template>
  <section
    class="min-w-0 space-y-4 rounded-lg border border-line p-4 sm:p-5"
    :class="muted ? 'border-dashed bg-canvas' : 'bg-surface'"
  >
    <div class="space-y-1">
      <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 class="text-base font-semibold text-ink">{{ title }}</h2>
        <slot name="aside" />
      </div>
      <p v-if="note" class="max-w-prose text-sm text-ink-muted">{{ note }}</p>
    </div>
    <slot />
  </section>
</template>
