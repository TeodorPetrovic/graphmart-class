<script setup lang="ts">
defineProps<{
  label: string
  for?: string
  hint?: string
  error?: string
  required?: boolean
}>()
</script>

<template>
  <div class="space-y-1.5">
    <div class="flex flex-wrap items-baseline justify-between gap-2">
      <UiLabel :for="for">
        {{ label }}
        <span v-if="required" class="text-ink-muted" aria-hidden="true">*</span>
      </UiLabel>
      <span v-if="hint" class="text-xs text-ink-muted">{{ hint }}</span>
    </div>
    <slot />
    <p v-if="error" class="text-xs font-medium text-danger" role="alert">{{ error }}</p>
  </div>
</template>
