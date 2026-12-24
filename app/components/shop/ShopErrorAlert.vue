<script setup lang="ts">
import { apiErrorMessage } from '~/composables/useApiError'

const props = defineProps<{
  error: unknown
  title?: string
  retryLabel?: string
  onRetry?: () => void
}>()
const message = computed(() => apiErrorMessage(props.error))
// A 4xx answer means the request was wrong, so the database hint would point the wrong way.
const serverSide = computed(() => {
  const error = props.error
  const status = typeof error === 'object' && error !== null && 'statusCode' in error ? Number(error.statusCode) : 0
  return !status || status >= 500
})
</script>

<template>
  <UiAlert variant="destructive" :title="title ?? 'Could not load data'">
    <p>
      {{ message }}
      <template v-if="serverSide">
        Check that MongoDB, Neo4j and MySQL are running and that <code>.env</code> points to them.
      </template>
    </p>
    <UiButton v-if="onRetry" size="sm" variant="outline" class="mt-3" @click="onRetry">
      {{ retryLabel ?? 'Try again' }}
    </UiButton>
  </UiAlert>
</template>
