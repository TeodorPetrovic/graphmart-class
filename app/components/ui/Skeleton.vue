<script setup lang="ts">
import { cn } from './cn'
const props = defineProps<{ class?: string }>()
</script>

<template>
  <div aria-hidden="true" :class="cn('animate-pulse rounded-md bg-surface', props.class)" />
</template>
