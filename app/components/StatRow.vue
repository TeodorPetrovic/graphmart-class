<script setup lang="ts">
defineProps<{ stats: { label: string; value: string | number; note?: string; alert?: boolean }[] }>()
</script>

<template>
  <dl class="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
    <div
      v-for="stat in stats"
      :key="stat.label"
      class="min-w-0 rounded-lg border border-line bg-surface px-3 py-3 sm:px-4"
    >
      <dt class="text-sm text-ink-muted">{{ stat.label }}</dt>
      <dd
        class="break-words text-lg font-semibold tabular-nums sm:text-2xl"
        :class="stat.alert ? 'text-danger' : 'text-ink'"
      >
        {{ stat.value }}
      </dd>
      <dd v-if="stat.note" class="text-xs text-ink-muted">{{ stat.note }}</dd>
    </div>
  </dl>
</template>
