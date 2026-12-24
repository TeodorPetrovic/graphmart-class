<script setup lang="ts">
import { CheckboxIndicator, CheckboxRoot } from 'reka-ui'
import { cn } from './cn'

const props = defineProps<{
  modelValue?: boolean
  id?: string
  disabled?: boolean
  class?: string
  ariaLabel?: string
}>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
</script>

<template>
  <CheckboxRoot
    :id="id"
    :model-value="modelValue"
    :disabled="disabled"
    :aria-label="ariaLabel"
    :class="
      cn(
        'gm-focus inline-flex size-4 shrink-0 items-center justify-center rounded-xs border border-line bg-canvas text-accent-ink data-[state=checked]:border-accent data-[state=checked]:bg-accent disabled:cursor-not-allowed disabled:opacity-50',
        props.class,
      )
    "
    @update:model-value="emit('update:modelValue', $event === true)"
  >
    <CheckboxIndicator class="flex items-center justify-center">
      <UIcon name="i-lucide-check" class="size-3" aria-hidden="true" />
    </CheckboxIndicator>
  </CheckboxRoot>
</template>
