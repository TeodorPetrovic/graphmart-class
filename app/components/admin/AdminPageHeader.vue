<script setup lang="ts">
defineProps<{ title: string; description?: string }>()
</script>

<template>
  <header class="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
    <div class="min-w-0 space-y-1">
      <slot name="above" />
      <h1 class="text-2xl font-semibold tracking-tight text-ink">{{ title }}</h1>
      <p v-if="description" class="max-w-2xl text-sm text-ink-muted">{{ description }}</p>
      <slot />
    </div>
    <slot name="actions" />
  </header>
</template>
