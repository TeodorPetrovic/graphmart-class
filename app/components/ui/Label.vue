<script setup lang="ts">
import { cn } from './cn'
const props = defineProps<{ for?: string; class?: string }>()
</script>

<template>
  <label :for="props.for" :class="cn('text-sm font-medium leading-5 text-ink', props.class)">
    <slot />
  </label>
</template>
