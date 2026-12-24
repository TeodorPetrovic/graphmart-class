<script setup lang="ts">
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from 'reka-ui'

const open = defineModel<boolean>('open', { default: false })
defineProps<{ title: string; description?: string }>()
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogTrigger v-if="$slots.trigger" as-child>
      <slot name="trigger" />
    </DialogTrigger>
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-50 bg-black/45 dark:bg-black/65" />
      <DialogContent
        class="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-md border border-line bg-canvas p-5 text-ink shadow-xl focus:outline-none"
      >
        <div class="flex items-start justify-between gap-4">
          <div>
            <DialogTitle class="text-base font-semibold text-ink">{{ title }}</DialogTitle>
            <DialogDescription v-if="description" class="mt-1 text-sm text-ink-muted">{{
              description
            }}</DialogDescription>
          </div>
          <DialogClose as-child>
            <UiButton variant="ghost" size="icon" aria-label="Close dialog" class="-mr-1 -mt-1">
              <UIcon name="i-lucide-x" class="size-4" aria-hidden="true" />
            </UiButton>
          </DialogClose>
        </div>
        <div class="mt-4">
          <slot />
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
