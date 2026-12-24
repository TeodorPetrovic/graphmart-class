<script setup lang="ts">
import type { ProductNetworkResponse } from '#shared/types/api'
import { useQuery } from '@tanstack/vue-query'

const props = defineProps<{ productId: number; userId: number }>()

const query = useQuery(() => ({
  queryKey: ['product-network', props.productId, props.userId],
  queryFn: () =>
    $fetch<ProductNetworkResponse>(`/api/catalog/products/${props.productId}/network`, {
      query: { userId: props.userId },
    }),
}))
</script>

<template>
  <PageSection title="People you know who bought this">
    <template #aside>
      <InsightFeatureInsight feature="socialProof" :trace="query.data.value?.trace" />
    </template>
    <ShopListSkeleton v-if="query.isPending.value" :rows="2" />
    <ShopErrorAlert v-else-if="query.isError.value" :error="query.error.value" :on-retry="() => query.refetch()" />
    <template v-else-if="query.data.value">
      <p class="text-sm text-ink-muted">
        {{ formatCount(query.data.value.totalInNetwork) }}
        {{ query.data.value.totalInNetwork === 1 ? 'person' : 'people' }} in your network bought it.
      </p>
      <ul
        v-if="query.data.value.buyers.length"
        class="divide-y divide-line rounded-md border border-line bg-surface px-3"
      >
        <li
          v-for="buyer in query.data.value.buyers"
          :key="buyer.user.id"
          class="flex flex-wrap items-start justify-between gap-3 py-3 text-sm"
        >
          <div class="flex min-w-0 items-center gap-3">
            <UserAvatar :user-id="buyer.user.id" size="sm" />
            <div class="min-w-0">
              <p class="font-medium text-ink">{{ buyer.user.name }}</p>
              <p class="text-ink-muted">{{ buyer.user.city }}</p>
            </div>
          </div>
          <p class="text-sm text-ink-muted">
            {{ buyer.distance === 1 ? 'You follow them' : `Through ${buyer.via.join(', ')}` }}
          </p>
        </li>
      </ul>
      <UiEmpty
        v-else
        title="Nobody you know bought it"
        description="People in your follow network have not bought this product yet."
      />
      <details v-if="query.data.value.graph.nodes.length" class="mt-4 text-sm">
        <summary
          class="gm-focus inline cursor-pointer rounded-sm font-medium text-ink underline underline-offset-4 hover:text-ink-muted"
        >
          Show as a graph
        </summary>
        <GraphView class="mt-3" :graph="query.data.value.graph" height="340px" />
      </details>
    </template>
  </PageSection>
</template>
