<script setup lang="ts">
import { cn } from './cn'
import { buttonVariants } from './button-variants'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    to?: string
    type?: 'button' | 'submit' | 'reset'
    variant?: 'default' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'link'
    size?: 'default' | 'sm' | 'lg' | 'icon'
    disabled?: boolean
    loading?: boolean
    class?: string
  }>(),
  {
    type: 'button',
    variant: 'default',
    size: 'default',
    disabled: false,
    loading: false,
  },
)

const classes = computed(() => cn(buttonVariants({ variant: props.variant, size: props.size }), props.class))
</script>

<template>
  <NuxtLink v-if="to && !disabled && !loading" :to="to" :class="classes" v-bind="$attrs">
    <slot name="leading" />
    <slot />
  </NuxtLink>
  <button v-else :type="type" :class="classes" :disabled="disabled || loading" v-bind="$attrs">
    <UIcon v-if="loading" name="i-lucide-loader-circle" class="size-4 animate-spin" aria-hidden="true" />
    <slot v-else name="leading" />
    <slot />
  </button>
</template>
