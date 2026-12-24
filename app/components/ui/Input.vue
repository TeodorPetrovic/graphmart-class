<script setup lang="ts">
import { cn } from './cn'

defineOptions({ inheritAttrs: false })

const props = defineProps<{ modelValue?: string | number; class?: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

function onInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLInputElement).value)
}
</script>

<template>
  <input
    :value="modelValue"
    v-bind="$attrs"
    :class="
      cn(
        'gm-focus flex h-9 w-full rounded-sm border border-line bg-canvas px-3 py-1 text-sm text-ink placeholder:text-ink-muted/70 disabled:cursor-not-allowed disabled:opacity-50',
        props.class,
      )
    "
    @input="onInput"
  />
</template>
