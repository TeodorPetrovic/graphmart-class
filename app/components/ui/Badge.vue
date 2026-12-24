<script setup lang="ts">
import { cn } from './cn'

const props = withDefaults(
  defineProps<{
    variant?: 'default' | 'secondary' | 'outline' | 'destructive' | 'warning' | 'success'
    class?: string
  }>(),
  { variant: 'default' },
)

const variantClass = computed(
  () =>
    ({
      default: 'border-transparent bg-accent text-accent-ink',
      secondary: 'border-transparent bg-surface text-ink',
      outline: 'border-line text-ink',
      destructive: 'border-danger/40 bg-danger/10 text-danger',
      warning: 'border-warning/40 bg-warning/10 text-warning',
      success: 'border-success/40 bg-success/10 text-success',
    })[props.variant],
)
</script>

<template>
  <span
    :class="
      cn('inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium', variantClass, props.class)
    "
  >
    <slot />
  </span>
</template>
