<script setup lang="ts">
withDefaults(defineProps<{ rows?: number }>(), { rows: 4 })
</script>

<template>
  <div class="space-y-3 border-y border-line py-4" aria-busy="true">
    <span class="sr-only">Loading</span>
    <div v-for="index in rows" :key="index" class="flex items-start justify-between gap-4">
      <div class="w-full space-y-2">
        <UiSkeleton class="h-4 w-1/3" />
        <UiSkeleton class="h-3 w-2/3" />
      </div>
      <UiSkeleton class="h-4 w-16 shrink-0" />
    </div>
  </div>
</template>
