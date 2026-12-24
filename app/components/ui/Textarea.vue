<script setup lang="ts">
import { cn } from './cn'

defineOptions({ inheritAttrs: false })

const props = defineProps<{ modelValue?: string; class?: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
</script>

<template>
  <textarea
    :value="modelValue"
    v-bind="$attrs"
    :class="
      cn(
        'gm-focus flex min-h-24 w-full rounded-sm border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 disabled:cursor-not-allowed disabled:opacity-50',
        props.class,
      )
    "
    @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
  />
</template>
