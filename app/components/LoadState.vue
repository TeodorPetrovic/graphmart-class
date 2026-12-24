<script setup lang="ts">
import { apiErrorMessage } from '~/composables/useApiError'

/** Wraps fetched content: placeholder while loading, readable message on failure. */
const props = defineProps<{
  status: 'idle' | 'pending' | 'success' | 'error'
  error?: unknown
  onRetry?: () => unknown
}>()
const message = computed(() => apiErrorMessage(props.error))
</script>

<template>
  <UiAlert v-if="status === 'error'" variant="destructive" title="Could not load data">
    <p>{{ message }} Check that MongoDB, Neo4j and MySQL are running and that .env points to them.</p>
    <UiButton v-if="onRetry" variant="outline" size="sm" class="mt-3" @click="onRetry()">Try again</UiButton>
  </UiAlert>
  <div v-else-if="status === 'pending' || status === 'idle'" class="space-y-3" aria-busy="true">
    <span class="sr-only">Loading</span>
    <UiSkeleton class="h-5 w-1/3 bg-line/60" />
    <UiSkeleton class="h-40 w-full bg-line/60" />
  </div>
  <slot v-else />
</template>
