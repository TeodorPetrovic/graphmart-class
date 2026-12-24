<script setup lang="ts">
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui'

const open = defineModel<boolean>('open', { default: false })
/** The left side holds menus. The right side is a wide reading panel with its title showing. */
withDefaults(defineProps<{ title: string; description?: string; side?: 'left' | 'right' }>(), { side: 'left' })
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-50 bg-black/45 dark:bg-black/65" />
      <DialogContent
        class="fixed inset-y-0 z-50 flex flex-col border-line bg-canvas text-ink shadow-xl focus:outline-none"
        :class="side === 'left' ? 'left-0 w-72 max-w-[85vw] border-r' : 'right-0 w-full max-w-3xl border-l'"
      >
        <template v-if="side === 'left'">
          <DialogTitle class="sr-only">{{ title }}</DialogTitle>
          <DialogDescription class="sr-only">{{ description ?? title }}</DialogDescription>
        </template>
        <div v-else class="space-y-1 border-b border-line bg-surface py-4 pl-4 pr-14 sm:pl-6">
          <DialogTitle class="text-lg font-semibold">{{ title }}</DialogTitle>
          <DialogDescription class="text-sm text-ink-muted">{{ description ?? title }}</DialogDescription>
        </div>
        <DialogClose as-child>
          <UiButton
            variant="ghost"
            size="icon"
            class="absolute right-2 top-2 z-10"
            :aria-label="side === 'left' ? 'Close navigation' : 'Close panel'"
          >
            <UIcon name="i-lucide-x" class="size-4" aria-hidden="true" />
          </UiButton>
        </DialogClose>
        <div v-if="side === 'right'" class="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <slot />
        </div>
        <slot v-else />
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
