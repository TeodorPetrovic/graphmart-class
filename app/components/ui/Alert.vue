<script setup lang="ts">
import { cn } from './cn'

const props = withDefaults(
  defineProps<{
    variant?: 'default' | 'warning' | 'destructive' | 'success'
    title?: string
    class?: string
  }>(),
  { variant: 'default' },
)

const variantClass = computed(
  () =>
    ({
      default: 'border-line bg-surface text-ink',
      warning: 'border-warning/40 bg-warning/10 text-warning',
      destructive: 'border-danger/40 bg-danger/10 text-danger',
      success: 'border-success/40 bg-success/10 text-success',
    })[props.variant],
)
</script>

<template>
  <div
    :role="props.variant === 'destructive' ? 'alert' : 'status'"
    :class="cn('rounded-md border px-4 py-3 text-sm', variantClass, props.class)"
  >
    <p v-if="title" class="font-semibold">{{ title }}</p>
    <div :class="title ? 'mt-1 text-ink' : ''"><slot /></div>
  </div>
</template>
