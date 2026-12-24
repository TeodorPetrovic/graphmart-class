<script setup lang="ts">
import { QueryClient } from '@tanstack/vue-query'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      // A wrong id stays wrong, so only server and network failures are tried again.
      retry: (failures, error) => failures < 1 && !('statusCode' in error && Number(error.statusCode) < 500),
      refetchOnWindowFocus: false,
    },
  },
})

provide('VUE_QUERY_CLIENT', queryClient)
if (import.meta.client) queryClient.mount()
onBeforeUnmount(() => {
  if (import.meta.client) queryClient.unmount()
})
</script>

<template>
  <UApp>
    <NuxtLayout><NuxtPage /></NuxtLayout>
  </UApp>
</template>
