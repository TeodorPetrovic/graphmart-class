<script setup lang="ts">
/** Who the page is about, with a few figures. Used on Orders and People. */
defineProps<{
  userId: number
  name: string
  details: string
  stats: { label: string; value: string | number }[]
}>()
</script>

<template>
  <section
    class="flex flex-wrap items-center justify-between gap-5 rounded-lg border border-line bg-surface p-4 sm:p-5"
  >
    <div class="flex min-w-0 items-center gap-4">
      <UserAvatar :user-id="userId" size="lg" />
      <div class="min-w-0">
        <p class="truncate text-lg font-semibold text-ink">{{ name }}</p>
        <p class="text-sm text-ink-muted">{{ details }}</p>
      </div>
    </div>
    <dl class="flex flex-wrap gap-x-10 gap-y-3">
      <div v-for="stat in stats" :key="stat.label">
        <dt class="text-xs text-ink-muted">{{ stat.label }}</dt>
        <dd class="text-xl font-semibold tabular-nums text-ink">{{ stat.value }}</dd>
      </div>
    </dl>
  </section>
</template>
