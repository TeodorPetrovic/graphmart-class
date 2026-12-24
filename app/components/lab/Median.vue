<script setup lang="ts">
/** One median time in a table. The lowest of its row is marked the same way everywhere. */
defineProps<{ value: number; fastest: boolean }>()
</script>

<template>
  <span :class="fastest ? 'rounded-sm bg-accent/15 px-1.5 py-0.5 font-semibold' : 'px-1.5'">
    {{ value.toFixed(2) }}<span v-if="fastest" class="sr-only"> (lowest)</span>
  </span>
</template>
