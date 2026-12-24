<script setup lang="ts">
defineProps<{ title: string; description?: string }>()
</script>

<template>
  <div
    class="flex flex-col items-center justify-center gap-3 rounded-md border border-dashed border-line px-4 py-10 text-center"
  >
    <div>
      <p class="text-sm font-medium text-ink">{{ title }}</p>
      <p v-if="description" class="mt-1 text-sm text-ink-muted">{{ description }}</p>
    </div>
    <slot />
  </div>
</template>
