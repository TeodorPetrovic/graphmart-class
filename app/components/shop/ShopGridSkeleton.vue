<script setup lang="ts">
withDefaults(defineProps<{ count?: number; narrow?: boolean }>(), { count: 8 })
</script>

<template>
  <div
    class="grid grid-cols-2 gap-2 sm:gap-3"
    :class="narrow ? 'md:grid-cols-3 xl:grid-cols-4' : 'md:grid-cols-4'"
    aria-busy="true"
  >
    <span class="sr-only">Loading products</span>
    <div v-for="index in count" :key="index" class="space-y-3 rounded-md border border-line bg-surface p-3">
      <UiSkeleton class="aspect-square w-full bg-canvas" />
      <UiSkeleton class="h-4 w-4/5 bg-canvas" />
      <UiSkeleton class="h-5 w-1/3 bg-canvas" />
      <UiSkeleton class="h-9 w-full bg-canvas" />
    </div>
  </div>
</template>
